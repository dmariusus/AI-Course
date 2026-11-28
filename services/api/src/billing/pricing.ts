// Pure pricing and membership rules. Keep this module free of runtime imports so the web app can reuse it.

export const accessModes = ['open', 'paid'] as const
export type AccessMode = typeof accessModes[number]

export const billingIntervals = ['one-time', 'month', 'year'] as const
export type BillingInterval = typeof billingIntervals[number]
export const minimumAccessPolicy = 'six-month-v1'
export const purchaseTerms = 'Access is maintained for six months after payment, unless the payment is refunded or disputed. After that, access is not guaranteed and another payment may be needed. Request a refund within 24 hours of payment; after 24 hours, refunds are unavailable except as required by applicable law or payment-provider rules.'

export function minimumAccessUntil(from: number): string {
  const date = new Date(from)
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + 6)
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  date.setUTCDate(Math.min(day, lastDay))
  return date.toISOString()
}

// Minimum charge amounts follow Stripe's per-currency minimums, in the currency's smallest unit.
export const supportedCurrencies = {
  usd: { digits: 2, minimum: 50 },
  eur: { digits: 2, minimum: 50 },
  gbp: { digits: 2, minimum: 30 },
  cad: { digits: 2, minimum: 50 },
  aud: { digits: 2, minimum: 50 },
  nzd: { digits: 2, minimum: 50 },
  chf: { digits: 2, minimum: 50 },
  sgd: { digits: 2, minimum: 50 },
  sek: { digits: 2, minimum: 300 },
  nok: { digits: 2, minimum: 300 },
  dkk: { digits: 2, minimum: 250 },
  jpy: { digits: 0, minimum: 50 },
} as const
export type CurrencyCode = keyof typeof supportedCurrencies

export const maxUnitAmount = 99_999_999
const maxProductNameLength = 80
const maxFreeTracks = 20
const maxNoteLength = 120
const trackIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const accountIdPattern = /^[0-9a-f]{64}$/

export type PricingSettings = {
  productName: string
  unitAmount: number
  currency: CurrencyCode
  interval: BillingInterval
  accessMode: AccessMode
  freeTrackIds: string[]
}

export type StoredPricingSettings = PricingSettings & {
  updatedAt: string | null
}

// Stripe takes cards (and anything else enabled in its Dashboard); Coinbase Business takes stablecoins such as USDC.
export const checkoutProviders = ['stripe', 'coinbase'] as const
export type CheckoutProvider = typeof checkoutProviders[number]

export function isCheckoutProvider(value: unknown): value is CheckoutProvider {
  return typeof value === 'string' && (checkoutProviders as readonly string[]).includes(value)
}

// App stores whose own in-app billing the API verifies. Microsoft Store and Amazon Appstore builds have no entry:
// Microsoft lets non-game apps keep using the web checkout, and Amazon in-app purchasing needs native SDK code.
export const appStores = ['google-play', 'apple'] as const
export type AppStore = typeof appStores[number]

export function isAppStore(value: unknown): value is AppStore {
  return typeof value === 'string' && (appStores as readonly string[]).includes(value)
}

// Product IDs come from each store's console, where the store-side price is also set.
export type StoreProductIds = Partial<Record<AppStore, string>>

export type PricingAdminView = {
  settings: StoredPricingSettings
  checkoutProviders: CheckoutProvider[]
  appStores: AppStore[]
}

export const defaultPricingSettings: Readonly<PricingSettings> = Object.freeze({
  productName: 'AI for Everyone — full course',
  unitAmount: 4900,
  currency: 'usd',
  interval: 'one-time',
  accessMode: 'paid',
  freeTrackIds: ['foundations'],
})

export type MembershipStatus = 'active' | 'revoked' | 'inactive'
export const membershipSources = ['admin', 'stripe', 'coinbase', 'google-play', 'apple'] as const
export type MembershipSource = typeof membershipSources[number]

export type StorePurchase = {
  // The Google Play purchase token or Apple original transaction ID, used to re-check the purchase with the store.
  purchaseId: string
  productId: string
  checkedAt: string
}

// The result of asking a store about one purchase.
export type StoreCheck =
  | {
    status: 'active'
    purchaseId: string
    productId: string
    expiresAt: string | null
    accountToken: string | null
    needsAcknowledgement: boolean
  }
  | { status: 'pending' }
  | { status: 'inactive' }
  | { status: 'not-found' }

export type Membership = {
  accountId: string
  status: MembershipStatus
  source: MembershipSource
  note: string
  expiresAt: string | null
  grantedAt: string
  updatedAt: string
  updatedBy: string
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
  stripeCheckoutSessionId: string | null
  coinbaseCheckoutId: string | null
  storePurchase: StorePurchase | null
}

export type MemberGrant = {
  note: string
  expiresAt: string | null
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function isAccountId(value: unknown): value is string {
  return typeof value === 'string' && accountIdPattern.test(value)
}

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && Object.hasOwn(supportedCurrencies, value)
}

export function parsePricingSettings(value: unknown, knownTrackIds?: ReadonlySet<string>): ParseResult<PricingSettings> {
  if (!isRecord(value)) return { ok: false, error: 'Provide the pricing settings as an object.' }
  const { productName, unitAmount, currency, interval, accessMode, freeTrackIds } = value

  if (typeof productName !== 'string' || !productName.trim() || productName.trim().length > maxProductNameLength) {
    return { ok: false, error: `Product name must be 1-${maxProductNameLength} characters.` }
  }
  if (!isCurrencyCode(currency)) {
    return { ok: false, error: `Currency must be one of: ${Object.keys(supportedCurrencies).join(', ')}.` }
  }
  const { minimum, digits } = supportedCurrencies[currency]
  if (typeof unitAmount !== 'number' || !Number.isInteger(unitAmount) || unitAmount < minimum || unitAmount > maxUnitAmount) {
    const code = currency.toUpperCase()
    return {
      ok: false,
      error: `Price must be between ${(minimum / 10 ** digits).toFixed(digits)} and ${(maxUnitAmount / 10 ** digits).toFixed(digits)} ${code}.`,
    }
  }
  if (typeof interval !== 'string' || !(billingIntervals as readonly string[]).includes(interval)) {
    return { ok: false, error: 'Billing must be one-time, month, or year.' }
  }
  if (typeof accessMode !== 'string' || !(accessModes as readonly string[]).includes(accessMode)) {
    return { ok: false, error: 'Access mode must be open or paid.' }
  }
  if (!Array.isArray(freeTrackIds) || freeTrackIds.length > maxFreeTracks ||
    !freeTrackIds.every((id): id is string => typeof id === 'string' && trackIdPattern.test(id))) {
    return { ok: false, error: 'Free learning paths must be a list of path IDs.' }
  }
  const unknownTrack = knownTrackIds && freeTrackIds.find(id => !knownTrackIds.has(id))
  if (unknownTrack) return { ok: false, error: `Unknown learning path: ${unknownTrack}.` }

  return {
    ok: true,
    value: {
      productName: productName.trim(),
      unitAmount,
      currency,
      interval: interval as BillingInterval,
      // Older stored records may say "open"; migrate them in memory to the required paywall.
      accessMode: 'paid',
      freeTrackIds: [...new Set(freeTrackIds)],
    },
  }
}

export function parseMemberGrant(value: unknown, now = Date.now()): ParseResult<MemberGrant> {
  const record = value === undefined || value === null ? {} : value
  if (!isRecord(record)) return { ok: false, error: 'Provide the access grant as an object.' }
  const note = record.note ?? ''
  if (typeof note !== 'string' || note.trim().length > maxNoteLength) {
    return { ok: false, error: `Note must be at most ${maxNoteLength} characters.` }
  }
  const expires = record.expiresAt ?? null
  if (expires === null || expires === '') return { ok: true, value: { note: note.trim(), expiresAt: null } }
  if (typeof expires !== 'string') return { ok: false, error: 'Expiry must be a date or empty.' }
  // A date-only value grants access through the end of that UTC day.
  const timestamp = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(expires) ? `${expires}T23:59:59.999Z` : expires)
  if (Number.isNaN(timestamp)) return { ok: false, error: 'Expiry must be a valid date.' }
  if (timestamp <= now) return { ok: false, error: 'Expiry must be in the future.' }
  if (timestamp > now + 10 * 366 * 24 * 60 * 60 * 1000) return { ok: false, error: 'Expiry must be within 10 years.' }
  return { ok: true, value: { note: note.trim(), expiresAt: new Date(timestamp).toISOString() } }
}

// StoreKit ties a purchase to an account through a UUID "app account token"; derive a stable version-4-shaped one from the account ID.
export function appAccountTokenFor(accountId: string): string {
  const hex = accountId.slice(0, 32).toLowerCase().split('')
  hex[12] = '4'
  hex[16] = ((Number.parseInt(hex[16], 16) & 0x3) | 0x8).toString(16)
  const value = hex.join('')
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`
}

// A store purchase replaces an active membership from another source only when it lasts at least as long.
export function outlasts(next: string | null, current: string | null): boolean {
  if (next === null) return true
  return current !== null && Date.parse(next) >= Date.parse(current)
}

export function isMembershipActive(membership: Membership | null | undefined, now = Date.now()): boolean {
  if (!membership || membership.status !== 'active') return false
  return !membership.expiresAt || Date.parse(membership.expiresAt) > now
}

// One-off payments for a recurring price buy a single period; the day is clamped so Jan 31 + 1 month is Feb 28/29.
export function addBillingPeriod(from: number, interval: BillingInterval): string | null {
  if (interval === 'one-time') return null
  const start = new Date(from)
  const months = interval === 'month' ? 1 : 12
  const target = new Date(start)
  target.setUTCDate(1)
  target.setUTCMonth(start.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(start.getUTCDate(), lastDay))
  return target.toISOString()
}

export function toMajorUnits(unitAmount: number, currency: CurrencyCode): number {
  return unitAmount / 10 ** supportedCurrencies[currency].digits
}

export function toUnitAmount(majorAmount: number, currency: CurrencyCode): number {
  return Math.round(majorAmount * 10 ** supportedCurrencies[currency].digits)
}

export function formatPrice(unitAmount: number, currency: CurrencyCode, interval: BillingInterval, locale?: string): string {
  const amount = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: supportedCurrencies[currency].digits,
    maximumFractionDigits: supportedCurrencies[currency].digits,
  }).format(toMajorUnits(unitAmount, currency))
  if (interval === 'month') return `${amount} per month`
  if (interval === 'year') return `${amount} per year`
  return `${amount} one-time`
}
