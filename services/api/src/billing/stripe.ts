import { createHmac, timingSafeEqual } from 'node:crypto'
import { isAccountId, minimumAccessPolicy, purchaseTerms, type PricingSettings } from './pricing.js'

const stripeApi = 'https://api.stripe.com/v1'
const signatureToleranceSeconds = 300

export type CheckoutSession = { id: string; url: string }

export type StripeAccessChange =
  | { kind: 'checkout'; accountId: string; customerId: string | null; subscriptionId: string | null; checkoutSessionId: string; minimumAccess: boolean; paidAt: string | null; paymentIntentId: string | null }
  | { kind: 'subscription'; accountId: string; subscriptionId: string; active: boolean }
  | { kind: 'refund' | 'dispute'; paymentIntentId: string }
  | { kind: 'disputeClosed'; paymentIntentId: string; outcome: 'won' | 'lost' }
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
    'metadata[accessPolicy]': minimumAccessPolicy,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': settings.currency,
    'line_items[0][price_data][unit_amount]': String(settings.unitAmount),
    'line_items[0][price_data][product_data][name]': settings.productName,
    'line_items[0][price_data][product_data][description]': purchaseTerms,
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

export type StripePaymentDetails = {
  checkoutSessionId: string
  paymentStatus: 'paid' | 'unpaid' | 'no_payment_required'
  mode: 'payment' | 'subscription'
  accountId: string | null
  customerId: string | null
  subscriptionId: string | null
  invoiceId: string | null
  paymentIntentId: string | null
  chargeId: string | null
  paidAt: string | null
  chargeCreatedAt: string | null
  amountCaptured: number | null
  amountRefunded: number | null
  currency: string | null
}

export type StripeRefund = {
  refundId: string | null
  status: 'pending' | 'requires_action' | 'succeeded' | 'failed' | 'canceled'
}

function stripeId(value: unknown, prefix: string): value is string {
  return typeof value === 'string' && new RegExp(`^${prefix}_[a-zA-Z0-9_]+$`).test(value) && value.length <= 255
}

async function stripeRequest(secretKey: string, path: string, init?: RequestInit): Promise<Record<string, unknown>> {
  let response: Response
  try {
    response = await fetch(`${stripeApi}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${secretKey}`, ...init?.headers },
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new Error('Stripe request failed; its outcome may be unknown.')
  }
  if (!response.ok) throw new Error(`Stripe request failed with status ${response.status}.`)
  try {
    return record(await response.json())
  } catch {
    throw new Error('Stripe returned invalid JSON.')
  }
}

function stripeTimestamp(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) return null
  const date = new Date(value * 1000)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** Retrieves the initial Checkout payment, never a later subscription renewal. */
export async function getStripePaymentDetails(secretKey: string, checkoutSessionId: string): Promise<StripePaymentDetails> {
  if (!stripeId(checkoutSessionId, 'cs')) throw new Error('Invalid Stripe checkout session ID.')
  const session = await stripeRequest(secretKey, `/checkout/sessions/${checkoutSessionId}`)
  if (session.id !== checkoutSessionId || (session.mode !== 'payment' && session.mode !== 'subscription') ||
      (session.payment_status !== 'paid' && session.payment_status !== 'unpaid' && session.payment_status !== 'no_payment_required')) {
    throw new Error('Stripe returned an invalid checkout session.')
  }
  const invoiceId = optionalId(session.invoice)
  const details: StripePaymentDetails = {
    checkoutSessionId, paymentStatus: session.payment_status, mode: session.mode,
    accountId: isAccountId(session.client_reference_id) ? session.client_reference_id : null,
    customerId: optionalId(session.customer), subscriptionId: optionalId(session.subscription),
    invoiceId, paymentIntentId: null, chargeId: null, paidAt: null, chargeCreatedAt: null,
    amountCaptured: null, amountRefunded: null, currency: null,
  }
  if (session.payment_status !== 'paid') return details

  let intentId = optionalId(session.payment_intent)
  if (session.mode === 'subscription') {
    if (!stripeId(invoiceId, 'in')) throw new Error('Stripe checkout has no valid initial invoice.')
    const invoice = await stripeRequest(secretKey, `/invoices/${invoiceId}`)
    if (invoice.id !== invoiceId || invoice.status !== 'paid') throw new Error('Stripe returned an invalid or unpaid invoice.')
    intentId = optionalId(invoice.payment_intent)
    if (intentId) {
      details.paidAt = stripeTimestamp(record(invoice.status_transitions).paid_at)
    } else {
      const query = new URLSearchParams({ invoice: invoiceId, status: 'paid', limit: '100' })
      const payments = await stripeRequest(secretKey, `/invoice_payments?${query}`)
      if (!Array.isArray(payments.data) || payments.has_more !== false || payments.data.length !== 1) {
        throw new Error('Stripe invoice does not have exactly one identifiable payment.')
      }
      const payment = record(payments.data[0])
      const source = record(payment.payment)
      if (optionalId(payment.invoice) !== invoiceId || payment.status !== 'paid' || source.type !== 'payment_intent') {
        throw new Error('Stripe invoice payment is invalid or unsupported.')
      }
      intentId = optionalId(source.payment_intent)
      details.paidAt = stripeTimestamp(record(payment.status_transitions).paid_at)
    }
  }
  if (!stripeId(intentId, 'pi')) throw new Error('Stripe checkout has no refundable payment intent.')
  const intent = await stripeRequest(secretKey, `/payment_intents/${intentId}`)
  const chargeId = optionalId(intent.latest_charge)
  if (intent.id !== intentId || intent.status !== 'succeeded' || !stripeId(chargeId, 'ch')) {
    throw new Error('Stripe payment intent is not successfully paid.')
  }
  const charge = await stripeRequest(secretKey, `/charges/${chargeId}`)
  if (charge.id !== chargeId || optionalId(charge.payment_intent) !== intentId || charge.status !== 'succeeded' ||
      charge.paid !== true || charge.captured !== true || !Number.isSafeInteger(charge.amount_captured) ||
      (charge.amount_captured as number) <= 0 || !Number.isSafeInteger(charge.amount_refunded) ||
      (charge.amount_refunded as number) < 0 || (charge.amount_refunded as number) > (charge.amount_captured as number) ||
      typeof charge.currency !== 'string' || !/^[a-z]{3}$/.test(charge.currency)) {
    throw new Error('Stripe returned an invalid or uncaptured charge.')
  }
  details.paymentIntentId = intentId
  details.chargeId = chargeId
  details.chargeCreatedAt = stripeTimestamp(charge.created)
  details.amountCaptured = charge.amount_captured as number
  details.amountRefunded = charge.amount_refunded as number
  details.currency = charge.currency
  return details
}

/** Reuse the same durable key for every retry; Stripe can prune keys after 24 hours. */
export async function refundStripeCheckout(secretKey: string, checkoutSessionId: string, idempotencyKey: string): Promise<StripeRefund> {
  if (typeof idempotencyKey !== 'string' || !/^[\x21-\x7e]{1,255}$/.test(idempotencyKey)) {
    throw new Error('Invalid Stripe idempotency key.')
  }
  const payment = await getStripePaymentDetails(secretKey, checkoutSessionId)
  if (payment.paymentStatus !== 'paid' || !payment.chargeId || payment.amountCaptured === null) {
    throw new Error('Stripe checkout is not refundable.')
  }
  if (payment.amountRefunded === payment.amountCaptured) return { refundId: null, status: 'succeeded' }
  // Specify the original captured amount: a previous partial refund must not silently become a remainder-only refund.
  const body = new URLSearchParams({ charge: payment.chargeId, amount: String(payment.amountCaptured) })
  const refund = await stripeRequest(secretKey, '/refunds', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': idempotencyKey },
    body: body.toString(),
  })
  const statuses = ['pending', 'requires_action', 'succeeded', 'failed', 'canceled'] as const
  if (!stripeId(refund.id, 're') || !statuses.some(status => status === refund.status) ||
      optionalId(refund.charge) !== payment.chargeId || refund.amount !== payment.amountCaptured) {
    throw new Error('Stripe returned an invalid refund.')
  }
  return { refundId: refund.id, status: refund.status as StripeRefund['status'] }
}

export function interpretStripeEvent(event: unknown): StripeAccessChange {
  const { type, data, created } = record(event)
  const object = record(record(data).object)
  const metadataAccountId = record(object.metadata).accountId

  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    // Delayed payment methods complete as "unpaid"; access is granted by the async success event instead.
    if (object.payment_status !== 'paid' && object.payment_status !== 'no_payment_required') return { kind: 'ignored' }
    const accountId = object.client_reference_id ?? metadataAccountId
    if (!isAccountId(accountId) || typeof object.id !== 'string') return { kind: 'ignored' }
    const paidAt = typeof created === 'number' && Number.isSafeInteger(created) && created > 0
      ? new Date(created * 1000).toISOString()
      : null
    return {
      kind: 'checkout',
      accountId,
      customerId: optionalId(object.customer),
      subscriptionId: optionalId(object.subscription),
      checkoutSessionId: object.id,
      minimumAccess: record(object.metadata).accessPolicy === minimumAccessPolicy && object.mode === 'payment',
      paidAt,
      paymentIntentId: optionalId(object.payment_intent),
    }
  }

  if ((type === 'charge.refunded' && object.refunded === true) || type === 'charge.dispute.created') {
    const paymentIntentId = optionalId(object.payment_intent)
    if (stripeId(paymentIntentId, 'pi')) return { kind: type === 'charge.refunded' ? 'refund' : 'dispute', paymentIntentId }
    return { kind: 'ignored' }
  }
  if (type === 'charge.dispute.closed' && (object.status === 'won' || object.status === 'lost')) {
    const paymentIntentId = optionalId(object.payment_intent)
    if (stripeId(paymentIntentId, 'pi')) return { kind: 'disputeClosed', paymentIntentId, outcome: object.status }
    return { kind: 'ignored' }
  }

  if (type === 'customer.subscription.updated' || type === 'customer.subscription.deleted') {
    if (!isAccountId(metadataAccountId) || typeof object.id !== 'string') return { kind: 'ignored' }
    const active = type === 'customer.subscription.updated' &&
      (object.status === 'active' || object.status === 'trialing' || object.status === 'past_due')
    return { kind: 'subscription', accountId: metadataAccountId, subscriptionId: object.id, active }
  }

  return { kind: 'ignored' }
}
