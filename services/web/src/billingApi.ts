import type { CourseAccess } from '../../api/src/course/access'
import {
  billingIntervals,
  isAppStore,
  isCheckoutProvider,
  isCurrencyCode,
  membershipSources,
  type AppStore,
  type CheckoutProvider,
  type MemberGrant,
  type Membership,
  type PricingAdminView,
  type PricingSettings,
} from '../../api/src/billing/pricing'
import { apiBaseUrl } from './apiConfig'
import type { FeedbackApi } from './feedbackApi'
import type { StoreChannel, StorePurchaseProof } from './storeChannel'

export type AdminApi = {
  getPricing: () => Promise<PricingAdminView>
  savePricing: (settings: PricingSettings) => Promise<PricingAdminView>
  listMembers: () => Promise<Membership[]>
  grantMember: (accountId: string, grant: MemberGrant) => Promise<Membership>
  revokeMember: (accountId: string) => Promise<Membership>
}

export type AccessNotice = {
  tone: 'info' | 'success' | 'warning'
  text: string
  action?: { label: string; run: () => void }
}

export type CheckoutControls = {
  start: (provider: CheckoutProvider, lessonId?: string) => void
  busy: CheckoutProvider | null
  error: string | null
}

export type StoreBillingControls = {
  store: AppStore
  status: 'connecting' | 'ready' | 'unavailable'
  // The localized price reported by the store, which can differ from the website price.
  price: string | null
  busy: 'purchase' | 'restore' | null
  error: string | null
  purchase: () => void
  restore: () => void
}

export type RefundPayment = {
  provider: CheckoutProvider
  checkoutId: string
  paidAt: string | null
  status: 'none' | 'pending' | 'succeeded' | 'failed'
  disputeStatus: 'none' | 'open' | 'won' | 'lost'
  eligible: boolean
}

export type RefundApi = {
  listPayments: () => Promise<RefundPayment[]>
  requestRefund: (payment: RefundPayment) => Promise<RefundPayment['status']>
}

export type AccessControls = {
  access: CourseAccess
  channel?: StoreChannel
  checkout?: CheckoutControls
  storeBilling?: StoreBillingControls
  notice?: AccessNotice | null
  dismissNotice?: () => void
  adminApi?: AdminApi
  refundApi?: RefundApi
  feedbackApi?: FeedbackApi
  onAccessChanged?: () => void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === 'string')

const isProviderList = (value: unknown): value is CheckoutProvider[] =>
  Array.isArray(value) && value.every(isCheckoutProvider)

const isStoreProductIds = (value: unknown): boolean =>
  isRecord(value) && Object.entries(value).every(([store, productId]) => isAppStore(store) && typeof productId === 'string')

export function isCourseAccess(value: unknown): value is CourseAccess {
  if (!isRecord(value) || !isRecord(value.pricing)) return false
  const { pricing, membership } = value
  return typeof value.accountId === 'string' &&
    (value.plan === 'open' || value.plan === 'free' || value.plan === 'paid') &&
    typeof value.isAdmin === 'boolean' &&
    isStringList(value.lockedLessonIds) &&
    isStringList(value.freeTrackIds) &&
    typeof value.handsOnLabCount === 'number' &&
    Number.isInteger(value.handsOnLabCount) &&
    typeof pricing.productName === 'string' &&
    typeof pricing.unitAmount === 'number' &&
    isCurrencyCode(pricing.currency) &&
    (billingIntervals as readonly unknown[]).includes(pricing.interval) &&
    isProviderList(pricing.checkoutProviders) &&
    isStoreProductIds(pricing.storeProductIds) &&
    (membership === null || (isRecord(membership) && (membershipSources as readonly unknown[]).includes(membership.source)))
}

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (isRecord(body) && typeof body.error === 'string' && body.error) return body.error
  } catch {
    // Fall through to the generic message when the body is not JSON.
  }
  return fallback
}

async function send(path: string, token: string, method: string, body?: unknown): Promise<unknown> {
  if (!apiBaseUrl) throw new Error('The course API URL is not configured.')
  const response = await fetch(`${apiBaseUrl}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  })
  if (response.status === 401) throw new Error('Your sign-in session expired. Sign in again and retry.')
  if (response.status === 403) throw new Error(await readError(response, 'Your account cannot perform this action.'))
  if (!response.ok) throw new Error(await readError(response, `The request failed (HTTP ${response.status}).`))
  return response.json()
}

export async function startCheckout(token: string, provider: CheckoutProvider, lessonId?: string): Promise<string> {
  const result = await send('billing/checkout', token, 'POST', lessonId ? { provider, lessonId } : { provider })
  const url = isRecord(result) ? result.url : undefined
  if (typeof url !== 'string' || new URL(url).protocol !== 'https:') {
    throw new Error('Checkout returned an invalid payment link.')
  }
  return url
}

export function createRefundApi(getToken: () => Promise<string>): RefundApi {
  return {
    listPayments: async () => {
      const result = await send('billing/refunds', await getToken(), 'GET')
      if (!isRecord(result) || !Array.isArray(result.payments) || !result.payments.every(payment =>
        isRecord(payment) && isCheckoutProvider(payment.provider) && typeof payment.checkoutId === 'string' &&
        (payment.paidAt === null || typeof payment.paidAt === 'string') &&
        ['none', 'pending', 'succeeded', 'failed'].includes(String(payment.status)) &&
        ['none', 'open', 'won', 'lost'].includes(String(payment.disputeStatus)) &&
        typeof payment.eligible === 'boolean')) {
        throw new Error('The refund service returned an invalid response.')
      }
      return result.payments as RefundPayment[]
    },
    requestRefund: async payment => {
      const result = await send('billing/refunds', await getToken(), 'POST', {
        provider: payment.provider, checkoutId: payment.checkoutId,
      })
      if (!isRecord(result) || !['pending', 'succeeded', 'failed'].includes(String(result.status))) {
        throw new Error('The refund service returned an invalid response.')
      }
      return result.status as RefundPayment['status']
    },
  }
}

// The API asks the store itself whether the purchase is real, paid, and made for this account before unlocking the course.
export async function verifyStorePurchase(token: string, proof: StorePurchaseProof): Promise<'active' | 'pending'> {
  const result = await send('billing/store-purchase', token, 'POST', proof)
  if (isRecord(result) && (result.status === 'active' || result.status === 'pending')) return result.status
  throw new Error('The purchase service returned an invalid response.')
}

function asAdminView(value: unknown): PricingAdminView {
  if (!isRecord(value) || !isRecord(value.settings) || !isProviderList(value.checkoutProviders) ||
    !Array.isArray(value.appStores) || !value.appStores.every(isAppStore)) {
    throw new Error('The pricing service returned an invalid response.')
  }
  return value as PricingAdminView
}

function asMember(value: unknown): Membership {
  if (!isRecord(value) || !isRecord(value.member) || typeof value.member.accountId !== 'string') {
    throw new Error('The membership service returned an invalid response.')
  }
  return value.member as Membership
}

export function createAdminApi(getToken: () => Promise<string>): AdminApi {
  return {
    getPricing: async () => asAdminView(await send('manage/pricing', await getToken(), 'GET')),
    savePricing: async settings => asAdminView(await send('manage/pricing', await getToken(), 'PUT', settings)),
    listMembers: async () => {
      const result = await send('manage/members', await getToken(), 'GET')
      if (!isRecord(result) || !Array.isArray(result.members)) throw new Error('The membership service returned an invalid response.')
      return result.members as Membership[]
    },
    grantMember: async (accountId, grant) =>
      asMember(await send(`manage/members/${encodeURIComponent(accountId)}`, await getToken(), 'PUT', grant)),
    revokeMember: async accountId =>
      asMember(await send(`manage/members/${encodeURIComponent(accountId)}`, await getToken(), 'DELETE')),
  }
}
