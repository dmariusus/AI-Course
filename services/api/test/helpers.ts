import { createHash, createHmac } from 'node:crypto'
import type { TestContext } from 'node:test'
import { HttpRequest, InvocationContext, type HttpResponseInit } from '@azure/functions'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import type { AccessStore } from '../src/billing/store.js'
import { defaultPricingSettings, type Membership, type PricingSettings, type StoredPricingSettings } from '../src/billing/pricing.js'
import { createPaymentLedger, type PaymentLedger, type PaymentLedgerTable } from '../src/billing/paymentLedger.js'

export const issuer = 'https://test.example/tenant/v2.0'
const keyPair = generateKeyPair('RS256')

type ExtraFetch = (url: string, init?: RequestInit) => Promise<Response | undefined> | Response | undefined
type Handler = (request: HttpRequest, context: InvocationContext) => Promise<HttpResponseInit>

export function setEnv(t: TestContext, values: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(values)) {
    const previous = process.env[key]
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
    t.after(() => {
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    })
  }
}

export async function useTestAuth(t: TestContext, extraFetch?: ExtraFetch) {
  setEnv(t, {
    ENTRA_ISSUER: issuer,
    ENTRA_TENANT_ID: 'tenant',
    ENTRA_API_AUDIENCE: 'course-api',
    ENTRA_CLIENT_ID: 'course-web',
    ENTRA_REQUIRED_SCOPE: 'progress.manage',
    ENTRA_ADMIN_ROLE: undefined,
    COURSE_ADMIN_ACCOUNT_IDS: undefined,
    STRIPE_SECRET_KEY: undefined,
    STRIPE_WEBHOOK_SECRET: undefined,
    COINBASE_API_KEY_ID: undefined,
    COINBASE_API_KEY_SECRET: undefined,
    COINBASE_WEBHOOK_SECRET: undefined,
    GOOGLE_PLAY_PACKAGE_NAME: undefined,
    GOOGLE_PLAY_PRODUCT_ID: undefined,
    GOOGLE_PLAY_PRODUCT_TYPE: undefined,
    GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: undefined,
    APPLE_BUNDLE_ID: undefined,
    APPLE_PRODUCT_ID: undefined,
    APPLE_ISSUER_ID: undefined,
    APPLE_KEY_ID: undefined,
    APPLE_PRIVATE_KEY: undefined,
    WEB_ORIGIN: undefined,
  })
  const { publicKey, privateKey } = await keyPair
  const jwk = await exportJWK(publicKey)
  t.mock.method(globalThis, 'fetch', async (input: URL | string | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    if (url === `${issuer}/.well-known/openid-configuration`) return Response.json({ issuer, jwks_uri: `${issuer}/keys` })
    if (url === `${issuer}/keys`) return Response.json({ keys: [{ ...jwk, kid: 'test' }] })
    const handled = await extraFetch?.(url, init)
    if (handled) return handled
    throw new Error(`Unexpected fetch to ${url}`)
  })
  return {
    token: (subject: string, options: { scope?: string; expires?: string; roles?: string[] } = {}) =>
      new SignJWT({
        tid: 'tenant',
        azp: 'course-web',
        scp: options.scope ?? 'progress.manage',
        ...(options.roles ? { roles: options.roles } : {}),
      })
        .setProtectedHeader({ alg: 'RS256', kid: 'test' }).setSubject(subject)
        .setAudience('course-api').setIssuer(issuer).setExpirationTime(options.expires ?? '5m').sign(privateKey),
  }
}

export function accountIdFor(subject: string): string {
  return createHash('sha256').update(`tenant:${subject}`).digest('hex')
}

export function call(handler: Handler, options: {
  path: string
  method?: string
  token?: string
  body?: unknown
  headers?: Record<string, string>
  params?: Record<string, string>
} = { path: '' }) {
  const body = options.body === undefined
    ? undefined
    : { string: typeof options.body === 'string' ? options.body : JSON.stringify(options.body) }
  return handler(new HttpRequest({
    method: options.method ?? 'GET',
    url: `https://course.example/api/${options.path}`,
    headers: { ...(options.token ? { authorization: `Bearer ${options.token}` } : {}), ...options.headers },
    body,
    params: options.params,
  }), new InvocationContext())
}

export function signStripePayload(payload: string, secret: string, timestamp = Math.floor(Date.now() / 1000)): string {
  const signature = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex')
  return `t=${timestamp},v1=${signature}`
}

export function signCoinbasePayload(
  payload: string,
  secret: string,
  headers: Record<string, string> = {},
  timestamp = Math.floor(Date.now() / 1000),
): string {
  const names = Object.keys(headers).join(' ')
  const values = Object.values(headers).join('.')
  const signature = createHmac('sha256', secret).update(`${timestamp}.${names}.${values}.${payload}`).digest('hex')
  return `t=${timestamp},h=${names},v1=${signature}`
}

export type MemoryAccessStore = AccessStore & {
  settings: StoredPricingSettings
  members: Map<string, Membership>
  storeClaims: Map<string, string>
}

export function createMemoryAccessStore(settings: Partial<PricingSettings> = {}): MemoryAccessStore {
  const members = new Map<string, Membership>()
  const storeClaims = new Map<string, string>()
  const stripeCheckouts = new Map<string, string>()
  const stripeSessionIds = new Map<string, string>()
  const now = () => new Date().toISOString()
  const write = (accountId: string, fields: Partial<Membership>): Membership => {
    const existing = members.get(accountId)
    const membership: Membership = {
      accountId,
      status: 'inactive',
      source: 'admin',
      note: '',
      expiresAt: null,
      grantedAt: now(),
      updatedAt: now(),
      updatedBy: '',
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      stripeCheckoutSessionId: null,
      coinbaseCheckoutId: null,
      storePurchase: null,
      ...existing,
      ...fields,
    }
    members.set(accountId, membership)
    return membership
  }
  const store: MemoryAccessStore = {
    settings: { ...defaultPricingSettings, freeTrackIds: [...defaultPricingSettings.freeTrackIds], ...settings, updatedAt: null },
    members,
    storeClaims,
    async loadPricing() {
      return store.settings
    },
    async savePricing(value) {
      store.settings = { ...value, updatedAt: now() }
      return store.settings
    },
    async getMembership(accountId) {
      return members.get(accountId) ?? null
    },
    async listMemberships() {
      return [...members.values()]
    },
    async grantMembership(accountId, grant, updatedBy) {
      return write(accountId, { status: 'active', source: 'admin', note: grant.note, expiresAt: grant.expiresAt, updatedBy, storePurchase: null })
    },
    async revokeMembership(accountId, updatedBy) {
      return members.has(accountId) ? write(accountId, { status: 'revoked', updatedBy }) : null
    },
    async recordStripeCheckout(accountId, checkout) {
      const existing = members.get(accountId)
      if (existing && stripeCheckouts.get(accountId) === checkout.checkoutSessionId) return existing
      stripeCheckouts.set(accountId, checkout.checkoutSessionId)
      stripeSessionIds.set(accountId, checkout.checkoutSessionId)
      return write(accountId, {
        status: 'active',
        source: 'stripe',
        expiresAt: null,
        updatedBy: 'stripe',
        stripeCustomerId: checkout.customerId,
        stripeSubscriptionId: checkout.subscriptionId,
        stripeCheckoutSessionId: checkout.checkoutSessionId,
      })
    },
    async recordStripeRefund(accountId, checkoutSessionId) {
      if (stripeSessionIds.get(accountId) !== checkoutSessionId) return null
      return write(accountId, { status: 'inactive', updatedBy: 'stripe' })
    },
    async restoreStripeMembership(accountId, checkoutSessionId) {
      const existing = members.get(accountId)
      if (stripeSessionIds.get(accountId) !== checkoutSessionId || existing?.source !== 'stripe' || existing.status !== 'inactive') return null
      return write(accountId, { status: 'active', updatedBy: 'stripe' })
    },
    async updateStripeSubscription(accountId, subscriptionId, active) {
      const existing = members.get(accountId)
      if (!existing || existing.source !== 'stripe' || existing.stripeSubscriptionId !== subscriptionId) return null
      return write(accountId, { status: active ? 'active' : 'inactive', updatedBy: 'stripe' })
    },
    async recordCoinbasePayment(accountId, payment) {
      const existing = members.get(accountId)
      if (existing && existing.coinbaseCheckoutId === payment.checkoutId) return existing
      return write(accountId, {
        status: 'active',
        source: 'coinbase',
        expiresAt: payment.expiresAt,
        updatedBy: 'coinbase',
        coinbaseCheckoutId: payment.checkoutId,
      })
    },
    async recordCoinbaseRefund(accountId, checkoutId) {
      const existing = members.get(accountId)
      if (!existing || existing.source !== 'coinbase' || existing.coinbaseCheckoutId !== checkoutId) return null
      return write(accountId, { status: 'inactive', updatedBy: 'coinbase' })
    },
    async claimStorePurchase(storeName, purchaseId, accountId) {
      const key = `${storeName}:${purchaseId}`
      if (!storeClaims.has(key)) storeClaims.set(key, accountId)
      return storeClaims.get(key)!
    },
    async recordStorePurchase(accountId, purchase) {
      const existing = members.get(accountId)
      const samePurchase = existing?.source === purchase.store && existing.storePurchase?.purchaseId === purchase.purchaseId
      return write(accountId, {
        status: purchase.active ? 'active' : 'inactive',
        source: purchase.store,
        ...(samePurchase ? {} : { note: '', grantedAt: now() }),
        expiresAt: purchase.expiresAt,
        updatedAt: now(),
        updatedBy: purchase.store,
        storePurchase: { purchaseId: purchase.purchaseId, productId: purchase.productId, checkedAt: now() },
      })
    },
  }
  return store
}

export function createMemoryPaymentLedger(now: () => number = Date.now): PaymentLedger {
  const rows = new Map<string, Record<string, unknown>>()
  let version = 0
  const key = (partitionKey: string, rowKey: string) => `${partitionKey}:${rowKey}`
  const table = {
    async getEntity(partitionKey: string, rowKey: string) {
      const row = rows.get(key(partitionKey, rowKey))
      if (!row) throw { statusCode: 404 }
      return { ...row }
    },
    async createEntity(entity: { partitionKey: string; rowKey: string }) {
      const id = key(entity.partitionKey, entity.rowKey)
      if (rows.has(id)) throw { statusCode: 409 }
      rows.set(id, { ...entity, etag: String(++version) })
    },
    async updateEntity(entity: { partitionKey: string; rowKey: string }, _mode: string, options: { etag: string }) {
      const id = key(entity.partitionKey, entity.rowKey)
      const current = rows.get(id)
      if (!current || current.etag !== options.etag) throw { statusCode: 412 }
      rows.set(id, { ...entity, etag: String(++version) })
    },
    async *listEntities(options: { queryOptions?: { filter?: string } }) {
      const filter = options.queryOptions?.filter ?? ''
      const accountId = filter.match(/accountId eq '([0-9a-f]{64})'/)?.[1]
      const provider = filter.match(/provider eq '([^']+)'/)?.[1]
      const providerPaymentId = filter.match(/providerPaymentId eq '([^']+)'/)?.[1]
      for (const row of rows.values()) {
        if (row.partitionKey === 'payment-ledger' && (!accountId || row.accountId === accountId) &&
            (!provider || row.provider === provider) && (!providerPaymentId || row.providerPaymentId === providerPaymentId)) yield { ...row }
      }
    },
  } as unknown as PaymentLedgerTable
  return createPaymentLedger(table, { now })
}
