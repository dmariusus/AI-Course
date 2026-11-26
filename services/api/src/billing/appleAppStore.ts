import { createPrivateKey } from 'node:crypto'
import { decodeJwt, SignJWT } from 'jose'
import type { StoreCheck } from './pricing.js'

const hosts = {
  production: 'https://api.storekit.apple.com',
  sandbox: 'https://api.storekit-sandbox.apple.com',
} as const
type AppleEnvironment = keyof typeof hosts
const requestTimeoutMs = 15_000
const tokenLifetimeSeconds = 300

export type AppleConfig = {
  issuerId: string
  keyId: string
  privateKey: string
  bundleId: string
  productId: string
}

// App Store Server API tokens are ES256 JWTs signed with an In-App Purchase key from App Store Connect.
export async function createAppleToken(config: AppleConfig, now = Date.now()): Promise<string> {
  const key = createPrivateKey(config.privateKey.trim().replace(/\\n/g, '\n'))
  if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1') {
    throw new Error('The App Store Connect In-App Purchase key must be a P-256 private key (.p8).')
  }
  const issuedAt = Math.floor(now / 1000)
  return new SignJWT({ bid: config.bundleId })
    .setProtectedHeader({ alg: 'ES256', kid: config.keyId, typ: 'JWT' })
    .setIssuer(config.issuerId)
    .setAudience('appstoreconnect-v1')
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + tokenLifetimeSeconds)
    .sign(key)
}

async function appleGet(config: AppleConfig, path: string, environment: AppleEnvironment): Promise<Record<string, unknown> | null> {
  const response = await fetch(`${hosts[environment]}${path}`, {
    headers: { Authorization: `Bearer ${await createAppleToken(config)}` },
    signal: AbortSignal.timeout(requestTimeoutMs),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`App Store Server API request failed with status ${response.status}.`)
  return await response.json() as Record<string, unknown>
}

// Responses arrive over TLS from Apple's authenticated API, so the signed payloads are decoded rather than chain-verified.
function decodeSigned(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'string') return null
  try {
    return decodeJwt(value) as Record<string, unknown>
  } catch {
    return null
  }
}

const timestamp = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) ? value : 0

// Subscription status: 1 active, 2 expired, 3 billing retry, 4 billing grace period, 5 revoked.
async function subscriptionExpiry(config: AppleConfig, originalTransactionId: string, environment: AppleEnvironment): Promise<number> {
  const result = await appleGet(config, `/inApps/v1/subscriptions/${originalTransactionId}`, environment)
  const groups = Array.isArray(result?.data) ? result.data as { lastTransactions?: unknown }[] : []
  for (const group of groups) {
    const transactions = Array.isArray(group.lastTransactions) ? group.lastTransactions as Record<string, unknown>[] : []
    const latest = transactions.find(item => String(item.originalTransactionId) === originalTransactionId)
    if (!latest) continue
    if (latest.status !== 1 && latest.status !== 4) return 0
    const transaction = decodeSigned(latest.signedTransactionInfo)
    const renewal = decodeSigned(latest.signedRenewalInfo)
    return Math.max(timestamp(transaction?.expiresDate), timestamp(renewal?.gracePeriodExpiresDate))
  }
  return 0
}

// Production first, then sandbox: App Review and TestFlight purchases are sandbox transactions in a production app.
export async function verifyAppleTransaction(config: AppleConfig, transactionId: string, now = Date.now()): Promise<StoreCheck> {
  let environment: AppleEnvironment = 'production'
  let result = await appleGet(config, `/inApps/v1/transactions/${transactionId}`, environment)
  if (!result) {
    environment = 'sandbox'
    result = await appleGet(config, `/inApps/v1/transactions/${transactionId}`, environment)
  }
  const transaction = decodeSigned(result?.signedTransactionInfo)
  if (!transaction || transaction.bundleId !== config.bundleId || transaction.productId !== config.productId) {
    return { status: 'not-found' }
  }
  const originalTransactionId = String(transaction.originalTransactionId ?? transaction.transactionId ?? '')
  if (!/^\d+$/.test(originalTransactionId)) return { status: 'not-found' }
  if (transaction.revocationDate) return { status: 'inactive' }
  const accountToken = typeof transaction.appAccountToken === 'string' && transaction.appAccountToken
    ? transaction.appAccountToken.toLowerCase()
    : null
  const active = (expiresAt: string | null): StoreCheck => ({
    status: 'active',
    purchaseId: originalTransactionId,
    productId: config.productId,
    expiresAt,
    accountToken,
    needsAcknowledgement: false,
  })

  if (transaction.type === 'Non-Consumable') return active(null)
  if (transaction.type === 'Auto-Renewable Subscription') {
    // The transaction may be an older renewal, so ask for the subscription's current state.
    const expiresAt = await subscriptionExpiry(config, originalTransactionId, environment)
    return expiresAt > now ? active(new Date(expiresAt).toISOString()) : { status: 'inactive' }
  }
  // Consumables and non-renewing subscriptions carry no lasting entitlement the course can check.
  return { status: 'not-found' }
}
