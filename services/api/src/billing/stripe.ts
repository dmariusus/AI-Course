import { createHmac, timingSafeEqual } from 'node:crypto'
import { isAccountId, type PricingSettings } from './pricing.js'

const stripeApi = 'https://api.stripe.com/v1'
const signatureToleranceSeconds = 300

export type CheckoutSession = { id: string; url: string }

export type StripeAccessChange =
  | { kind: 'checkout'; accountId: string; customerId: string | null; subscriptionId: string | null; checkoutSessionId: string }
  | { kind: 'subscription'; accountId: string; subscriptionId: string; active: boolean }
  | { kind: 'ignored' }

export function verifyStripeSignature(payload: string, header: string | null, secret: string, now = Date.now()): boolean {
  if (!header || !secret) return false
  let timestamp = Number.NaN
  const signatures: Buffer[] = []
  for (const part of header.split(',')) {
    const separator = part.indexOf('=')
    const key = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    if (key === 't') timestamp = Number(value)
    else if (key === 'v1' && /^[0-9a-f]{64}$/i.test(value)) signatures.push(Buffer.from(value, 'hex'))
  }
  if (!Number.isInteger(timestamp) || signatures.length === 0) return false
  if (Math.abs(now / 1000 - timestamp) > signatureToleranceSeconds) return false
  const expected = createHmac('sha256', secret).update(`${timestamp}.${payload}`, 'utf8').digest()
  return signatures.some(signature => timingSafeEqual(signature, expected))
}

export async function createCheckoutSession(secretKey: string, options: {
  accountId: string
  settings: PricingSettings
  successUrl: string
  cancelUrl: string
}): Promise<CheckoutSession> {
  const { accountId, settings } = options
  const form = new URLSearchParams({
    mode: settings.interval === 'one-time' ? 'payment' : 'subscription',
    success_url: options.successUrl,
    cancel_url: options.cancelUrl,
    client_reference_id: accountId,
    'metadata[accountId]': accountId,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': settings.currency,
    'line_items[0][price_data][unit_amount]': String(settings.unitAmount),
    'line_items[0][price_data][product_data][name]': settings.productName,
  })
  if (settings.interval === 'one-time') {
    form.set('payment_intent_data[metadata][accountId]', accountId)
  } else {
    form.set('line_items[0][price_data][recurring][interval]', settings.interval)
    form.set('subscription_data[metadata][accountId]', accountId)
  }

  const response = await fetch(`${stripeApi}/checkout/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`Stripe Checkout request failed with status ${response.status}.`)
  const session = await response.json() as { id?: unknown; url?: unknown }
  if (typeof session.id !== 'string' || typeof session.url !== 'string' || !session.url.startsWith('https://')) {
    throw new Error('Stripe Checkout returned an invalid session.')
  }
  return { id: session.id, url: session.url }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function optionalId(value: unknown): string | null {
  if (typeof value === 'string' && value) return value
  const id = record(value).id
  return typeof id === 'string' && id ? id : null
}

export function interpretStripeEvent(event: unknown): StripeAccessChange {
  const { type, data } = record(event)
  const object = record(record(data).object)
  const metadataAccountId = record(object.metadata).accountId

  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    // Delayed payment methods complete as "unpaid"; access is granted by the async success event instead.
    if (object.payment_status !== 'paid' && object.payment_status !== 'no_payment_required') return { kind: 'ignored' }
    const accountId = object.client_reference_id ?? metadataAccountId
    if (!isAccountId(accountId) || typeof object.id !== 'string') return { kind: 'ignored' }
    return {
      kind: 'checkout',
      accountId,
      customerId: optionalId(object.customer),
      subscriptionId: optionalId(object.subscription),
      checkoutSessionId: object.id,
    }
  }

  if (type === 'customer.subscription.updated' || type === 'customer.subscription.deleted') {
    if (!isAccountId(metadataAccountId) || typeof object.id !== 'string') return { kind: 'ignored' }
    const active = type === 'customer.subscription.updated' &&
      (object.status === 'active' || object.status === 'trialing' || object.status === 'past_due')
    return { kind: 'subscription', accountId: metadataAccountId, subscriptionId: object.id, active }
  }

  return { kind: 'ignored' }
}
