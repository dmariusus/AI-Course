import { createHmac, createPrivateKey, randomBytes, randomUUID, timingSafeEqual, type KeyObject } from 'node:crypto'
import { SignJWT } from 'jose'
import {
  addBillingPeriod,
  billingIntervals,
  isAccountId,
  minimumAccessPolicy,
  purchaseTerms,
  supportedCurrencies,
  toMajorUnits,
  type BillingInterval,
  type PricingSettings,
} from './pricing.js'
import type { CheckoutSession } from './stripe.js'

const apiHost = 'business.coinbase.com'
const checkoutsPath = '/api/v1/checkouts'
const tokenLifetimeSeconds = 120
const signatureToleranceSeconds = 300

export type CoinbaseCredentials = { keyId: string; keySecret: string }

export type CoinbaseAccessChange =
  | { kind: 'payment'; accountId: string; checkoutId: string; expiresAt: string | null; minimumAccess: boolean; paidAt: string }
  | { kind: 'refund'; accountId: string; checkoutId: string }
  | { kind: 'ignored' }

// CDP secret API keys are either ECDSA (a PEM block) or Ed25519 (base64 of a 32-byte seed followed by the 32-byte public key).
function signingKey(secret: string): { key: KeyObject; alg: 'ES256' | 'EdDSA' } {
  const normalized = secret.trim().replace(/\\n/g, '\n')
  if (normalized.includes('-----BEGIN')) {
    const key = createPrivateKey(normalized)
    if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1') {
      throw new Error('The Coinbase ECDSA API key must be a P-256 private key.')
    }
    return { key, alg: 'ES256' }
  }
  const raw = Buffer.from(normalized, 'base64')
  if (raw.length !== 64) throw new Error('The Coinbase API key secret must be a PEM ECDSA key or a base64 Ed25519 key.')
  const key = createPrivateKey({
    format: 'jwk',
    key: { kty: 'OKP', crv: 'Ed25519', d: raw.subarray(0, 32).toString('base64url'), x: raw.subarray(32).toString('base64url') },
  })
  return { key, alg: 'EdDSA' }
}

export async function createCoinbaseToken(credentials: CoinbaseCredentials, method: string, path: string, now = Date.now()): Promise<string> {
  const { key, alg } = signingKey(credentials.keySecret)
  const uri = `${method} ${apiHost}${path}`
  const issuedAt = Math.floor(now / 1000)
  // The Business API docs send `uri` and the official CDP SDK sends `uris`; include both so either verifier accepts the token.
  return new SignJWT({ uri, uris: [uri] })
    .setProtectedHeader({ alg, kid: credentials.keyId, typ: 'JWT', nonce: randomBytes(16).toString('hex') })
    .setSubject(credentials.keyId)
    .setIssuer('cdp')
    .setIssuedAt(issuedAt)
    .setNotBefore(issuedAt)
    .setExpirationTime(issuedAt + tokenLifetimeSeconds)
    .sign(key)
}

function describe(settings: PricingSettings): string {
  if (settings.interval === 'month') return `${settings.productName} — 1 month of access`
  if (settings.interval === 'year') return `${settings.productName} — 1 year of access`
  return `${settings.productName} — ${purchaseTerms}`
}

export async function createCoinbaseCheckout(credentials: CoinbaseCredentials, options: {
  accountId: string
  settings: PricingSettings
  successUrl: string
  failUrl: string
}): Promise<CheckoutSession> {
  const { settings } = options
  const httpsOnly = (url: string) => url.startsWith('https://') ? url : undefined
  const body = {
    // Fiat amounts are converted to USDC by Coinbase when the checkout is created.
    amount: toMajorUnits(settings.unitAmount, settings.currency).toFixed(supportedCurrencies[settings.currency].digits),
    currency: settings.currency.toUpperCase(),
    description: describe(settings),
    metadata: { accountId: options.accountId, interval: settings.interval, accessPolicy: minimumAccessPolicy },
    // Coinbase accepts only HTTPS redirects, so local http:// development falls back to Coinbase's own receipt page.
    successRedirectUrl: httpsOnly(options.successUrl),
    failRedirectUrl: httpsOnly(options.failUrl),
  }
  const response = await fetch(`https://${apiHost}${checkoutsPath}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await createCoinbaseToken(credentials, 'POST', checkoutsPath)}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': randomUUID(),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`Coinbase checkout request failed with status ${response.status}.`)
  const checkout = await response.json() as { id?: unknown; url?: unknown }
  if (typeof checkout.id !== 'string' || typeof checkout.url !== 'string' || !checkout.url.startsWith('https://')) {
    throw new Error('Coinbase returned an invalid checkout.')
  }
  return { id: checkout.id, url: checkout.url }
}

// X-Webhook-Signature is "t=<unix seconds>,h=<space-separated header names>,v1=<hex HMAC-SHA256>",
// signed over "<t>.<h>.<those header values joined by '.'>.<raw body>".
export function verifyCoinbaseSignature(
  payload: string,
  header: string | null,
  secret: string,
  readHeader: (name: string) => string | null,
  now = Date.now(),
): boolean {
  if (!header || !secret) return false
  try {
    const fields = new Map<string, string>()
    for (const part of header.split(',')) {
      const separator = part.indexOf('=')
      if (separator > 0) fields.set(part.slice(0, separator).trim(), part.slice(separator + 1).trim())
    }
    const timestamp = fields.get('t') ?? ''
    const headerNames = fields.get('h')
    const signature = fields.get('v1') ?? ''
    if (!/^\d+$/.test(timestamp) || headerNames === undefined || !/^[0-9a-f]{64}$/i.test(signature)) return false
    if (Math.abs(now / 1000 - Number(timestamp)) > signatureToleranceSeconds) return false
    const headerValues = headerNames.split(' ').map(name => name ? readHeader(name) ?? '' : '').join('.')
    const expected = createHmac('sha256', secret).update(`${timestamp}.${headerNames}.${headerValues}.${payload}`, 'utf8').digest()
    return timingSafeEqual(Buffer.from(signature, 'hex'), expected)
  } catch {
    return false
  }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

export type CoinbasePaymentDetails = {
  checkoutId: string
  uuid: string | null
  accountId: string | null
  paymentStatus: 'ACTIVE' | 'PROCESSING' | 'DEACTIVATED' | 'EXPIRED' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED'
  paidAt: null
  lastUpdatedAt: string | null
  transactionHash: string | null
  amountUsdc: string | null
}

export type CoinbaseRefund = { refundId: string | null; status: 'PENDING' | 'COMPLETED' | 'FAILED' }

const coinbaseObjectId = /^[0-9a-f]{24}$/
const coinbaseUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const coinbaseStatuses = ['ACTIVE', 'PROCESSING', 'DEACTIVATED', 'EXPIRED', 'COMPLETED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'] as const

function coinbasePath(id: string): string {
  if (typeof id !== 'string' || (!coinbaseObjectId.test(id) && !coinbaseUuid.test(id.toLowerCase()))) {
    throw new Error('Invalid Coinbase checkout ID.')
  }
  return `${checkoutsPath}/${id}`
}

async function coinbaseRequest(credentials: CoinbaseCredentials, method: 'GET' | 'POST', path: string, body?: string, key?: string): Promise<Record<string, unknown>> {
  const token = await createCoinbaseToken(credentials, method, path)
  let response: Response
  try {
    response = await fetch(`https://${apiHost}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(key === undefined ? {} : { 'X-Idempotency-Key': key }),
      },
      body,
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new Error('Coinbase request failed; its outcome may be unknown.')
  }
  if (!response.ok) throw new Error(`Coinbase request failed with status ${response.status}.`)
  try {
    return record(await response.json())
  } catch {
    throw new Error('Coinbase returned invalid JSON.')
  }
}

function coinbaseCents(value: unknown): bigint | null {
  if (typeof value !== 'string' || !/^\d{1,20}(?:\.\d{1,2})?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
}

/** updatedAt is not a payment timestamp: Coinbase does not expose a paidAt field on checkout GET. */
export async function getCoinbasePaymentDetails(credentials: CoinbaseCredentials, checkoutId: string): Promise<CoinbasePaymentDetails> {
  const checkout = await coinbaseRequest(credentials, 'GET', coinbasePath(checkoutId))
  if (typeof checkout.id !== 'string' || !coinbaseObjectId.test(checkout.id) ||
      (checkout.id !== checkoutId && (typeof checkout.uuid !== 'string' || checkout.uuid.toLowerCase() !== checkoutId.toLowerCase())) ||
      !coinbaseStatuses.some(status => status === checkout.status)) {
    throw new Error('Coinbase returned an invalid checkout.')
  }
  const settlement = record(checkout.settlement)
  const amount = settlement.currency === 'USDC' ? settlement.totalAmount
    : checkout.currency === 'USDC' ? checkout.amount : null
  const updatedAt = typeof checkout.updatedAt === 'string' && !Number.isNaN(Date.parse(checkout.updatedAt))
    ? new Date(checkout.updatedAt).toISOString() : null
  return {
    checkoutId: checkout.id,
    uuid: typeof checkout.uuid === 'string' && coinbaseUuid.test(checkout.uuid) ? checkout.uuid : null,
    accountId: isAccountId(record(checkout.metadata).accountId) ? record(checkout.metadata).accountId as string : null,
    paymentStatus: checkout.status as CoinbasePaymentDetails['paymentStatus'],
    paidAt: null,
    lastUpdatedAt: updatedAt,
    transactionHash: typeof checkout.transactionHash === 'string' && checkout.transactionHash ? checkout.transactionHash : null,
    amountUsdc: coinbaseCents(amount) !== null ? amount as string : null,
  }
}

/** The key must be a durable UUID v4 reused with the same checkout on retries. */
export async function refundCoinbaseCheckout(credentials: CoinbaseCredentials, checkoutId: string, idempotencyKey: string): Promise<CoinbaseRefund> {
  if (typeof idempotencyKey !== 'string' || !coinbaseUuid.test(idempotencyKey)) {
    throw new Error('Invalid Coinbase idempotency key.')
  }
  const payment = await getCoinbasePaymentDetails(credentials, checkoutId)
  const cents = coinbaseCents(payment.amountUsdc)
  if (!['COMPLETED', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(payment.paymentStatus) || cents === null || cents <= 0n) {
    throw new Error('Coinbase checkout is not refundable in whole USDC cents.')
  }
  if (payment.paymentStatus === 'REFUNDED') return { refundId: null, status: 'COMPLETED' }
  const path = `${coinbasePath(payment.checkoutId)}/refund`
  const result = await coinbaseRequest(credentials, 'POST', path,
    JSON.stringify({ amount: payment.amountUsdc, currency: 'USDC' }), idempotencyKey)
  const checkout = record(result.checkout)
  const refund = record(result.refund)
  if (checkout.id !== payment.checkoutId || refund.checkoutId !== payment.checkoutId ||
      typeof refund.id !== 'string' || !coinbaseObjectId.test(refund.id) ||
      !['PENDING', 'COMPLETED', 'FAILED'].some(status => status === refund.status) ||
      refund.currency !== 'USDC' || coinbaseCents(refund.amount) !== cents) {
    throw new Error('Coinbase returned an invalid refund.')
  }
  return { refundId: refund.id, status: refund.status as CoinbaseRefund['status'] }
}

const isBillingInterval = (value: unknown): value is BillingInterval =>
  typeof value === 'string' && (billingIntervals as readonly string[]).includes(value)

export function interpretCoinbaseEvent(event: unknown, now = Date.now()): CoinbaseAccessChange {
  const checkout = record(event)
  const { accountId, interval } = record(checkout.metadata)
  // Checkouts created elsewhere in the Coinbase account carry no course account ID and are ignored.
  if (!isAccountId(accountId) || typeof checkout.id !== 'string' || !coinbaseObjectId.test(checkout.id)) return { kind: 'ignored' }

  if (checkout.eventType === 'checkout.payment.success' && checkout.status === 'COMPLETED') {
    if (!isBillingInterval(interval)) return { kind: 'ignored' }
    // Coinbase's signed successful-checkout event carries updatedAt for the COMPLETED transition.
    const paidAt = typeof checkout.updatedAt === 'string' ? Date.parse(checkout.updatedAt) : Number.NaN
    if (!Number.isFinite(paidAt) || paidAt <= 0 || paidAt > now) {
      throw new Error('Coinbase payment event has no valid completion timestamp.')
    }
    return {
      kind: 'payment', accountId, checkoutId: checkout.id,
      expiresAt: addBillingPeriod(paidAt, interval),
      paidAt: new Date(paidAt).toISOString(),
      minimumAccess: interval === 'one-time' && record(checkout.metadata).accessPolicy === minimumAccessPolicy,
    }
  }
  if (checkout.eventType === 'checkout.refund.success' && checkout.status === 'REFUNDED') {
    return { kind: 'refund', accountId, checkoutId: checkout.id }
  }
  return { kind: 'ignored' }
}
