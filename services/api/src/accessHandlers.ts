import type { HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions'
import { adminOnly, authenticated, json, readJson, readText } from './http.js'
import { course } from './course/course.js'
import { applyCourseAccess, createCourseCatalog } from './course/access.js'
import {
  appAccountTokenFor,
  isAccountId,
  isAppStore,
  isCheckoutProvider,
  isMembershipActive,
  outlasts,
  parseMemberGrant,
  parsePricingSettings,
  type AppStore,
  type CheckoutProvider,
  type Membership,
  type PricingAdminView,
  type StoreCheck,
  type StoredPricingSettings,
  type StoreProductIds,
} from './billing/pricing.js'
import { createCheckoutSession, getStripePaymentDetails, interpretStripeEvent, refundStripeCheckout, verifyStripeSignature } from './billing/stripe.js'
import { createCoinbaseCheckout, interpretCoinbaseEvent, refundCoinbaseCheckout, verifyCoinbaseSignature, type CoinbaseCredentials } from './billing/coinbase.js'
import {
  acknowledgeGooglePlayPurchase,
  parseServiceAccount,
  verifyGooglePlayPurchase,
  type GooglePlayConfig,
} from './billing/googlePlay.js'
import { verifyAppleTransaction, type AppleConfig } from './billing/appleAppStore.js'
import { MinimumAccessError, type AccessStore } from './billing/store.js'
import type { LedgerPayment, PaymentLedger } from './billing/paymentLedger.js'

const maxWebhookBytes = 262_144
// Store purchases have no webhook here, so signed-in visits re-check them: daily-ish while active, quickly once a period ends.
const activeStoreRecheckMs = 12 * 60 * 60 * 1000
const lapsedStoreRecheckMs = 5 * 60 * 1000
const storeProductIdPattern = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,149}$/

function webOrigin(): string | null {
  const { WEB_ORIGIN } = process.env
  if (!WEB_ORIGIN) return null
  try {
    const url = new URL(WEB_ORIGIN)
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return null
    return url.origin
  } catch {
    return null
  }
}

function getStripeConfig(): { secretKey: string; origin: string } | null {
  const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } = process.env
  const origin = webOrigin()
  return STRIPE_SECRET_KEY && STRIPE_WEBHOOK_SECRET && origin ? { secretKey: STRIPE_SECRET_KEY, origin } : null
}

function getCoinbaseConfig(): { credentials: CoinbaseCredentials; origin: string } | null {
  const { COINBASE_API_KEY_ID, COINBASE_API_KEY_SECRET, COINBASE_WEBHOOK_SECRET } = process.env
  const origin = webOrigin()
  return COINBASE_API_KEY_ID && COINBASE_API_KEY_SECRET && COINBASE_WEBHOOK_SECRET && origin
    ? { credentials: { keyId: COINBASE_API_KEY_ID, keySecret: COINBASE_API_KEY_SECRET }, origin }
    : null
}

function availableProviders(): CheckoutProvider[] {
  const providers: CheckoutProvider[] = []
  if (getStripeConfig()) providers.push('stripe')
  if (getCoinbaseConfig()) providers.push('coinbase')
  return providers
}

function getGooglePlayConfig(): GooglePlayConfig | null {
  const { GOOGLE_PLAY_PACKAGE_NAME, GOOGLE_PLAY_PRODUCT_ID, GOOGLE_PLAY_PRODUCT_TYPE, GOOGLE_PLAY_SERVICE_ACCOUNT_JSON } = process.env
  if (!GOOGLE_PLAY_PACKAGE_NAME || !GOOGLE_PLAY_PRODUCT_ID || !GOOGLE_PLAY_SERVICE_ACCOUNT_JSON) return null
  if (!/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(GOOGLE_PLAY_PACKAGE_NAME)) return null
  if (!storeProductIdPattern.test(GOOGLE_PLAY_PRODUCT_ID)) return null
  const productType = GOOGLE_PLAY_PRODUCT_TYPE || 'one-time'
  if (productType !== 'one-time' && productType !== 'subscription') return null
  const serviceAccount = parseServiceAccount(GOOGLE_PLAY_SERVICE_ACCOUNT_JSON)
  return serviceAccount
    ? { packageName: GOOGLE_PLAY_PACKAGE_NAME, productId: GOOGLE_PLAY_PRODUCT_ID, productType, serviceAccount }
    : null
}

function getAppleConfig(): AppleConfig | null {
  const { APPLE_BUNDLE_ID, APPLE_PRODUCT_ID, APPLE_ISSUER_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env
  if (!APPLE_BUNDLE_ID || !APPLE_PRODUCT_ID || !APPLE_ISSUER_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) return null
  if (!storeProductIdPattern.test(APPLE_PRODUCT_ID) || !APPLE_PRIVATE_KEY.includes('PRIVATE KEY')) return null
  return { bundleId: APPLE_BUNDLE_ID, productId: APPLE_PRODUCT_ID, issuerId: APPLE_ISSUER_ID, keyId: APPLE_KEY_ID, privateKey: APPLE_PRIVATE_KEY }
}

type StoreVerifier = {
  productId: string
  // productId lets re-checks use the product a member actually bought, even after the configured product changes.
  verify(purchaseId: string, productId?: string): Promise<StoreCheck>
  acknowledge(purchaseId: string, productId: string): Promise<void>
}

function storeVerifier(name: AppStore): StoreVerifier | null {
  if (name === 'google-play') {
    const config = getGooglePlayConfig()
    return config && {
      productId: config.productId,
      verify: (purchaseId, productId = config.productId) => verifyGooglePlayPurchase({ ...config, productId }, purchaseId),
      acknowledge: (purchaseId, productId) => acknowledgeGooglePlayPurchase({ ...config, productId }, purchaseId),
    }
  }
  const config = getAppleConfig()
  return config && {
    productId: config.productId,
    verify: (purchaseId, productId = config.productId) => verifyAppleTransaction({ ...config, productId }, purchaseId),
    acknowledge: async () => {},
  }
}

function configuredStoreProductIds(): StoreProductIds {
  const ids: StoreProductIds = {}
  const google = getGooglePlayConfig()
  const apple = getAppleConfig()
  if (google?.productType === 'one-time') ids['google-play'] = google.productId
  if (apple && process.env.APPLE_PRODUCT_TYPE === 'one-time') ids.apple = apple.productId
  return ids
}

// Google purchase tokens are opaque URL-safe strings; Apple transaction IDs are numeric strings.
function parseStorePurchase(body: unknown): { store: AppStore; purchaseId: string } | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const { store, purchaseToken, transactionId } = body as Record<string, unknown>
  if (store === 'google-play' && typeof purchaseToken === 'string' && /^[A-Za-z0-9._-]{10,4096}$/.test(purchaseToken)) {
    return { store, purchaseId: purchaseToken }
  }
  if (store === 'apple' && typeof transactionId === 'string' && /^\d{1,32}$/.test(transactionId)) {
    return { store, purchaseId: transactionId }
  }
  return null
}

// Payment providers call webhooks without a user token; each handler authenticates the raw body by signature instead.
async function receiveWebhook(
  request: HttpRequest,
  context: InvocationContext,
  provider: string,
  secret: string | undefined,
  verify: (payload: string, secret: string) => boolean,
  apply: (event: unknown) => Promise<void>,
): Promise<HttpResponseInit> {
  try {
    if (!secret) return json(503, { error: `${provider} webhooks are not configured.` })
    const payload = await readText(request, maxWebhookBytes)
    if (payload === null) return json(413, { error: 'The event payload is too large.' })
    if (!verify(payload, secret)) return json(400, { error: `The ${provider} signature is invalid.` })
    let event: unknown
    try {
      event = JSON.parse(payload)
    } catch {
      return json(400, { error: 'The event payload is invalid.' })
    }
    await apply(event)
    return json(200, { received: true })
  } catch (error) {
    context.error(`${provider} webhook processing failed.`, error)
    return json(500, { error: 'The event could not be processed.' })
  }
}

function routeAccountId(request: HttpRequest): string | null {
  const accountId = request.params.accountId?.toLowerCase()
  return isAccountId(accountId) ? accountId : null
}

export function createAccessHandlers(store: AccessStore, options: { paymentLedger?: () => Promise<PaymentLedger> } = {}) {
  const knownTrackIds = new Set<string>(course.learningTracks.map(track => track.id))
  const knownLessonIds = new Set(course.lessons.map(lesson => lesson.id))
  const adminView = async (settings?: StoredPricingSettings): Promise<PricingAdminView> => ({
    settings: settings ?? await store.loadPricing(),
    checkoutProviders: availableProviders(),
    appStores: Object.keys(configuredStoreProductIds()).filter(isAppStore),
  })
  const paymentLedger = options.paymentLedger

  async function restoreOrRevokeRefundedMembership(
    ledger: PaymentLedger,
    payment: LedgerPayment,
  ): Promise<void> {
    const membership = await store.getMembership(payment.accountId)
    if (!membership || membership.source !== payment.provider ||
        (payment.provider === 'stripe'
          ? membership.stripeCheckoutSessionId !== payment.checkoutId
          : membership.coinbaseCheckoutId !== payment.checkoutId)) return

    const replacement = (await ledger.listOwnedPayments(payment.accountId)).find(candidate =>
      candidate.checkoutId !== payment.checkoutId && candidate.paidAt &&
      candidate.refundStatus !== 'pending' && candidate.refundStatus !== 'succeeded')
    if (replacement?.provider === 'coinbase' && replacement.paidAt) {
      await store.recordCoinbasePayment(payment.accountId, {
        checkoutId: replacement.checkoutId, expiresAt: null, minimumAccess: true, paidAt: replacement.paidAt,
      })
      return
    }
    if (replacement?.provider === 'stripe' && replacement.paidAt) {
      const config = getStripeConfig()
      if (!config) return
      const details = await getStripePaymentDetails(config.secretKey, replacement.checkoutId)
      if (details.paymentStatus !== 'paid' || details.mode !== 'payment') return
      await store.recordStripeCheckout(payment.accountId, {
        customerId: details.customerId, subscriptionId: null, checkoutSessionId: replacement.checkoutId,
        minimumAccess: true, paidAt: replacement.paidAt,
      })
      return
    }
    if (payment.provider === 'stripe') await store.recordStripeRefund(payment.accountId, payment.checkoutId)
    else await store.recordCoinbaseRefund(payment.accountId, payment.checkoutId)
  }

  async function refreshStoreMembership(membership: Membership | null, context: InvocationContext, now = Date.now()): Promise<Membership | null> {
    if (!membership?.storePurchase || !isAppStore(membership.source) || membership.status !== 'active') return membership
    const age = now - Date.parse(membership.storePurchase.checkedAt)
    const due = isMembershipActive(membership, now) ? age > activeStoreRecheckMs : age > lapsedStoreRecheckMs
    const verifier = due ? storeVerifier(membership.source) : null
    if (!verifier) return membership
    const { purchaseId, productId } = membership.storePurchase
    try {
      const check = await verifier.verify(purchaseId, productId || undefined)
      if (check.status === 'pending') return membership
      if (check.status === 'active' && check.needsAcknowledgement) await verifier.acknowledge(purchaseId, check.productId)
      return await store.recordStorePurchase(membership.accountId, {
        store: membership.source,
        purchaseId,
        productId: check.status === 'active' ? check.productId : productId,
        active: check.status === 'active',
        expiresAt: check.status === 'active' ? check.expiresAt : membership.expiresAt,
      })
    } catch (error) {
      // A store outage must not lock members out; the next visit tries again.
      context.warn(`Re-checking a ${membership.source} purchase failed.`, error)
      return membership
    }
  }

  async function currentCourseAccess(user: { userKey: string; isAdmin: boolean }, context: InvocationContext) {
    const settings = await store.loadPricing()
    const membership = await refreshStoreMembership(await store.getMembership(user.userKey), context)
    return applyCourseAccess(course, {
      accountId: user.userKey,
      isAdmin: user.isAdmin,
      settings,
      membership,
      checkoutProviders: settings.interval === 'one-time' ? availableProviders() : [],
      storeProductIds: settings.interval === 'one-time' ? configuredStoreProductIds() : {},
    })
  }

  return {
    getCourse: authenticated(async (user, _request, context) =>
      json(200, createCourseCatalog(await currentCourseAccess(user, context)), { 'Cache-Control': 'private, no-store' })),

    getLesson: authenticated(async (user, request, context) => {
      const lessonId = request.params.lessonId
      if (!lessonId || !knownLessonIds.has(lessonId)) return json(404, { error: 'Lesson not found.' })

      const courseView = await currentCourseAccess(user, context)
      if (courseView.access.lockedLessonIds.includes(lessonId)) {
        context.log(JSON.stringify({ event: 'course.lesson.denied', accountId: user.userKey, lessonId }))
        return json(403, { error: 'This lesson requires full course access.' })
      }

      const lesson = course.lessons.find(candidate => candidate.id === lessonId)
      const guide = course.lessonGuides[lessonId]
      if (!lesson || !guide) throw new Error(`Course content is missing for lesson "${lessonId}".`)

      context.log(JSON.stringify({ event: 'course.lesson.read', accountId: user.userKey, lessonId }))
      return json(200, {
        lesson,
        guide,
        deviceReadyLessonTip: course.deviceReadyLessonTips[lessonId] ?? null,
        watermark: `Licensed learner reference ${user.userKey.slice(-8)}`,
      }, { 'Cache-Control': 'private, no-store' })
    }),

    getPricing: adminOnly(async () => json(200, await adminView())),

    updatePricing: adminOnly(async (user, request) => {
      const parsed = parsePricingSettings(await readJson(request), knownTrackIds)
      if (!parsed.ok) return json(400, { error: parsed.error })
      if (parsed.value.interval !== 'one-time') return json(400, { error: 'New purchases must use one-time pricing.' })
      return json(200, await adminView(await store.savePricing(parsed.value, user.userKey)))
    }),

    listMembers: adminOnly(async () => json(200, { members: await store.listMemberships() })),

    grantMember: adminOnly(async (user, request) => {
      const accountId = routeAccountId(request)
      if (!accountId) return json(400, { error: 'Provide a valid 64-character account ID.' })
      const body = await readJson(request)
      if (body === null) return json(400, { error: 'Provide the access grant as JSON.' })
      const parsed = parseMemberGrant(body)
      if (!parsed.ok) return json(400, { error: parsed.error })
      try {
        return json(200, { member: await store.grantMembership(accountId, parsed.value, user.userKey) })
      } catch (error) {
        if (error instanceof MinimumAccessError) return json(409, { error: error.message })
        throw error
      }
    }),

    revokeMember: adminOnly(async (user, request) => {
      const accountId = routeAccountId(request)
      if (!accountId) return json(400, { error: 'Provide a valid 64-character account ID.' })
      let member: Membership | null
      try {
        member = await store.revokeMembership(accountId, user.userKey)
      } catch (error) {
        if (error instanceof MinimumAccessError) return json(409, { error: error.message })
        throw error
      }
      if (!member) return json(404, { error: 'No membership exists for that account ID.' })
      return json(200, { member })
    }),

    startCheckout: authenticated(async (user, request, context) => {
      const providers = availableProviders()
      if (providers.length === 0) {
        return json(503, { error: 'Online checkout is not configured. Ask the course administrator for access.' })
      }
      const body = await readJson(request)
      const fields = body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : {}
      const { lessonId } = fields
      if (lessonId !== undefined && (typeof lessonId !== 'string' || !knownLessonIds.has(lessonId))) {
        return json(400, { error: 'Unknown lesson.' })
      }
      const requested = fields.provider ?? providers[0]
      if (!isCheckoutProvider(requested)) return json(400, { error: 'Unknown payment provider.' })
      if (!providers.includes(requested)) return json(503, { error: 'That payment option is not available right now.' })
      const settings = await store.loadPricing()
      if (settings.interval !== 'one-time') return json(409, { error: 'Online checkout is unavailable until an administrator sets a one-time price.' })
      if (isMembershipActive(await store.getMembership(user.userKey))) {
        return json(409, { error: 'Your account already has full access.' })
      }
      const returnHash = lessonId ? `#lesson/${lessonId}` : ''
      if (!paymentLedger) return json(503, { error: 'Refund protection is temporarily unavailable; checkout cannot be started.' })
      let checkout: { id: string; url: string }
      try {
        if (requested === 'coinbase') {
          const config = getCoinbaseConfig()!
          checkout = await createCoinbaseCheckout(config.credentials, {
            accountId: user.userKey,
            settings,
            successUrl: `${config.origin}/?checkout=success${returnHash}`,
            failUrl: `${config.origin}/?checkout=cancelled${returnHash}`,
          })
        } else {
          const config = getStripeConfig()!
          checkout = await createCheckoutSession(config.secretKey, {
            accountId: user.userKey,
            settings,
            successUrl: `${config.origin}/?checkout=success${returnHash}`,
            cancelUrl: `${config.origin}/?checkout=cancelled${returnHash}`,
          })
        }
        const saved = await (await paymentLedger()).createCheckout(user.userKey, requested, checkout.id)
        if (saved.kind === 'unavailable') throw new Error('Checkout ownership could not be saved.')
      } catch (error) {
        context.error(`Starting ${requested} checkout failed.`, error)
        return json(502, { error: 'Secure checkout could not be opened. Try again in a moment or choose another payment option.' })
      }
      return json(200, { url: checkout.url })
    }),

    listRefunds: authenticated(async user => {
      if (!paymentLedger) return json(503, { error: 'Refund service is not configured.' })
      const ledger = await paymentLedger()
      const payments = await ledger.listOwnedPayments(user.userKey)
      const now = Date.now()
      return json(200, {
        payments: payments.map(payment => {
          const age = payment.paidAt ? now - Date.parse(payment.paidAt) : Number.POSITIVE_INFINITY
          return {
            provider: payment.provider,
            checkoutId: payment.checkoutId,
            paidAt: payment.paidAt,
            status: payment.refundStatus,
            disputeStatus: payment.disputeStatus,
            eligible: payment.refundStatus === 'none' && payment.disputeStatus !== 'open' &&
              payment.disputeStatus !== 'lost' &&
              age >= 0 && age < 24 * 60 * 60 * 1000,
          }
        }),
      }, { 'Cache-Control': 'private, no-store' })
    }),

    requestRefund: authenticated(async (user, request, context) => {
      if (!paymentLedger) return json(503, { error: 'Refund service is not configured.' })
      const body = await readJson(request)
      const fields = body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : {}
      const { provider, checkoutId } = fields
      if (!isCheckoutProvider(provider) || typeof checkoutId !== 'string') {
        return json(400, { error: 'Provide a valid payment provider and checkout ID.' })
      }
      if (provider === 'stripe' ? !process.env.STRIPE_SECRET_KEY
        : !process.env.COINBASE_API_KEY_ID || !process.env.COINBASE_API_KEY_SECRET) {
        return json(503, { error: 'Refunds for this payment method are not configured. Contact the course administrator.' })
      }

      const ledger = await paymentLedger()
      const requested = await ledger.requestRefund(user.userKey, provider, checkoutId)
      if (requested.kind === 'not_found') return json(404, { error: 'No matching payment was found for this account.' })
      if (requested.kind === 'unpaid') return json(409, { error: 'This payment is not confirmed as paid yet.' })
      if (requested.kind === 'not_eligible') return json(409, { error: 'Refund requests must be made within 24 hours of payment.' })
      if (requested.kind === 'disputed') return json(409, { error: 'This payment is in a dispute process and cannot be refunded here.' })
      if (requested.kind === 'failed' || requested.kind === 'succeeded') {
        if (requested.kind === 'succeeded') await restoreOrRevokeRefundedMembership(ledger, requested.payment)
        return json(200, { status: requested.kind })
      }
      if (requested.kind !== 'ready') throw new Error('Unexpected refund request state.')

      const { payment } = requested
      let result: { status: 'pending' | 'succeeded' | 'failed'; refundId?: string }
      try {
        if (provider === 'stripe') {
          const refund = await refundStripeCheckout(process.env.STRIPE_SECRET_KEY!, checkoutId, payment.idempotencyKey!)
          result = {
            status: refund.status === 'succeeded' ? 'succeeded'
              : refund.status === 'failed' || refund.status === 'canceled' ? 'failed' : 'pending',
            ...(refund.refundId ? { refundId: refund.refundId } : {}),
          }
        } else {
          const refund = await refundCoinbaseCheckout({
            keyId: process.env.COINBASE_API_KEY_ID!,
            keySecret: process.env.COINBASE_API_KEY_SECRET!,
          }, checkoutId, payment.idempotencyKey!)
          result = {
            status: refund.status === 'COMPLETED' ? 'succeeded'
              : refund.status === 'FAILED' ? 'failed' : 'pending',
            ...(refund.refundId ? { refundId: refund.refundId } : {}),
          }
        }
      } catch (error) {
        context.warn(`${provider} refund outcome is pending reconciliation.`, error)
        return json(202, {
          status: 'pending',
          message: 'The provider has not confirmed the refund yet. Retry to safely check its status.',
        })
      }

      const outcome = await ledger.recordRefundOutcome(user.userKey, provider, checkoutId, {
        idempotencyKey: payment.idempotencyKey!,
        status: result.status,
        ...(result.refundId ? { providerRefundId: result.refundId } : {}),
      })
      if (!('payment' in outcome)) {
        throw new Error('The refund result could not be matched to the pending payment.')
      }
      if (outcome.payment.refundStatus === 'succeeded') await restoreOrRevokeRefundedMembership(ledger, outcome.payment)
      return json(outcome.payment.refundStatus === 'pending' ? 202 : 200, { status: outcome.payment.refundStatus })
    }),

    // Store builds call this after an in-app purchase or a restore; the store itself is the source of truth.
    verifyStorePurchase: authenticated(async (user, request, context) => {
      const purchase = parseStorePurchase(await readJson(request))
      if (!purchase) return json(400, { error: 'Provide the store and its purchase token or transaction ID.' })
      const verifier = storeVerifier(purchase.store)
      if (!verifier) return json(503, { error: 'In-app purchases from that store are not set up yet.' })
      const settings = await store.loadPricing()
      let check: StoreCheck
      try {
        check = await verifier.verify(purchase.purchaseId)
      } catch (error) {
        context.error(`Verifying a ${purchase.store} purchase failed.`, error)
        return json(502, { error: 'The store could not confirm this purchase right now. Try again in a moment.' })
      }
      if (check.status === 'not-found') return json(404, { error: 'The store has no matching purchase of this course.' })
      if (check.status === 'pending') return json(202, { status: 'pending' })
      if (check.status === 'inactive') return json(409, { error: 'That purchase is no longer active.' })
      if (check.accountToken && check.accountToken !== appAccountTokenFor(user.userKey)) {
        return json(403, { error: 'This purchase was made while signed in to a different account.' })
      }

      const owner = await store.claimStorePurchase(purchase.store, check.purchaseId, user.userKey)
      if (owner !== user.userKey) {
        return json(409, { error: 'This purchase already unlocked a different account. Sign in with that account to use it.' })
      }
      const existing = await store.getMembership(user.userKey)
      const samePurchase = existing?.source === purchase.store && existing.storePurchase?.purchaseId === check.purchaseId
      if (!samePurchase && (settings.interval !== 'one-time' || !configuredStoreProductIds()[purchase.store] || check.expiresAt !== null)) {
        return json(409, { error: 'Only one-time course purchases are available.' })
      }
      if (samePurchase && existing.status === 'revoked') {
        return json(403, { error: 'The course administrator removed the access from this purchase.' })
      }

      // Acknowledge before granting so Google refunds any purchase that never unlocked the course.
      if (check.needsAcknowledgement) {
        try {
          await verifier.acknowledge(check.purchaseId, check.productId)
        } catch (error) {
          context.error(`Acknowledging a ${purchase.store} purchase failed.`, error)
          return json(502, { error: 'The store could not confirm this purchase right now. Try again in a moment.' })
        }
      }
      // Keep a longer-lasting membership from another source, such as a lifetime admin grant.
      if (existing && !samePurchase && isMembershipActive(existing) && !outlasts(check.expiresAt, existing.expiresAt)) {
        return json(200, { status: 'active', membership: { source: existing.source, expiresAt: existing.expiresAt } })
      }
      const membership = await store.recordStorePurchase(user.userKey, {
        store: purchase.store,
        purchaseId: check.purchaseId,
        productId: check.productId,
        active: true,
        expiresAt: check.expiresAt,
      })
      return json(200, { status: 'active', membership: { source: membership.source, expiresAt: membership.expiresAt } })
    }),

    stripeWebhook: (request: HttpRequest, context: InvocationContext) => receiveWebhook(
      request,
      context,
      'Stripe',
      process.env.STRIPE_WEBHOOK_SECRET,
      (payload, secret) => verifyStripeSignature(payload, request.headers.get('stripe-signature'), secret),
      async (event) => {
        const change = interpretStripeEvent(event)
        if (change.kind === 'checkout') {
          if (change.minimumAccess) {
            if (!paymentLedger || !change.paidAt) throw new Error('Paid Stripe checkout cannot be recorded for refunds.')
            const confirmation = await (await paymentLedger()).confirmPaid(
              'stripe', change.checkoutSessionId, change.paidAt, change.paymentIntentId ?? undefined,
            )
            if (confirmation.kind === 'not_found' || confirmation.kind === 'timestamp_conflict') {
              throw new Error('Paid Stripe checkout does not match the recorded checkout.')
            }
          }
          await store.recordStripeCheckout(change.accountId, {
            customerId: change.customerId,
            subscriptionId: change.subscriptionId,
            checkoutSessionId: change.checkoutSessionId,
            minimumAccess: change.minimumAccess,
            ...(change.paidAt ? { paidAt: change.paidAt } : {}),
          })
        } else if (change.kind === 'subscription') {
          await store.updateStripeSubscription(change.accountId, change.subscriptionId, change.active)
        } else if (change.kind === 'refund' || change.kind === 'dispute' || change.kind === 'disputeClosed') {
          if (!paymentLedger) return
          const ledger = await paymentLedger()
          const payment = await ledger.findPaymentByProviderId('stripe', change.paymentIntentId)
          if (!payment) return
          if (change.kind === 'refund') {
            const result = await ledger.recordExternalRefund(payment.accountId, 'stripe', payment.checkoutId)
            if (result.kind === 'updated' || result.kind === 'unchanged') {
              await restoreOrRevokeRefundedMembership(ledger, result.payment)
            }
          } else if (change.kind === 'dispute') {
            await ledger.recordDisputeStatus(payment.accountId, 'stripe', payment.checkoutId, 'open')
            await store.recordStripeRefund(payment.accountId, payment.checkoutId)
          } else if (change.kind === 'disputeClosed') {
            const result = await ledger.recordDisputeStatus(payment.accountId, 'stripe', payment.checkoutId, change.outcome)
            if (change.outcome === 'won' && 'payment' in result && result.payment.refundStatus !== 'succeeded') {
              await store.restoreStripeMembership(payment.accountId, payment.checkoutId)
            }
          }
        }
      },
    ),

    coinbaseWebhook: (request: HttpRequest, context: InvocationContext) => receiveWebhook(
      request,
      context,
      'Coinbase',
      process.env.COINBASE_WEBHOOK_SECRET,
      (payload, secret) => verifyCoinbaseSignature(
        payload,
        // X-Hook0-Signature is the deprecated name Coinbase still sends with the same value.
        request.headers.get('x-webhook-signature') ?? request.headers.get('x-hook0-signature'),
        secret,
        name => request.headers.get(name),
      ),
      async (event) => {
        const change = interpretCoinbaseEvent(event)
        if (change.kind === 'payment') {
          if (change.minimumAccess) {
            if (!paymentLedger) throw new Error('Paid Coinbase checkout cannot be recorded for refunds.')
            const confirmation = await (await paymentLedger()).confirmPaid('coinbase', change.checkoutId, change.paidAt)
            if (confirmation.kind === 'not_found' || confirmation.kind === 'timestamp_conflict') {
              throw new Error('Paid Coinbase checkout does not match the recorded checkout.')
            }
          }
          await store.recordCoinbasePayment(change.accountId, {
            checkoutId: change.checkoutId, expiresAt: change.expiresAt, minimumAccess: change.minimumAccess, paidAt: change.paidAt,
          })
        } else if (change.kind === 'refund') {
          if (paymentLedger) {
            const ledger = await paymentLedger()
            const refunded = await ledger.recordExternalRefund(change.accountId, 'coinbase', change.checkoutId)
            if (refunded.kind === 'updated' || refunded.kind === 'unchanged') {
              await restoreOrRevokeRefundedMembership(ledger, refunded.payment)
              return
            }
          }
          await store.recordCoinbaseRefund(change.accountId, change.checkoutId)
        }
      },
    ),
  }
}
