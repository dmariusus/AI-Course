import { createPrivateKey } from 'node:crypto'
import { SignJWT } from 'jose'
import type { StoreCheck } from './pricing.js'

const tokenUrl = 'https://oauth2.googleapis.com/token'
const publisherScope = 'https://www.googleapis.com/auth/androidpublisher'
const apiBase = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications'
const requestTimeoutMs = 15_000

export type GooglePlayProductType = 'one-time' | 'subscription'

export type GoogleServiceAccount = {
  clientEmail: string
  privateKey: string
  privateKeyId: string | null
}

export type GooglePlayConfig = {
  packageName: string
  productId: string
  productType: GooglePlayProductType
  serviceAccount: GoogleServiceAccount
}

// Accepts the JSON key file downloaded for a Google Cloud service account.
export function parseServiceAccount(json: string): GoogleServiceAccount | null {
  try {
    const value = JSON.parse(json) as Record<string, unknown>
    const { client_email: clientEmail, private_key: privateKey, private_key_id: privateKeyId } = value
    if (typeof clientEmail !== 'string' || !clientEmail || typeof privateKey !== 'string' || !privateKey.includes('PRIVATE KEY')) return null
    return { clientEmail, privateKey, privateKeyId: typeof privateKeyId === 'string' && privateKeyId ? privateKeyId : null }
  } catch {
    return null
  }
}

const cachedTokens = new Map<string, { token: string; expiresAt: number }>()

async function accessToken(account: GoogleServiceAccount, now = Date.now()): Promise<string> {
  const cacheKey = `${account.clientEmail}:${account.privateKeyId ?? ''}`
  const cached = cachedTokens.get(cacheKey)
  if (cached && cached.expiresAt > now) return cached.token
  const issuedAt = Math.floor(now / 1000)
  const assertion = await new SignJWT({ scope: publisherScope })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT', ...(account.privateKeyId ? { kid: account.privateKeyId } : {}) })
    .setIssuer(account.clientEmail)
    .setAudience(tokenUrl)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + 3600)
    .sign(createPrivateKey(account.privateKey.replace(/\\n/g, '\n')))
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString(),
    signal: AbortSignal.timeout(requestTimeoutMs),
  })
  if (!response.ok) throw new Error(`Google OAuth token request failed with status ${response.status}.`)
  const body = await response.json() as { access_token?: unknown; expires_in?: unknown }
  if (typeof body.access_token !== 'string' || !body.access_token) throw new Error('Google OAuth returned no access token.')
  const lifetimeSeconds = typeof body.expires_in === 'number' ? body.expires_in : 3600
  cachedTokens.set(cacheKey, { token: body.access_token, expiresAt: now + Math.max(0, lifetimeSeconds - 60) * 1000 })
  return body.access_token
}

function purchasePath(config: GooglePlayConfig, purchaseToken: string): string {
  const app = `${apiBase}/${encodeURIComponent(config.packageName)}/purchases`
  const token = encodeURIComponent(purchaseToken)
  return config.productType === 'subscription'
    ? `${app}/subscriptionsv2/tokens/${token}`
    : `${app}/products/${encodeURIComponent(config.productId)}/tokens/${token}`
}

async function playRequest(config: GooglePlayConfig, url: string, method: 'GET' | 'POST'): Promise<Response> {
  return fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${await accessToken(config.serviceAccount)}`,
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
    },
    body: method === 'POST' ? '{}' : undefined,
    signal: AbortSignal.timeout(requestTimeoutMs),
  })
}

type ProductPurchase = { purchaseState?: unknown; acknowledgementState?: unknown }
type SubscriptionPurchaseV2 = {
  subscriptionState?: unknown
  acknowledgementState?: unknown
  lineItems?: { productId?: unknown; expiryTime?: unknown }[]
}

// Canceled subscriptions keep access until the paid period ends; grace periods keep access while Google retries billing.
const subscriptionStatesWithAccess = new Set([
  'SUBSCRIPTION_STATE_ACTIVE',
  'SUBSCRIPTION_STATE_CANCELED',
  'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
])

export function interpretGooglePlayPurchase(
  config: Pick<GooglePlayConfig, 'productId' | 'productType'>,
  purchaseToken: string,
  body: unknown,
  now = Date.now(),
): StoreCheck {
  if (config.productType === 'subscription') {
    const purchase = (body ?? {}) as SubscriptionPurchaseV2
    const item = Array.isArray(purchase.lineItems) ? purchase.lineItems.find(line => line.productId === config.productId) : undefined
    if (!item) return { status: 'not-found' }
    if (purchase.subscriptionState === 'SUBSCRIPTION_STATE_PENDING') return { status: 'pending' }
    const expiresAt = typeof item.expiryTime === 'string' ? Date.parse(item.expiryTime) : Number.NaN
    if (!subscriptionStatesWithAccess.has(String(purchase.subscriptionState)) || Number.isNaN(expiresAt) || expiresAt <= now) {
      return { status: 'inactive' }
    }
    return {
      status: 'active',
      purchaseId: purchaseToken,
      productId: config.productId,
      expiresAt: new Date(expiresAt).toISOString(),
      accountToken: null,
      needsAcknowledgement: purchase.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING',
    }
  }
  // One-time product purchaseState: 0 purchased, 1 canceled or refunded, 2 pending.
  const purchase = (body ?? {}) as ProductPurchase
  if (purchase.purchaseState === 2) return { status: 'pending' }
  if (purchase.purchaseState !== 0) return { status: 'inactive' }
  return {
    status: 'active',
    purchaseId: purchaseToken,
    productId: config.productId,
    expiresAt: null,
    accountToken: null,
    needsAcknowledgement: purchase.acknowledgementState === 0,
  }
}

export async function verifyGooglePlayPurchase(config: GooglePlayConfig, purchaseToken: string, now = Date.now()): Promise<StoreCheck> {
  const response = await playRequest(config, purchasePath(config, purchaseToken), 'GET')
  // Unknown, malformed, or long-expired tokens come back as 400, 404, or 410.
  if (response.status === 400 || response.status === 404 || response.status === 410) return { status: 'not-found' }
  if (!response.ok) throw new Error(`Google Play purchase lookup failed with status ${response.status}.`)
  return interpretGooglePlayPurchase(config, purchaseToken, await response.json(), now)
}

// Google refunds purchases that are not acknowledged within three days.
export async function acknowledgeGooglePlayPurchase(config: GooglePlayConfig, purchaseToken: string): Promise<void> {
  const app = `${apiBase}/${encodeURIComponent(config.packageName)}/purchases`
  const kind = config.productType === 'subscription' ? 'subscriptions' : 'products'
  const url = `${app}/${kind}/${encodeURIComponent(config.productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`
  const response = await playRequest(config, url, 'POST')
  if (!response.ok) throw new Error(`Google Play acknowledgement failed with status ${response.status}.`)
}
