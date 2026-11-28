import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import test from 'node:test'
import { decodeProtectedHeader, jwtVerify, SignJWT } from 'jose'
import { createAccessHandlers } from '../src/accessHandlers.js'
import { appAccountTokenFor, type PricingAdminView } from '../src/billing/pricing.js'
import type { CourseWithAccess } from '../src/course/access.js'
import { accountIdFor, call, createMemoryAccessStore, setEnv, useTestAuth } from './helpers.js'

const playApi = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.example.course/purchases'
const googleKey = generateKeyPairSync('rsa', { modulusLength: 2048 })
const appleKey = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const transactionSigner = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })

function googleEnv(clientEmail: string, productType?: string) {
  return {
    GOOGLE_PLAY_PACKAGE_NAME: 'com.example.course',
    GOOGLE_PLAY_PRODUCT_ID: productType === 'subscription' ? 'monthly' : 'full_course',
    GOOGLE_PLAY_PRODUCT_TYPE: productType,
    GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({
      type: 'service_account',
      client_email: clientEmail,
      private_key_id: 'key-1',
      private_key: googleKey.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    }),
  }
}

function setup() {
  const store = createMemoryAccessStore({ accessMode: 'paid' })
  const handlers = createAccessHandlers(store)
  const purchase = (token: string, body: unknown) =>
    call(handlers.verifyStorePurchase, { path: 'billing/store-purchase', method: 'POST', token, body })
  const readCourse = async (token: string) => {
    const response = await call(handlers.getCourse, { path: 'course', token })
    assert.equal(response.status, 200)
    return (response.jsonBody as CourseWithAccess).access
  }
  return { store, handlers, purchase, readCourse }
}

test('Google Play one-time purchases are verified, acknowledged, and bound to one account', async t => {
  const clientEmail = 'play-one-time@example.iam.gserviceaccount.com'
  const purchases = new Map([
    ['token-good-000001', { purchaseState: 0, acknowledgementState: 0 }],
    ['token-pending-0001', { purchaseState: 2, acknowledgementState: 0 }],
    ['token-refunded-01', { purchaseState: 1, acknowledgementState: 1 }],
  ])
  let oauthCalls = 0
  const acknowledged: string[] = []
  const { token } = await useTestAuth(t, async (url, init) => {
    if (url === 'https://oauth2.googleapis.com/token') {
      oauthCalls += 1
      const form = new URLSearchParams(String(init?.body))
      assert.equal(form.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer')
      const { payload } = await jwtVerify(form.get('assertion') ?? '', googleKey.publicKey, {
        issuer: clientEmail,
        audience: 'https://oauth2.googleapis.com/token',
      })
      assert.equal(payload.scope, 'https://www.googleapis.com/auth/androidpublisher')
      return Response.json({ access_token: 'play-access-token', expires_in: 3600 })
    }
    const match = url.match(/\/purchases\/products\/full_course\/tokens\/([^/:]+)(:acknowledge)?$/)
    if (!match) return undefined
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer play-access-token')
    const record = purchases.get(decodeURIComponent(match[1]))
    if (!record) return Response.json({ error: { code: 404 } }, { status: 404 })
    if (match[2]) {
      assert.equal(init?.method, 'POST')
      acknowledged.push(match[1])
      record.acknowledgementState = 1
      return new Response(null, { status: 204 })
    }
    return Response.json({ kind: 'androidpublisher#productPurchase', ...record })
  })
  const { store, handlers, purchase, readCourse } = setup()
  const buyerToken = await token('play-buyer')
  const buyerId = accountIdFor('play-buyer')
  const adminToken = await token('course-admin', { roles: ['Course.Admin'] })

  assert.equal((await purchase(buyerToken, { store: 'google-play', purchaseToken: 'token-good-000001' })).status, 503)
  assert.deepEqual((await readCourse(buyerToken)).pricing.storeProductIds, {})

  setEnv(t, googleEnv(clientEmail))
  assert.deepEqual((await readCourse(buyerToken)).pricing.storeProductIds, { 'google-play': 'full_course' })
  const admin = await call(handlers.getPricing, { path: 'manage/pricing', token: adminToken })
  assert.deepEqual((admin.jsonBody as PricingAdminView).appStores, ['google-play'])

  for (const body of [
    {},
    { store: 'google-play' },
    { store: 'google-play', purchaseToken: 'short' },
    { store: 'google-play', purchaseToken: 'token with spaces!' },
    { store: 'amazon', purchaseToken: 'token-good-000001' },
    { store: 'apple', purchaseToken: 'token-good-000001' },
  ]) {
    assert.equal((await purchase(buyerToken, body)).status, 400, JSON.stringify(body))
  }
  assert.equal((await purchase(buyerToken, { store: 'google-play', purchaseToken: 'token-unknown-0001' })).status, 404)
  assert.equal((await purchase(buyerToken, { store: 'google-play', purchaseToken: 'token-refunded-01' })).status, 409)
  const pending = await purchase(buyerToken, { store: 'google-play', purchaseToken: 'token-pending-0001' })
  assert.equal(pending.status, 202)
  assert.deepEqual(pending.jsonBody, { status: 'pending' })
  assert.equal(store.members.size, 0)
  assert.deepEqual(acknowledged, [])

  const bought = await purchase(buyerToken, { store: 'google-play', purchaseToken: 'token-good-000001' })
  assert.equal(bought.status, 200)
  assert.deepEqual(bought.jsonBody, { status: 'active', membership: { source: 'google-play', expiresAt: null } })
  assert.deepEqual(acknowledged, ['token-good-000001'])
  assert.deepEqual(store.members.get(buyerId)?.storePurchase?.purchaseId, 'token-good-000001')
  const access = await readCourse(buyerToken)
  assert.equal(access.plan, 'paid')
  assert.deepEqual(access.pricing.storeProductIds, {})

  // Restoring is idempotent and does not acknowledge twice; the token cannot unlock a second account.
  assert.equal((await purchase(buyerToken, { store: 'google-play', purchaseToken: 'token-good-000001' })).status, 200)
  assert.deepEqual(acknowledged, ['token-good-000001'])
  assert.equal((await purchase(await token('friend'), { store: 'google-play', purchaseToken: 'token-good-000001' })).status, 409)
  assert.equal(store.members.has(accountIdFor('friend')), false)
  assert.equal(oauthCalls, 1)

  await call(handlers.revokeMember, { path: `manage/members/${buyerId}`, method: 'DELETE', token: adminToken, params: { accountId: buyerId } })
  assert.equal((await purchase(buyerToken, { store: 'google-play', purchaseToken: 'token-good-000001' })).status, 403)
  assert.equal((await readCourse(buyerToken)).plan, 'free')
})

test('Google Play subscriptions follow renewals and expiry through periodic re-checks', async t => {
  const now = Date.now()
  const subscription = {
    subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
    acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
    lineItems: [{ productId: 'monthly', expiryTime: new Date(now + 20 * 86_400_000).toISOString() }],
  }
  let lookups = 0
  let outage = false
  const acknowledged: string[] = []
  const { token } = await useTestAuth(t, (url, init) => {
    if (url === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'play-access-token', expires_in: 3600 })
    if (url === `${playApi}/subscriptions/monthly/tokens/sub-token-000001:acknowledge` && init?.method === 'POST') {
      acknowledged.push(url)
      subscription.acknowledgementState = 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED'
      return new Response(null, { status: 204 })
    }
    if (url !== `${playApi}/subscriptionsv2/tokens/sub-token-000001`) return undefined
    lookups += 1
    return outage ? new Response('unavailable', { status: 503 }) : Response.json(subscription)
  })
  setEnv(t, googleEnv('play-subscriptions@example.iam.gserviceaccount.com', 'subscription'))
  const { store, purchase, readCourse } = setup()
  const subscriberToken = await token('subscriber')
  const subscriberId = accountIdFor('subscriber')
  const age = (ms: number) => {
    const member = store.members.get(subscriberId)!
    member.storePurchase = { ...member.storePurchase!, checkedAt: new Date(Date.now() - ms).toISOString() }
  }

  assert.equal((await purchase(subscriberToken, { store: 'google-play', purchaseToken: 'sub-token-000001' })).status, 409)
  await store.recordStorePurchase(subscriberId, {
    store: 'google-play', purchaseId: 'sub-token-000001', productId: 'monthly', active: true,
    expiresAt: subscription.lineItems[0].expiryTime,
  })
  const bought = await purchase(subscriberToken, { store: 'google-play', purchaseToken: 'sub-token-000001' })
  assert.equal(bought.status, 200)
  assert.equal(store.members.get(subscriberId)?.expiresAt, subscription.lineItems[0].expiryTime)
  assert.equal(acknowledged.length, 1)

  // Recently checked memberships are served without calling Google.
  assert.equal((await readCourse(subscriberToken)).plan, 'paid')
  assert.equal(lookups, 2)

  subscription.lineItems[0].expiryTime = new Date(now + 50 * 86_400_000).toISOString()
  age(13 * 3_600_000)
  assert.equal((await readCourse(subscriberToken)).membership?.expiresAt, subscription.lineItems[0].expiryTime)
  assert.equal(lookups, 3)

  outage = true
  age(13 * 3_600_000)
  assert.equal((await readCourse(subscriberToken)).plan, 'paid')
  assert.equal(lookups, 4)

  outage = false
  subscription.subscriptionState = 'SUBSCRIPTION_STATE_EXPIRED'
  subscription.lineItems[0].expiryTime = new Date(now - 60_000).toISOString()
  age(13 * 3_600_000)
  assert.equal((await readCourse(subscriberToken)).plan, 'free')
  assert.equal(store.members.get(subscriberId)?.status, 'inactive')
  assert.equal(acknowledged.length, 1)
})

test('Apple purchases are verified with the App Store Server API and bound to the buying account', async t => {
  const config = {
    APPLE_BUNDLE_ID: 'com.example.course',
    APPLE_PRODUCT_ID: 'com.example.course.full',
    APPLE_PRODUCT_TYPE: 'one-time',
    APPLE_ISSUER_ID: '57246542-96fe-1a63-e053-0824d011072a',
    APPLE_KEY_ID: '2X9R4HXF34',
    APPLE_PRIVATE_KEY: appleKey.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
  }
  const buyerId = accountIdFor('apple-buyer')
  const now = Date.now()
  const signed = (claims: Record<string, unknown>) =>
    new SignJWT(claims).setProtectedHeader({ alg: 'ES256', x5c: ['test'] }).sign(transactionSigner.privateKey)
  const base = { bundleId: config.APPLE_BUNDLE_ID, productId: config.APPLE_PRODUCT_ID, type: 'Non-Consumable', appAccountToken: appAccountTokenFor(buyerId) }
  const sandbox = new Map<string, string>([
    ['2000000111', await signed({ ...base, transactionId: '2000000111', originalTransactionId: '2000000100' })],
    ['2000000222', await signed({ ...base, transactionId: '2000000222', originalTransactionId: '2000000222', revocationDate: now - 1000 })],
    ['2000000333', await signed({ ...base, transactionId: '2000000333', originalTransactionId: '2000000333', productId: 'other.product' })],
    ['2000000444', await signed({ ...base, transactionId: '2000000444', originalTransactionId: '2000000444', appAccountToken: appAccountTokenFor(accountIdFor('someone-else')) })],
    ['2000000555', await signed({ ...base, transactionId: '2000000555', originalTransactionId: '2000000500', type: 'Auto-Renewable Subscription', expiresDate: now - 86_400_000 })],
  ])
  const subscriptionExpiry = now + 30 * 86_400_000
  const subscriptionStatus = {
    data: [{
      subscriptionGroupIdentifier: '21000000',
      lastTransactions: [{
        originalTransactionId: '2000000500',
        status: 1,
        signedTransactionInfo: await signed({ ...base, type: 'Auto-Renewable Subscription', transactionId: '2000000599', originalTransactionId: '2000000500', expiresDate: subscriptionExpiry }),
      }],
    }],
  }
  const hosts: string[] = []
  const { token } = await useTestAuth(t, async (url, init) => {
    const match = url.match(/^https:\/\/api\.storekit(-sandbox)?\.apple\.com\/inApps\/v1\/(transactions|subscriptions)\/(\d+)$/)
    if (!match) return undefined
    hosts.push(match[1] ? 'sandbox' : 'production')
    const bearer = new Headers(init?.headers).get('authorization')?.replace(/^Bearer /, '') ?? ''
    assert.equal(decodeProtectedHeader(bearer).kid, config.APPLE_KEY_ID)
    const { payload } = await jwtVerify(bearer, appleKey.publicKey, { issuer: config.APPLE_ISSUER_ID, audience: 'appstoreconnect-v1' })
    assert.equal(payload.bid, config.APPLE_BUNDLE_ID)
    if (!match[1]) return Response.json({ errorCode: 4040010 }, { status: 404 })
    if (match[2] === 'subscriptions') return match[3] === '2000000500' ? Response.json(subscriptionStatus) : Response.json({}, { status: 404 })
    const transaction = sandbox.get(match[3])
    return transaction ? Response.json({ signedTransactionInfo: transaction }) : Response.json({ errorCode: 4040010 }, { status: 404 })
  })
  setEnv(t, config)
  const { store, purchase, readCourse } = setup()
  const buyerToken = await token('apple-buyer')

  assert.match(appAccountTokenFor(buyerId), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  assert.deepEqual((await readCourse(buyerToken)).pricing.storeProductIds, { apple: config.APPLE_PRODUCT_ID })
  assert.equal((await purchase(buyerToken, { store: 'apple', transactionId: 'abc' })).status, 400)
  assert.equal((await purchase(buyerToken, { store: 'apple', transactionId: '2000000999' })).status, 404)
  assert.equal((await purchase(buyerToken, { store: 'apple', transactionId: '2000000222' })).status, 409)
  assert.equal((await purchase(buyerToken, { store: 'apple', transactionId: '2000000333' })).status, 404)
  assert.equal((await purchase(buyerToken, { store: 'apple', transactionId: '2000000444' })).status, 403)
  assert.equal(store.members.size, 0)

  hosts.length = 0
  const bought = await purchase(buyerToken, { store: 'apple', transactionId: '2000000111' })
  assert.equal(bought.status, 200)
  assert.deepEqual(hosts, ['production', 'sandbox'])
  assert.deepEqual(store.members.get(buyerId)?.storePurchase?.purchaseId, '2000000100')
  assert.equal((await readCourse(buyerToken)).plan, 'paid')

  // A subscription transaction is judged by the subscription's current status, not by the older renewal presented.
  const subscriberToken = await token('apple-subscriber')
  const subscriberId = accountIdFor('apple-subscriber')
  const subscribed = await purchase(subscriberToken, { store: 'apple', transactionId: '2000000555' })
  assert.equal(subscribed.status, 403)
  sandbox.set('2000000555', await signed({ ...base, appAccountToken: appAccountTokenFor(subscriberId), transactionId: '2000000555', originalTransactionId: '2000000500', type: 'Auto-Renewable Subscription', expiresDate: now - 86_400_000 }))
  assert.equal((await purchase(subscriberToken, { store: 'apple', transactionId: '2000000555' })).status, 409)
  await store.recordStorePurchase(subscriberId, {
    store: 'apple', purchaseId: '2000000500', productId: config.APPLE_PRODUCT_ID, active: true,
    expiresAt: new Date(subscriptionExpiry).toISOString(),
  })
  const renewed = await purchase(subscriberToken, { store: 'apple', transactionId: '2000000555' })
  assert.equal(renewed.status, 200)
  assert.equal(store.members.get(subscriberId)?.expiresAt, new Date(subscriptionExpiry).toISOString())
})
