import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { CourseExperience } from './CourseExperience'
import type { Course } from '../../api/src/course/course'
import { applyCourseAccess } from '../../api/src/course/access'
import { createPreviewAccessStore, previewAccountId, previewStoreProductId } from './previewAccess'
import type { AccessControls, AccessNotice, StoreBillingControls } from './billingApi'
import { checkoutProviders, formatPrice, type AppStore, type CheckoutProvider } from '../../api/src/billing/pricing'
import { channelPolicy, storeNames, type StoreChannel } from './storeChannel'

function previewRoute() {
  return window.location.hash.replace(/^#lesson\//, '')
}

type PreviewCourseProps = {
  course: Course
  full: boolean
  plan: 'free' | 'paid' | null
  admin: boolean
  channel: StoreChannel
}

const viewLinks = [
  ['open course', '/preview.html?course=full'],
  ['free learner', '/preview.html?course=full&plan=free'],
  ['paid member', '/preview.html?course=full&plan=paid'],
  ['admin', '/preview.html?course=full&plan=free&admin=1'],
] as const

const appLinks = [
  ['Microsoft Store', '/preview.html?course=full&plan=free&store=microsoft'],
  ['Google Play', '/preview.html?course=full&plan=free&store=google-play'],
  ['App Store', '/preview.html?course=full&plan=free&store=apple'],
  ['Amazon Appstore', '/preview.html?course=full&plan=free&store=amazon'],
] as const

const channelLabels: Record<StoreChannel, string> = {
  web: 'the website',
  microsoft: 'the Microsoft Store app',
  'google-play': 'the Google Play app',
  apple: 'the iPhone and iPad app',
  amazon: 'the Amazon Appstore app',
}

const previewStoreProductIds = { 'google-play': previewStoreProductId, apple: previewStoreProductId }

export function PreviewCourse({ course, full, plan, admin, channel }: PreviewCourseProps) {
  const [lessonId, setLessonId] = useState(previewRoute)
  const [completed, setCompleted] = useState(new Set<string>())
  const [store] = useState(() => createPreviewAccessStore(plan, new Set(course.learningTracks.map(track => track.id))))
  const accessState = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const [checkoutBusy, setCheckoutBusy] = useState<CheckoutProvider | null>(null)
  const [storeBusy, setStoreBusy] = useState<StoreBillingControls['busy']>(null)
  const [notice, setNotice] = useState<AccessNotice | null>(null)
  // Apply the same gating the API applies so the preview shows exactly what each kind of learner receives.
  const gatedCourse = useMemo(() => applyCourseAccess(course, {
    accountId: previewAccountId,
    isAdmin: admin,
    settings: accessState.settings,
    membership: accessState.members.find(member => member.accountId === previewAccountId) ?? null,
    checkoutProviders,
    storeProductIds: previewStoreProductIds,
  }), [course, admin, accessState])
  useEffect(() => {
    const onHash = () => {
      if (!location.hash || location.hash.startsWith('#lesson/')) setLessonId(previewRoute())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const simulateCheckout = async (provider: CheckoutProvider) => {
    setCheckoutBusy(provider)
    await store.simulateCheckout(provider)
    setCheckoutBusy(null)
    setNotice({
      tone: 'success',
      text: provider === 'coinbase'
        ? 'Simulated crypto checkout complete. No USDC was sent; this preview account now has full access for one billing period.'
        : 'Simulated checkout complete. No payment was taken; this preview account now has full access.',
    })
  }
  const simulateStorePurchase = async (appStore: AppStore) => {
    setStoreBusy('purchase')
    setNotice(null)
    await store.simulateCheckout(appStore)
    setStoreBusy(null)
    setNotice({
      tone: 'success',
      text: `Simulated ${storeNames[appStore]} purchase complete. No payment was taken; in the real app the API confirms the purchase with the store before unlocking.`,
    })
  }
  const simulateRestore = async (appStore: AppStore) => {
    setStoreBusy('restore')
    setNotice(null)
    await new Promise(resolve => window.setTimeout(resolve, 300))
    setStoreBusy(null)
    setNotice({ tone: 'info', text: `No earlier purchase of this course was found for your ${storeNames[appStore]} account. (Simulated)` })
  }
  const { access } = gatedCourse
  const policy = channelPolicy(channel)
  const viewer = access.isAdmin ? 'an administrator'
    : access.plan === 'free' ? 'a free-plan learner'
      : access.plan === 'paid' ? 'a paid member'
        : 'a learner while the course is open to everyone'
  const appStore = policy.store
  const storeBilling: StoreBillingControls | undefined = appStore && access.plan === 'free' ? {
    store: appStore,
    status: 'ready',
    // The real apps show the localized price that the store reports for the product.
    price: formatPrice(access.pricing.unitAmount, access.pricing.currency, access.pricing.interval),
    busy: storeBusy,
    error: null,
    purchase: () => void simulateStorePurchase(appStore),
    restore: () => void simulateRestore(appStore),
  } : undefined
  const accessControls: AccessControls | undefined = full ? {
    access,
    channel,
    checkout: policy.billing === 'web' ? { start: provider => void simulateCheckout(provider), busy: checkoutBusy, error: null } : undefined,
    storeBilling,
    notice,
    dismissNotice: () => setNotice(null),
    adminApi: admin ? store.adminApi : undefined,
  } : undefined
  const linkList = (links: readonly (readonly [string, string])[]) => links.map(([label, href], index) => (
    <span key={href}>{index > 0 && ' · '}<a href={href}>{label}</a></span>
  ))
  const previewNotice = full
    ? <>
      <span>Local full-course preview as {viewer} in {channelLabels[channel]}. No sign-in; payments are simulated and nothing is saved.</span>
      <span className="preview-links">View as: {linkList(viewLinks)} · <a href="/preview.html">2 sample lessons</a></span>
      <span className="preview-links">App builds: {linkList(appLinks)}</span>
    </>
    : <><span>Local preview with 2 sample lessons. Nothing is saved or synced.</span><a href="/preview.html?course=full">See the full course</a></>
  return <CourseExperience course={full ? gatedCourse : course} lessonId={lessonId} completed={completed}
    percent={Math.round(100 * completed.size / course.lessons.length)} progressReady
    authUser={null} authError={null} cloudStatus="local" cloudError={null} storageError={false}
    previewNotice={previewNotice}
    accessControls={accessControls}
    navigate={id => { location.hash = id ? `lesson/${id}` : ''; window.scrollTo(0, 0) }}
    toggleComplete={id => setCompleted(previous => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })}
    resetProgress={() => setCompleted(new Set())} retryProgressSync={() => {}}
    signOut={() => location.assign('/')} />
}

