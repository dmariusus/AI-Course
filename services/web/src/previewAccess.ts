// In-memory stand-in for the access API so the local preview can demonstrate free, paid, and admin experiences.
import {
  addBillingPeriod,
  appStores,
  checkoutProviders,
  defaultPricingSettings,
  isAccountId,
  isAppStore,
  parseMemberGrant,
  parsePricingSettings,
  type MemberGrant,
  type Membership,
  type MembershipSource,
  type PricingAdminView,
  type StoredPricingSettings,
  type StorePurchase,
} from '../../api/src/billing/pricing'
import type { AdminApi } from './billingApi'

export const previewAccountId = '5f2b8c1e9a7d4f3b6e0c2a8d7f1b9e4c3a6d0f8b2e7c1a9d5f3b0e6c4a2d8f17'

export type PreviewAccessState = {
  settings: StoredPricingSettings
  members: Membership[]
}

const dayMs = 24 * 60 * 60 * 1000
const latency = () => new Promise(resolve => window.setTimeout(resolve, 200))

export const previewStoreProductId = 'full_course'

const previewStorePurchase = (source: MembershipSource, purchaseId: string): StorePurchase | null =>
  isAppStore(source) ? { purchaseId, productId: previewStoreProductId, checkedAt: new Date().toISOString() } : null

function sampleMember(accountId: string, note: string, source: MembershipSource, status: Membership['status'], expiresInDays: number | null): Membership {
  const now = Date.now()
  return {
    accountId,
    status,
    source,
    note,
    expiresAt: expiresInDays === null ? null : new Date(now + expiresInDays * dayMs).toISOString(),
    grantedAt: new Date(now - 40 * dayMs).toISOString(),
    updatedAt: new Date(now - 3 * dayMs).toISOString(),
    updatedBy: source === 'admin' ? previewAccountId : source,
    stripeCustomerId: source === 'stripe' ? 'cus_preview' : null,
    stripeSubscriptionId: null,
    stripeCheckoutSessionId: source === 'stripe' ? 'cs_preview' : null,
    coinbaseCheckoutId: source === 'coinbase' ? '68f7a946db0529ea9b6d3a12' : null,
    storePurchase: previewStorePurchase(source, source === 'apple' ? '2000000874512345' : 'preview-play-purchase-token'),
  }
}

export function createPreviewAccessStore(plan: 'free' | 'paid' | null, knownTrackIds: ReadonlySet<string>) {
  const members: Membership[] = [
    sampleMember('a3c9e1f05b7d2c4e8f6a0b1d3c5e7f9a2b4c6d8e0f1a3b5c7d9e1f2a4b6c8d0e', 'Invoice 1042 · Acme team pilot', 'admin', 'active', 30),
    sampleMember('c7e1a9f3b5d2e8c4a6f0b2d4e6a8c0f1b3d5e7a9c2e4f6a8b0d1c3e5f7a9b2d4', 'Annual learner', 'stripe', 'active', null),
    sampleMember('b4d6f8a0c2e4f6a8b0d2e4f6a8c0e2f4a6b8d0f2a4c6e8b0d2f4a6c8e0a2b4d6', '', 'coinbase', 'active', 365),
    sampleMember('d1f3a5c7e9b0d2f4a6c8e0b1d3f5a7c9e2b4d6f8a0c1e3f5a7b9d0c2e4f6a8b1', '', 'apple', 'active', null),
    sampleMember('f6a8c0e2b4d6f8a1c3e5b7d9f0a2c4e6b8d1f3a5c7e9b2d4f6a8c0e1b3d5f7a9', '', 'google-play', 'active', null),
    sampleMember('e2f4a6b8c0d1e3f5a7b9c1d3e5f7a9b0c2d4e6f8a1b3c5d7e9f0a2b4c6d8e1f3', 'Scholarship (ended)', 'admin', 'revoked', null),
  ]
  if (plan === 'paid') members.unshift(sampleMember(previewAccountId, 'Preview member', 'admin', 'active', null))
  let state: PreviewAccessState = {
    settings: { ...defaultPricingSettings, freeTrackIds: [...defaultPricingSettings.freeTrackIds], accessMode: 'paid', updatedAt: null },
    members,
  }
  const listeners = new Set<() => void>()
  const update = (next: PreviewAccessState) => {
    state = next
    listeners.forEach(listener => listener())
  }
  const view = (): PricingAdminView => ({ settings: state.settings, checkoutProviders: [...checkoutProviders], appStores: [...appStores] })
  const upsert = (accountId: string, grant: MemberGrant, source: MembershipSource): Membership => {
    const now = new Date().toISOString()
    const existing = state.members.find(member => member.accountId === accountId)
    const member: Membership = {
      accountId,
      status: 'active',
      source,
      note: grant.note,
      expiresAt: grant.expiresAt,
      grantedAt: existing?.grantedAt ?? now,
      updatedAt: now,
      updatedBy: source === 'admin' ? previewAccountId : source,
      stripeCustomerId: source === 'stripe' ? 'cus_preview' : existing?.stripeCustomerId ?? null,
      stripeSubscriptionId: null,
      stripeCheckoutSessionId: source === 'stripe' ? 'cs_preview' : null,
      coinbaseCheckoutId: source === 'coinbase' ? 'preview-crypto-checkout' : null,
      storePurchase: previewStorePurchase(source, source === 'apple' ? '2000000874599999' : 'preview-play-purchase-token'),
    }
    update({ ...state, members: [member, ...state.members.filter(item => item.accountId !== accountId)] })
    return member
  }

  const adminApi: AdminApi = {
    getPricing: async () => {
      await latency()
      return view()
    },
    savePricing: async input => {
      await latency()
      const parsed = parsePricingSettings(input, knownTrackIds)
      if (!parsed.ok) throw new Error(parsed.error)
      update({ ...state, settings: { ...parsed.value, updatedAt: new Date().toISOString() } })
      return view()
    },
    listMembers: async () => {
      await latency()
      return state.members
    },
    grantMember: async (accountId, input) => {
      await latency()
      if (!isAccountId(accountId)) throw new Error('Provide a valid 64-character account ID.')
      const parsed = parseMemberGrant(input)
      if (!parsed.ok) throw new Error(parsed.error)
      return upsert(accountId, parsed.value, 'admin')
    },
    revokeMember: async accountId => {
      await latency()
      const existing = state.members.find(member => member.accountId === accountId)
      if (!existing) throw new Error('No membership exists for that account ID.')
      const member: Membership = { ...existing, status: 'revoked', updatedAt: new Date().toISOString(), updatedBy: previewAccountId }
      update({ ...state, members: state.members.map(item => item.accountId === accountId ? member : item) })
      return member
    },
  }

  return {
    adminApi,
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    simulateCheckout: async (source: Exclude<MembershipSource, 'admin'>) => {
      await latency()
      // Crypto is a single payment that buys one period; store subscriptions show the end of the current period, as on the API.
      const expiresAt = source === 'stripe' ? null : addBillingPeriod(Date.now(), state.settings.interval)
      upsert(previewAccountId, { note: isAppStore(source) ? 'Simulated in-app purchase' : 'Simulated checkout', expiresAt }, source)
    },
  }
}
