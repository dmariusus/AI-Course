import { useMemo, useState, type ReactNode } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  FluentProvider,
  ProgressBar,
  webLightTheme,
} from '@fluentui/react-components'
import {
  ArrowRightFilled,
  CheckmarkCircleFilled,
  ChevronLeftFilled,
  ChevronRightFilled,
  HomeFilled,
  LockClosedFilled,
  PersonSettingsRegular,
} from '@fluentui/react-icons'
import type { Course } from '../../api/src/course/course'
import type { Lesson } from '../../api/src/course/lessons'
import type { DeviceFit, TrackId } from '../../api/src/course/courseMeta'
import type { CourseAccess } from '../../api/src/course/access'
import { formatPrice, type AppStore, type CheckoutProvider } from '../../api/src/billing/pricing'
import type { AuthUser } from './auth/useAuth'
import type { AccessControls, CheckoutControls, StoreBillingControls } from './billingApi'
import { channelPolicy, storeNames, type StoreChannel } from './storeChannel'
import { AccountIdField } from './AccountIdField'
import { AdminConsole } from './AdminConsole'
import { PricingCalculator } from './PricingCalculator'
import './App.css'

const SAVED_KEY = 'ai-for-everyone.saved.v1'
const NOTES_KEY = 'ai-for-everyone.notes.v1'

type CloudStatus = 'local' | 'loading' | 'saving' | 'saved' | 'error'
type LibraryFilter = 'all' | 'saved' | TrackId | DeviceFit
type CompletionFilter = 'all' | 'incomplete' | 'completed'
type StoredState<T> = { value: T; error: string | null }

type CourseExperienceProps = {
  course: Course
  lessonId: string
  completed: ReadonlySet<string>
  progressReady: boolean
  percent: number
  authUser: AuthUser | null
  authError: string | null
  cloudStatus: CloudStatus
  cloudError: string | null
  storageError: boolean
  navigate: (id?: string) => void
  toggleComplete: (id: string) => void
  resetProgress: () => void
  retryProgressSync: () => void
  signOut: () => void
  previewNotice?: ReactNode
  accessControls?: AccessControls
  lessonContentStatus?: 'idle' | 'loading' | 'ready' | 'error'
  lessonContentError?: string | null
  lessonWatermark?: string | null
  retryLessonContent?: () => void
}

type UpgradePanelProps = {
  access: CourseAccess
  channel?: StoreChannel
  checkout?: CheckoutControls
  storeBilling?: StoreBillingControls
  variant: 'banner' | 'lesson'
  lessonId?: string
  unlockedCount: number
  totalCount: number
  freeTrackTitles: string[]
}

function checkoutLabel(provider: CheckoutProvider, providerCount: number): string {
  if (provider === 'coinbase') return 'Pay with crypto (USDC)'
  return providerCount > 1 ? 'Pay with card' : 'Unlock the full course'
}

function WebCheckout({ access, checkout, lessonId }: Pick<UpgradePanelProps, 'access' | 'checkout' | 'lessonId'>) {
  const { pricing } = access
  const providers = checkout ? pricing.checkoutProviders : []
  return (
    <>
      <span className="upgrade-price-label">{pricing.interval === 'one-time' ? 'Lifetime access' : 'Subscription'}</span>
      <strong className="upgrade-price">{formatPrice(pricing.unitAmount, pricing.currency, pricing.interval)}</strong>
      {checkout && providers.length > 0 ? providers.map((provider, index) => (
        <Button key={provider} appearance={index === 0 ? 'primary' : 'secondary'} size="large"
          disabled={checkout.busy !== null} onClick={() => checkout.start(provider, lessonId)}>
          {checkout.busy === provider ? 'Opening secure checkout…' : checkoutLabel(provider, providers.length)}
        </Button>
      )) : (
        <p className="upgrade-manual">Online payment isn’t available yet. Send your account ID to the course administrator to get full access.</p>
      )}
      {checkout?.error && <p className="upgrade-error" role="alert">{checkout.error}</p>}
      <AccountIdField accountId={access.accountId} />
      {providers.length > 0 && (
        <small>
          {providers.includes('stripe') && 'Card payments are handled securely by Stripe. '}
          {providers.includes('coinbase') && <>
            Crypto payments are processed by Coinbase in USDC; lessons unlock once the payment confirms.
            {pricing.interval !== 'one-time' && ` A crypto payment covers one ${pricing.interval} and does not renew automatically.`}{' '}
          </>}
          Paying by invoice instead? Share your account ID with the administrator.
        </small>
      )}
    </>
  )
}

// Google Play and App Store builds may only sell through the store, so this never mentions other ways to pay.
function StorePurchase({ access, store, storeBilling }: { access: CourseAccess; store: AppStore; storeBilling?: StoreBillingControls }) {
  const status = storeBilling?.status ?? 'unavailable'
  const busy = storeBilling?.busy ?? null
  const storeName = storeNames[store]
  const buyLabel = busy === 'purchase' ? `Waiting for ${storeName}…`
    : status === 'connecting' ? `Connecting to ${storeName}…`
      : store === 'google-play' ? 'Buy on Google Play' : 'Unlock with In-App Purchase'
  return (
    <>
      <span className="upgrade-price-label">In-app purchase</span>
      {storeBilling?.price && <strong className="upgrade-price">{storeBilling.price}</strong>}
      {status === 'unavailable' ? (
        <p className="upgrade-manual">In-app purchase isn’t available right now. Check your connection and that the app is up to date, then try again.</p>
      ) : (
        <>
          <Button appearance="primary" size="large" disabled={status !== 'ready' || busy !== null} onClick={storeBilling?.purchase}>
            {buyLabel}
          </Button>
          <Button appearance="secondary" disabled={status !== 'ready' || busy !== null} onClick={storeBilling?.restore}>
            {busy === 'restore' ? 'Restoring…' : 'Restore purchases'}
          </Button>
        </>
      )}
      {storeBilling?.error && <p className="upgrade-error" role="alert">{storeBilling.error}</p>}
      <small>
        {store === 'google-play'
          ? 'Payment is handled by Google Play and charged to your Google account. '
          : 'Payment is charged to your Apple Account when you confirm the purchase. '}
        {access.pricing.interval !== 'one-time' && (store === 'apple'
          ? 'Subscriptions renew automatically unless cancelled at least 24 hours before the current period ends; manage them in your Apple Account settings. '
          : 'Subscriptions renew automatically until cancelled; manage them in the Google Play app. ')}
        Restore purchases unlocks a course you already bought in this store.
      </small>
    </>
  )
}

function UpgradePanel({ access, channel = 'web', checkout, storeBilling, variant, lessonId, unlockedCount, totalCount, freeTrackTitles }: UpgradePanelProps) {
  const { pricing } = access
  const policy = channelPolicy(channel)
  const headingId = `upgrade-heading-${variant}`
  return (
    <section className={`upgrade-panel upgrade-${variant}`} id={variant === 'lesson' ? 'unlock-lesson' : 'upgrade'} aria-labelledby={headingId}>
      <div className="upgrade-copy">
        <span className="section-kicker"><LockClosedFilled /> {variant === 'lesson' ? 'Full-course lesson' : 'You are on the free plan'}</span>
        <h2 id={headingId}>
          {variant === 'lesson' ? 'Unlock this lesson and the rest of the course' : `${unlockedCount} of ${totalCount} lessons are open to you`}
        </h2>
        <p>
          {variant === 'banner' && freeTrackTitles.length > 0 && <>Free paths: {freeTrackTitles.join(', ')}. </>}
          {pricing.productName} opens every lesson with its worked example, guided study, and hands-on lab.
        </p>
        <ul className="upgrade-benefits">
          <li>All {totalCount} lessons across every learning path</li>
          <li>Hands-on labs, pricing calculators, and checkpoints</li>
          <li>Your progress, saved lessons, and notes carry over</li>
        </ul>
      </div>
      <div className="upgrade-action">
        {policy.billing === 'web' && <WebCheckout access={access} checkout={checkout} lessonId={lessonId} />}
        {policy.billing === 'store' && policy.store && <StorePurchase access={access} store={policy.store} storeBilling={storeBilling} />}
        {policy.billing === 'none' && (
          <>
            <span className="upgrade-price-label">Full course</span>
            <p className="upgrade-manual">Purchases aren’t available in this app. If you already have full access, sign in with that account to open every lesson.</p>
          </>
        )}
      </div>
    </section>
  )
}

function loadSavedLessons(key: string | null, validIds: ReadonlySet<string>): StoredState<Set<string>> {
  try {
    const raw = key && localStorage.getItem(key)
    if (!raw) return { value: new Set(), error: null }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === 'string')) {
      throw new Error('Saved lesson data is invalid.')
    }
    return { value: new Set(parsed.filter((id) => validIds.has(id))), error: null }
  } catch {
    return {
      value: new Set(),
      error: 'Saved lessons could not be read. Your course progress is unaffected.',
    }
  }
}

function loadLessonNotes(key: string | null, validIds: ReadonlySet<string>): StoredState<Record<string, string>> {
  try {
    const raw = key && localStorage.getItem(key)
    if (!raw) return { value: {}, error: null }
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Saved notes data is invalid.')
    }
    const value: Record<string, string> = {}
    for (const [lessonId, note] of Object.entries(parsed)) {
      if (validIds.has(lessonId) && typeof note === 'string') value[lessonId] = note
    }
    return { value, error: null }
  } catch {
    return {
      value: {},
      error: 'Private notes could not be read. Your course progress is unaffected.',
    }
  }
}

function Illustration({ type, title }: { type: Lesson['diagram']; title: string }) {
  const labels: Record<Lesson['diagram'], [string, string, string]> = {
    pattern: ['INPUT', 'PATTERN', 'OUTPUT'],
    timeline: ['PAST', 'NOW', 'NEXT'],
    examples: ['EXAMPLES', 'MODEL', 'GUESS'],
    creative: ['TEXT', 'IMAGES', 'AUDIO'],
    everyday: ['MAP', 'SHOP', 'WORK'],
    prompt: ['TASK', 'DETAIL', 'DRAFT'],
    context: ['CONTEXT', 'LIMITS', 'SAMPLE'],
    loop: ['ASK', 'CHECK', 'REVISE'],
    agent: ['GOAL', 'STEPS', 'RESULT'],
    kinds: ['CHAT', 'TASK', 'COPILOT'],
    tools: ['DATA', 'TOOLS', 'WORKFLOW'],
    strength: ['IDEAS', 'DRAFTS', 'SUMMARIES'],
    limits: ['CLAIM', 'CHECK', 'SOURCE'],
    safety: ['PRIVATE', 'FAIR', 'SAFE'],
    routine: ['PLAN', 'ASK', 'VERIFY'],
    workflow: ['FIXED STEPS', 'AI STEP', 'CHECKPOINT'],
    harness: ['MODEL', 'RUNTIME', 'TOOLS'],
    vendors: ['MICROSOFT', 'GOOGLE', 'ANTHROPIC'],
    'image-gen': ['BRIEF', 'IMAGE', 'REFINE'],
    slides: ['AUDIENCE', 'STORY', 'SLIDES'],
    'video-create': ['SCRIPT', 'SHOTS', 'EDIT'],
    voice: ['LISTEN', 'REASON', 'SPEAK'],
    vision: ['IMAGE', 'CLUES', 'ANSWER'],
    'video-watch': ['FRAMES', 'TIME', 'EVENT'],
    multimodal: ['VOICE', 'VISION', 'TOOLS'],
    'choose-agent': ['TASK', 'FIT', 'REVIEW'],
    pipeline: ['INPUT', 'CREATE', 'REVIEW'],
    'local-cloud': ['LOCAL', 'HYBRID', 'CLOUD'],
    workstation: ['IDEA', 'WORKSPACE', 'TOOL'],
    foundry: ['PROJECT', 'MODEL', 'PLAYGROUND'],
    vscode: ['PROMPT', 'AGENT', 'REVIEW'],
    bridge: ['FOUNDRY', 'APP', 'TEST'],
    studios: ['NO-CODE', 'PLAYGROUND', 'CODE'],
    release: ['PROTOTYPE', 'TEST', 'SHARE'],
    projects: ['IDEA', 'PROTOTYPE', 'SHARE'],
    'value-map': ['SAVE', 'GROW', 'NEW OFFER'],
    pricing: ['SEAT', 'USAGE', 'OUTCOME'],
    agentforce: ['ACTIONS', 'CREDITS', 'VALUE'],
    'unit-economics': ['COST', 'PRICE', 'MARGIN'],
    marketplace: ['BUILD', 'LIST', 'SELL'],
    'monetize-plan': ['PILOT', 'PROVE', 'SCALE'],
  }
  const [a, b, c] = labels[type]
  return (
    <svg className="lesson-illustration" viewBox="0 0 720 280" role="img" aria-label={`Illustration for ${title}`}>
      <rect x="1" y="1" width="718" height="278" rx="24" fill="#f8f8ff" stroke="#d8ddef" />
      <circle cx="150" cy="140" r="70" fill="#e8dff9" />
      <circle cx="360" cy="140" r="70" fill="#cfe9df" />
      <circle cx="570" cy="140" r="70" fill="#ffdbc4" />
      <path d="M220 140h70M430 140h70" stroke="#26364a" strokeWidth="5" strokeLinecap="round" strokeDasharray="8 12" />
      <text x="150" y="137" textAnchor="middle" className="diagram-small">{a}</text>
      <text x="360" y="137" textAnchor="middle" className="diagram-small">{b}</text>
      <text x="570" y="137" textAnchor="middle" className="diagram-small">{c}</text>
      <text x="150" y="162" textAnchor="middle" className="diagram-dot">•</text>
      <text x="360" y="162" textAnchor="middle" className="diagram-dot">•</text>
      <text x="570" y="162" textAnchor="middle" className="diagram-dot">•</text>
    </svg>
  )
}

function scrollToSection(id: string) {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

export function CourseExperience({
  course,
  lessonId,
  completed,
  progressReady,
  percent,
  authUser,
  authError,
  cloudStatus,
  cloudError,
  storageError,
  navigate,
  toggleComplete,
  resetProgress,
  retryProgressSync,
  signOut,
  previewNotice,
  accessControls,
  lessonContentStatus,
  lessonContentError,
  lessonWatermark,
  retryLessonContent,
}: CourseExperienceProps) {
  const { lessons, lessonGuides, learningTracks, deviceReadyLessonTips } = course
  const access = accessControls?.access
  const adminApi = accessControls?.adminApi
  const lockedLessonIds = useMemo(() => new Set(access?.lockedLessonIds ?? []), [access])
  const isFreePlan = access?.plan === 'free' && !access.isAdmin
  const freeTrackTitles = learningTracks.filter(track => access?.freeTrackIds.includes(track.id)).map(track => track.title)
  const unlockedCount = lessons.length - lockedLessonIds.size
  const planBadge = !access ? null
    : access.isAdmin ? { label: 'Admin', tone: 'admin' }
      : access.plan === 'paid' ? { label: 'Full access', tone: 'paid' }
        : access.plan === 'free' ? { label: 'Free plan', tone: 'free' }
          : null
  const [adminOpen, setAdminOpen] = useState(false)
  const getLessonTrack = useMemo(() => {
    const tracks = new Map(learningTracks.flatMap(track => track.lessonIds.map(id => [id, track] as const)))
    return (id: string) => {
      const track = tracks.get(id)
      if (!track) throw new Error(`No learning track is configured for lesson "${id}".`)
      return track
    }
  }, [learningTracks])
  const savedKey = authUser && `${SAVED_KEY}.user.${encodeURIComponent(authUser.id)}`
  const notesKey = authUser && `${NOTES_KEY}.user.${encodeURIComponent(authUser.id)}`
  const validLessonIds = useMemo(() => new Set(lessons.map((lesson) => lesson.id)), [lessons])
  const [savedState, setSavedState] = useState<StoredState<Set<string>>>(() => loadSavedLessons(savedKey, validLessonIds))
  const [notesState, setNotesState] = useState<StoredState<Record<string, string>>>(() => loadLessonNotes(notesKey, validLessonIds))
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('all')
  const [completionFilter, setCompletionFilter] = useState<CompletionFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [resetOpen, setResetOpen] = useState(false)

  const activeIndex = lessons.findIndex((lesson) => lesson.id === lessonId)
  const activeLesson = activeIndex >= 0 ? lessons[activeIndex] : null
  const activeLocked = activeLesson ? lockedLessonIds.has(activeLesson.id) : false
  const showAdmin = adminOpen && !activeLesson && Boolean(adminApi && access)
  const activeGuide = activeLesson ? lessonGuides[activeLesson.id] : undefined
  const activeTrack = activeLesson ? getLessonTrack(activeLesson.id) : null
  const activeDeviceTip = activeLesson ? deviceReadyLessonTips[activeLesson.id] : undefined
  const countDeviceLessons = (device: DeviceFit, focused?: boolean) =>
    Object.values(deviceReadyLessonTips).filter(tip =>
      tip.device === device && (focused === undefined || Boolean(tip.focus))).length
  const describeDeviceLessons = (device: DeviceFit, label: string) => {
    const focused = countDeviceLessons(device, true)
    const adapted = countDeviceLessons(device) - focused
    const focusedText = `${focused} ${label}-focused ${focused === 1 ? 'lesson' : 'lessons'}`
    return adapted ? `${focusedText} and ${adapted} additional ${label}-ready ${adapted === 1 ? 'lesson' : 'lessons'}` : focusedText
  }
  const nextLesson = activeIndex >= 0 && activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : null
  const recommendedLesson = lessons.find((lesson) => !completed.has(lesson.id) && !lockedLessonIds.has(lesson.id)) ??
    lessons.find((lesson) => !completed.has(lesson.id)) ?? lessons[0]
  const recommendedTrack = recommendedLesson ? getLessonTrack(recommendedLesson.id) : learningTracks[0]
  const handsOnCount = access?.handsOnLabCount ?? lessons.filter((lesson) => lessonGuides[lesson.id]?.handsOnLab).length

  const filteredLessons = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    return lessons.filter((lesson) => {
      if (libraryFilter === 'saved' && !savedState.value.has(lesson.id)) return false
      if (libraryFilter === 'ipad' || libraryFilter === 'iphone') {
        if (deviceReadyLessonTips[lesson.id]?.device !== libraryFilter) return false
      } else if (libraryFilter !== 'all' && libraryFilter !== 'saved' && getLessonTrack(lesson.id).id !== libraryFilter) {
        return false
      }
      if (completionFilter === 'completed' && !completed.has(lesson.id)) return false
      if (completionFilter === 'incomplete' && completed.has(lesson.id)) return false
      if (!normalizedQuery) return true
      const track = getLessonTrack(lesson.id)
      const guide = lessonGuides[lesson.id]
      const searchableText = [
        lesson.title,
        lesson.sections.map((section) => section.heading).join(' '),
        track.title,
        track.description,
        guide?.objectives.join(' ') ?? '',
      ].join(' ').toLowerCase()
      return searchableText.includes(normalizedQuery)
    })
  }, [completionFilter, completed, lessons, lessonGuides, getLessonTrack, deviceReadyLessonTips, libraryFilter, savedState.value, searchQuery])

  const goToHomeSection = (id: string) => {
    setAdminOpen(false)
    if (activeLesson) {
      navigate()
      window.setTimeout(() => scrollToSection(id), 0)
    } else {
      scrollToSection(id)
    }
  }

  const toggleAdmin = () => {
    if (activeLesson) {
      setAdminOpen(true)
      navigate()
    } else {
      setAdminOpen(open => !open)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const chooseTrack = (trackId: TrackId) => {
    setLibraryFilter(trackId)
    setCompletionFilter('all')
    goToHomeSection('lesson-library')
  }

  const chooseDevice = (device: DeviceFit) => {
    setLibraryFilter(device)
    setCompletionFilter('all')
    goToHomeSection('lesson-library')
  }

  const toggleSavedLesson = (lessonIdToSave: string) => {
    const next = new Set(savedState.value)
    if (next.has(lessonIdToSave)) next.delete(lessonIdToSave)
    else next.add(lessonIdToSave)
    try {
      if (savedKey) localStorage.setItem(savedKey, JSON.stringify([...next]))
      setSavedState({ value: next, error: null })
    } catch {
      setSavedState({
        value: next,
        error: 'This lesson was saved for this session, but browser storage is unavailable.',
      })
    }
  }

  const updateLessonNote = (lessonIdToUpdate: string, note: string) => {
    const value = { ...notesState.value, [lessonIdToUpdate]: note }
    if (!note) delete value[lessonIdToUpdate]
    try {
      if (notesKey) localStorage.setItem(notesKey, JSON.stringify(value))
      setNotesState({ value, error: null })
    } catch {
      setNotesState({
        value,
        error: 'Your note is available in this session, but browser storage is unavailable.',
      })
    }
  }

  const resetFilters = () => {
    setLibraryFilter('all')
    setCompletionFilter('all')
    setSearchQuery('')
  }

  const cloudLabel = cloudStatus === 'loading'
      ? 'Syncing your progress…'
      : cloudStatus === 'saving'
        ? 'Saving your progress…'
        : cloudStatus === 'saved'
          ? 'Progress saved'
          : cloudStatus === 'error'
            ? 'Sync needs attention'
            : authUser ? 'Account progress' : 'Preview progress'

  return (
    <FluentProvider theme={webLightTheme}>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="site-header">
        <div className="header-inner">
          <button className="brand" onClick={() => { setAdminOpen(false); navigate() }} aria-label="Go to AI for Everyone home">
            <span className="brand-mark"><img className="brand-mascot" src="/pachailang-avatar.svg" alt="" /></span>
            <span className="brand-copy">
              <strong>AI for Everyone</strong>
              <small>A practical learning field guide</small>
            </span>
          </button>
          <nav className="primary-nav" aria-label="Main navigation">
            <button onClick={() => goToHomeSection('course-home')}>Overview</button>
            <button onClick={() => goToHomeSection('learning-paths')}>Learning paths</button>
            <button onClick={() => goToHomeSection('lesson-library')}>Lesson library</button>
          </nav>
          <div className="header-actions">
            <button className="progress-pill" onClick={() => goToHomeSection('lesson-library')} aria-label={`${completed.size} of ${lessons.length} lessons complete`}>
              <span className="progress-ring" style={{ '--progress': `${percent * 3.6}deg` } as React.CSSProperties}>
                <span>{percent}%</span>
              </span>
              <span className="progress-pill-copy"><strong>{completed.size}/{lessons.length}</strong><small>complete</small></span>
            </button>
            <div className="account-controls">
              {planBadge && <span className={`plan-pill plan-${planBadge.tone}`}>{planBadge.label}</span>}
              {adminApi && (
                <Button
                  className="manage-access-button"
                  appearance={showAdmin ? 'primary' : 'secondary'}
                  size="small"
                  icon={<PersonSettingsRegular />}
                  aria-label="Manage pricing and paid access"
                  aria-pressed={showAdmin}
                  onClick={toggleAdmin}
                >
                  <span className="manage-access-label">Manage access</span>
                </Button>
              )}
              <span className="account-name">{authUser?.displayName ?? 'Local preview'}</span>
              <Button appearance="subtle" size="small" onClick={signOut}>{authUser ? 'Sign out' : 'Exit preview'}</Button>
            </div>
          </div>
        </div>
      </header>

      <main id="main">
        {!authUser && <div className="system-alert preview-alert">{previewNotice ?? 'Local preview. Nothing is saved or synced.'}</div>}
        {accessControls?.notice && (
          <div className={`system-alert access-notice tone-${accessControls.notice.tone}`} role="status">
            <span>{accessControls.notice.text}</span>
            <div className="access-notice-actions">
              {accessControls.notice.action && (
                <Button appearance="secondary" size="small" onClick={accessControls.notice.action.run}>{accessControls.notice.action.label}</Button>
              )}
              {accessControls.dismissNotice && <Button appearance="subtle" size="small" onClick={accessControls.dismissNotice}>Dismiss</Button>}
            </div>
          </div>
        )}
        {(cloudError || authError) && (
          <div className="system-alert" role="alert">
            <span>{cloudError || authError}</span>
            {cloudError && <Button appearance="secondary" size="small" onClick={retryProgressSync}>Retry sync</Button>}
          </div>
        )}

        {showAdmin && adminApi && access ? (
          <div className="home-page admin-page">
            <AdminConsole
              api={adminApi}
              access={access}
              course={course}
              onClose={() => setAdminOpen(false)}
              onAccessChanged={accessControls?.onAccessChanged}
            />
          </div>
        ) : !activeLesson ? (
          <div className="home-page">
            <section className="dashboard-hero" id="course-home">
              <div className="hero-copy">
                <span className="eyebrow light">A smarter place to learn AI</span>
                <h1>Turn AI from confusing to <em>useful.</em></h1>
                <p className="hero-lead">
                  Choose a goal, follow a practical path, and keep what matters. Every lesson combines clear explanations,
                  realistic examples, guided work, and a responsible human review.
                </p>
                <div className="hero-actions">
                  <Button appearance="primary" size="large" onClick={() => recommendedLesson && navigate(recommendedLesson.id)}>
                    {completed.size > 0 && completed.size < lessons.length ? 'Continue learning' : 'Start learning'}
                    <ArrowRightFilled />
                  </Button>
                  <button className="text-button light" onClick={() => goToHomeSection('learning-paths')}>Explore all paths</button>
                </div>
                <dl className="hero-stats" aria-label="Course summary">
                  <div><dt>{lessons.length}</dt><dd>guided lessons</dd></div>
                  {isFreePlan ? (
                    <>
                      <div><dt>{unlockedCount}</dt><dd>free on your plan</dd></div>
                      <div><dt>{lockedLessonIds.size}</dt><dd>with full access</dd></div>
                    </>
                  ) : (
                    <>
                      <div><dt>{handsOnCount}</dt><dd>hands-on labs</dd></div>
                      <div><dt>0</dt><dd>grades or uploads</dd></div>
                    </>
                  )}
                </dl>
              </div>

              <div className="smart-continue-card">
                <div className="guide-badge">
                  <img src="/pachailang-guide.svg" alt="" />
                </div>
                <span className="eyebrow">Your next best step</span>
                <h2>{recommendedLesson?.title}</h2>
                <p>
                  {completed.size === 0
                    ? 'A low-pressure starting point that gives you the vocabulary to make sense of everything that follows.'
                    : `${completed.size} lessons complete. Continue in the ${recommendedTrack.title.toLowerCase()} path.`}
                </p>
                <div className="smart-card-meta">
                  <span>{recommendedTrack.eyebrow}</span>
                  <span>60 min</span>
                </div>
                <ProgressBar value={completed.size} max={lessons.length} aria-label={`${percent}% course progress`} />
                <button className="smart-card-action" onClick={() => recommendedLesson && navigate(recommendedLesson.id)}>
                  Open lesson <ArrowRightFilled />
                </button>
              </div>
            </section>

            {isFreePlan && access && (
              <div className="content-width upgrade-banner-wrap">
                <UpgradePanel
                  access={access}
                  channel={accessControls?.channel}
                  checkout={accessControls?.checkout}
                  storeBilling={accessControls?.storeBilling}
                  variant="banner"
                  unlockedCount={unlockedCount}
                  totalCount={lessons.length}
                  freeTrackTitles={freeTrackTitles}
                />
              </div>
            )}

            <section className="confidence-strip" aria-label="Course approach">
              <div><span>01</span><strong>Learn the idea</strong><p>Short, plain-language explanations with a mental model you can reuse.</p></div>
              <div><span>02</span><strong>Try it safely</strong><p>Realistic examples, tool labs, and checkpoints before you act.</p></div>
              <div><span>03</span><strong>Keep your judgment</strong><p>Source checks, privacy habits, and human approval stay part of the workflow.</p></div>
            </section>

            <section className="device-paths content-width" aria-labelledby="device-paths-heading">
              <div className="device-paths-copy">
                <span className="eyebrow">Made for the screen in your hand</span>
                <h2 id="device-paths-heading">Learn on an iPad or iPhone</h2>
                <p>Start with lessons built specifically for each device, then explore lessons adapted for its screen.</p>
              </div>
              <button className="device-path-card ipad-path" onClick={() => chooseDevice('ipad')}>
                <span className="device-icon" aria-hidden="true">▱</span>
                <span><strong>iPad studio</strong><small>{describeDeviceLessons('ipad', 'iPad')}</small></span>
                <ArrowRightFilled />
              </button>
              <button className="device-path-card iphone-path" onClick={() => chooseDevice('iphone')}>
                <span className="device-icon" aria-hidden="true">▯</span>
                <span><strong>iPhone pocket study</strong><small>{describeDeviceLessons('iphone', 'iPhone')}</small></span>
                <ArrowRightFilled />
              </button>
            </section>

            <section className="learning-paths content-width" id="learning-paths" aria-labelledby="paths-heading">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">Choose by outcome</span>
                  <h2 id="paths-heading">What do you want AI to help you do?</h2>
                </div>
                <p>Follow a complete path or mix lessons from across the library. {authUser ? 'Progress is saved as you go.' : 'Progress in this preview clears when you refresh.'}</p>
              </div>
              <div className="path-grid">
                {learningTracks.map((track) => {
                  const trackCompleted = track.lessonIds.filter(id => completed.has(id)).length
                  const nextTrackLesson = track.lessonIds.map((id) => lessons.find((lesson) => lesson.id === id))
                    .find((lesson) => lesson && !completed.has(lesson.id)) ?? lessons.find((lesson) => lesson.id === track.lessonIds[0])
                  return (
                    <article key={track.id} className={`path-card track-${track.id}`}>
                      <div className="path-number" aria-hidden="true">{track.icon}</div>
                      <span className="path-eyebrow">{track.eyebrow}</span>
                      {isFreePlan && access && (access.freeTrackIds.includes(track.id)
                        ? <span className="path-access free">Free path</span>
                        : <span className="path-access locked"><LockClosedFilled /> Full course</span>)}
                      <h3>{track.title}</h3>
                      <p>{track.description}</p>
                      <div className="path-progress-row">
                        <span>{trackCompleted}/{track.lessonIds.length} lessons</span>
                        <span>{Math.round((trackCompleted / track.lessonIds.length) * 100)}%</span>
                      </div>
                      <ProgressBar value={trackCompleted} max={track.lessonIds.length} aria-label={`${track.title} progress`} />
                      <div className="path-actions">
                        <button className="path-start" onClick={() => nextTrackLesson && navigate(nextTrackLesson.id)}>
                          {trackCompleted > 0 ? 'Continue path' : 'Start path'} <ArrowRightFilled />
                        </button>
                        <button className="path-explore" onClick={() => chooseTrack(track.id)}>View lessons</button>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>

            <section className="lesson-library-section" id="lesson-library" aria-labelledby="library-heading">
              <div className="content-width">
                <div className="library-heading-row">
                  <div>
                    <span className="eyebrow">Search, sort, and save</span>
                    <h2 id="library-heading">Your lesson library</h2>
                    <p>Find the exact topic you need without losing your place in the full course.</p>
                  </div>
                  <div className="library-progress-card">
                    <strong>{percent}%</strong>
                    <span>{completed.size} of {lessons.length} complete</span>
                    <ProgressBar value={completed.size} max={lessons.length} aria-label={`${percent}% course progress`} />
                  </div>
                </div>

                <div className="library-tools">
                  <label className="search-field">
                    <span className="visually-hidden">Search lessons</span>
                    <span aria-hidden="true">⌕</span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search concepts, tools, or goals…"
                    />
                  </label>
                  <label className="status-filter">
                    <span>Show</span>
                    <select value={completionFilter} onChange={(event) => setCompletionFilter(event.target.value as CompletionFilter)}>
                      <option value="all">All lessons</option>
                      <option value="incomplete">Not completed</option>
                      <option value="completed">Completed</option>
                    </select>
                  </label>
                </div>
                <div className="filter-chips" aria-label="Filter lessons by path">
                  <button className={libraryFilter === 'all' ? 'active' : ''} onClick={() => setLibraryFilter('all')}>All lessons</button>
                  <button className={libraryFilter === 'saved' ? 'active' : ''} onClick={() => setLibraryFilter('saved')}>
                    Saved <span>{savedState.value.size}</span>
                  </button>
                  <button className={libraryFilter === 'ipad' ? 'active device-filter' : 'device-filter'} onClick={() => setLibraryFilter('ipad')}>
                    iPad lessons <span>{Object.values(deviceReadyLessonTips).filter(tip => tip.device === 'ipad').length}</span>
                  </button>
                  <button className={libraryFilter === 'iphone' ? 'active device-filter' : 'device-filter'} onClick={() => setLibraryFilter('iphone')}>
                    iPhone lessons <span>{Object.values(deviceReadyLessonTips).filter(tip => tip.device === 'iphone').length}</span>
                  </button>
                  {learningTracks.map((track) => (
                    <button
                      key={track.id}
                      className={libraryFilter === track.id ? 'active' : ''}
                      onClick={() => setLibraryFilter(track.id)}
                    >
                      {track.title}
                    </button>
                  ))}
                </div>

                <div className="result-summary" aria-live="polite">
                  <span>{filteredLessons.length} {filteredLessons.length === 1 ? 'lesson' : 'lessons'}</span>
                  {(searchQuery || libraryFilter !== 'all' || completionFilter !== 'all') && (
                    <button onClick={resetFilters}>Clear filters</button>
                  )}
                </div>

                {filteredLessons.length > 0 ? (
                  <div className="lesson-grid">
                    {filteredLessons.map((lesson) => {
                      const index = lessons.findIndex((candidate) => candidate.id === lesson.id)
                      const track = getLessonTrack(lesson.id)
                      const guide = lessonGuides[lesson.id]
                      const deviceTip = deviceReadyLessonTips[lesson.id]
                      const isDone = completed.has(lesson.id)
                      const isSaved = savedState.value.has(lesson.id)
                      const isLockedLesson = lockedLessonIds.has(lesson.id)
                      return (
                        <article key={lesson.id} className={`lesson-card track-${track.id} ${isDone ? 'completed' : ''} ${isLockedLesson ? 'locked' : ''}`}>
                          <div className="lesson-card-topline">
                            <span className="lesson-track">{track.title}</span>
                            <button
                              className={`save-lesson ${isSaved ? 'saved' : ''}`}
                              onClick={() => toggleSavedLesson(lesson.id)}
                              aria-label={isSaved ? `Remove ${lesson.title} from saved lessons` : `Save ${lesson.title}`}
                              aria-pressed={isSaved}
                              title={isSaved ? 'Saved' : 'Save for later'}
                            >
                              {isSaved ? '★' : '☆'}
                            </button>
                          </div>
                          <span className="lesson-index">Lesson {String(index + 1).padStart(2, '0')}</span>
                          {deviceTip && <span className={`device-badge ${deviceTip.device}`}>{deviceTip.badge}</span>}
                          <h3>{lesson.title}</h3>
                          <p>{isLockedLesson
                            ? `Covers: ${lesson.sections.map(section => section.heading).join(' · ')}`
                            : guide?.objectives[0] ?? lesson.sections.map(section => section.heading).join(' · ')}</p>
                          <div className="lesson-meta-row">
                            <span>{lesson.minutes} min</span>
                            {isLockedLesson
                              ? <span className="lock-label"><LockClosedFilled /> Full course</span>
                              : <span>{guide?.handsOnLab ? 'Hands-on lab' : 'Guided study'}</span>}
                            {isDone && <span className="complete-label"><CheckmarkCircleFilled /> Complete</span>}
                          </div>
                          <button className="lesson-open" onClick={() => navigate(lesson.id)}>
                            {isLockedLesson ? 'Preview outline' : isDone ? 'Review lesson' : 'Open lesson'} <ArrowRightFilled />
                          </button>
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <div className="library-empty">
                    <span aria-hidden="true">⌕</span>
                    <h3>No lessons match that search</h3>
                    <p>Try a broader topic, switch to all lessons, or clear the current filters.</p>
                    <Button appearance="secondary" onClick={resetFilters}>Clear filters</Button>
                  </div>
                )}

                {(savedState.error || notesState.error || storageError) && (
                  <div className="local-storage-warning" role="status">
                    {savedState.error || notesState.error || 'Browser storage is unavailable; local study tools may not persist after this tab closes.'}
                  </div>
                )}

                <div className="library-footer">
                  <div className="sync-note">
                    <span className={`sync-dot status-${cloudStatus}`} aria-hidden="true" />
                    <div><strong>{cloudLabel}</strong><p>{authUser ? 'Completed lessons sync to your account. Notes and saved lessons stay on this device.' : 'Refreshing clears the preview.'}</p></div>
                  </div>
                  <Dialog open={resetOpen} onOpenChange={(_, data) => setResetOpen(data.open)}>
                    <DialogTrigger disableButtonEnhancement>
                      <Button appearance="subtle" disabled={completed.size === 0 || !progressReady}>Reset course progress</Button>
                    </DialogTrigger>
                    <DialogSurface>
                      <DialogBody>
                        <DialogTitle>Reset course progress?</DialogTitle>
                        <DialogContent>
                          {authUser ? 'Your saved completion history on this account will be cleared on all devices. Saved lessons and private notes will stay in this browser.' : 'Clear completion marks in this preview?'}
                        </DialogContent>
                        <DialogActions>
                          <DialogTrigger disableButtonEnhancement><Button appearance="secondary">Cancel</Button></DialogTrigger>
                          <Button appearance="primary" onClick={() => { resetProgress(); setResetOpen(false) }}>Reset progress</Button>
                        </DialogActions>
                      </DialogBody>
                    </DialogSurface>
                  </Dialog>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <article className="lesson-page">
            <div className="lesson-hero">
              <div className="content-width lesson-hero-inner">
                <nav className="lesson-breadcrumb" aria-label="Breadcrumb">
                  <Button appearance="subtle" onClick={() => navigate()}><HomeFilled /> Course home</Button>
                  <span aria-hidden="true">/</span>
                  <span>{activeTrack?.title}</span>
                </nav>
                <div className="lesson-hero-grid">
                  <div>
                    <span className="eyebrow light">Lesson {activeIndex + 1} of {lessons.length} · {activeLesson.minutes} minutes</span>
                    <h1>{activeLesson.title}</h1>
                    <p>{activeLocked ? 'Part of the full course. Preview the outline below, then unlock it to read the lesson.' : activeGuide?.objectives[0]}</p>
                    <div className="lesson-hero-meta">
                      <span>{activeLocked ? 'Full-course lesson' : activeGuide?.handsOnLab ? 'Hands-on build lab' : 'Guided study'}</span>
                      <span>{activeTrack?.title}</span>
                      {activeDeviceTip && <span className={`device-meta ${activeDeviceTip.device}`}>{activeDeviceTip.badge}</span>}
                      <span>{completed.has(activeLesson.id) ? 'Completed' : 'Ready when you are'}</span>
                    </div>
                  </div>
                  <div className="lesson-progress-panel">
                    <div className="lesson-progress-top">
                      <span>Your place in the course</span>
                      <strong>{Math.round(((activeIndex + 1) / lessons.length) * 100)}%</strong>
                    </div>
                    <ProgressBar value={activeIndex + 1} max={lessons.length} aria-label={`Lesson ${activeIndex + 1} of ${lessons.length}`} />
                    <button onClick={() => toggleSavedLesson(activeLesson.id)} aria-pressed={savedState.value.has(activeLesson.id)}>
                      <span aria-hidden="true">{savedState.value.has(activeLesson.id) ? '★' : '☆'}</span>
                      {savedState.value.has(activeLesson.id) ? 'Saved for later' : 'Save for later'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="lesson-layout content-width">
              <aside className="lesson-sidebar" aria-label="Lesson navigation">
                <div className="lesson-sidebar-inner">
                  <span className="sidebar-label">In this lesson</span>
                  {activeLocked ? (
                    <>
                      <button onClick={() => scrollToSection('lesson-overview')}>Lesson outline</button>
                      <button onClick={() => scrollToSection('unlock-lesson')}>Unlock</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => scrollToSection('lesson-overview')}>Overview</button>
                      {activeDeviceTip && <button onClick={() => scrollToSection('device-lesson-guide')}>{activeDeviceTip.badge}</button>}
                      <button onClick={() => scrollToSection('lesson-deep-dive')}>Core ideas</button>
                      {activeGuide?.keyFigures && <button onClick={() => scrollToSection('key-figures')}>Key data</button>}
                      {activeGuide?.calculator && <button onClick={() => scrollToSection('pricing-calculator')}>Calculator</button>}
                      {activeGuide?.handsOnLab && <button onClick={() => scrollToSection('hands-on-lab')}>Hands-on lab</button>}
                      <button onClick={() => scrollToSection('worked-example')}>Worked example</button>
                      <button onClick={() => scrollToSection('guided-study')}>Guided study</button>
                      <button onClick={() => scrollToSection('lesson-notes')}>Private notes</button>
                      {activeGuide?.sources && <button onClick={() => scrollToSection('lesson-sources')}>Sources</button>}
                      <div className="sidebar-complete">
                        <span>{completed.has(activeLesson.id) ? 'Lesson complete' : 'Finished the session?'}</span>
                        <Button appearance="primary" disabled={!progressReady} onClick={() => toggleComplete(activeLesson.id)}>
                          {completed.has(activeLesson.id) ? <><CheckmarkCircleFilled /> Mark incomplete</> : <><CheckmarkCircleFilled /> Mark complete</>}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </aside>

              <div className="lesson-body"
                data-content-state={authUser && activeLesson && !activeLocked ? lessonContentStatus : undefined}
                aria-busy={Boolean(authUser && activeLesson && !activeLocked && lessonContentStatus !== 'ready')}>
                {authUser && activeLesson && !activeLocked && lessonContentStatus !== 'ready' && (
                  <section className="lesson-content-status" aria-live="polite">
                    {lessonContentStatus === 'error'
                      ? <>
                        <p role="alert">{lessonContentError || 'Lesson content could not be loaded.'}</p>
                        <Button appearance="secondary" onClick={retryLessonContent}>Try again</Button>
                      </>
                      : <p role="status">Loading this lesson securely…</p>}
                  </section>
                )}
                <Illustration type={activeLesson.diagram} title={activeLesson.title} />
                {authUser && !activeLocked && lessonContentStatus === 'ready' && lessonWatermark && (
                  <p className="lesson-watermark">AI for Everyone · {lessonWatermark}</p>
                )}

                {activeLocked && access ? (
                  <>
                    <section className="locked-outline lesson-section" id="lesson-overview" aria-labelledby="locked-outline-heading">
                      <span className="section-kicker">Lesson outline</span>
                      <h2 id="locked-outline-heading">What this lesson covers</h2>
                      <ol>
                        {activeLesson.sections.map((section, index) => (
                          <li key={section.heading}><span>{String(index + 1).padStart(2, '0')}</span>{section.heading}</li>
                        ))}
                      </ol>
                      {activeDeviceTip && <p className="locked-device-note">{activeDeviceTip.badge}: {activeDeviceTip.title}</p>}
                    </section>
                    <UpgradePanel
                      access={access}
                      channel={accessControls?.channel}
                      checkout={accessControls?.checkout}
                      storeBilling={accessControls?.storeBilling}
                      variant="lesson"
                      lessonId={activeLesson.id}
                      unlockedCount={unlockedCount}
                      totalCount={lessons.length}
                      freeTrackTitles={freeTrackTitles}
                    />
                  </>
                ) : (
                <>
                {activeDeviceTip && (
                  <section className={`device-lesson-guide lesson-section device-${activeDeviceTip.device}`} id="device-lesson-guide" aria-labelledby="device-lesson-guide-heading">
                    <div className="device-guide-icon" aria-hidden="true">{activeDeviceTip.device === 'ipad' ? '▱' : '▯'}</div>
                    <div className="device-guide-copy">
                      <span className="section-kicker">{activeDeviceTip.badge}</span>
                      <h2 id="device-lesson-guide-heading">{activeDeviceTip.title}</h2>
                      <p>{activeDeviceTip.summary}</p>
                      <ul>{activeDeviceTip.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
                    </div>
                  </section>
                )}

                <section className="study-overview lesson-section" id="lesson-overview" aria-labelledby="study-overview-heading">
                  <span className="section-kicker">Start here</span>
                  <h2 id="study-overview-heading">What you&apos;ll be able to do</h2>
                  <ul className="objective-list">{activeGuide?.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
                  <div className="study-plan">
                    <div className="study-plan-heading"><h3>Your 60-minute study plan</h3><span>No timer. No grade.</span></div>
                    <ol>
                      {activeGuide?.handsOnLab ? (
                        <>
                          <li><strong>5 min</strong><span><b>Preview</b>Choose what a successful result should do.</span></li>
                          <li><strong>10 min</strong><span><b>Learn</b>Understand the tool and safety boundaries.</span></li>
                          <li><strong>10 min</strong><span><b>Prepare</b>Open a safe workspace with sample information.</span></li>
                          <li><strong>25 min</strong><span><b>Build</b>Follow the lab, inspect it, and improve one thing.</span></li>
                          <li><strong>10 min</strong><span><b>Debrief</b>Use the checkpoints and decide what comes next.</span></li>
                        </>
                      ) : (
                        <>
                          <li><strong>5 min</strong><span><b>Preview</b>Connect the topic to something familiar.</span></li>
                          <li><strong>15 min</strong><span><b>Learn</b>Read slowly and note questions.</span></li>
                          <li><strong>10 min</strong><span><b>Trace</b>Follow the worked example.</span></li>
                          <li><strong>20 min</strong><span><b>Practice</b>Work through the guided study in your own notes.</span></li>
                          <li><strong>10 min</strong><span><b>Debrief</b>Reflect and choose one useful next action.</span></li>
                        </>
                      )}
                    </ol>
                  </div>
                </section>

                <section className="concept-summary lesson-section" aria-label="Lesson concepts">
                  {activeLesson.sections.map((section, index) => (
                    <article key={section.heading}>
                      <span className="concept-number">{String(index + 1).padStart(2, '0')}</span>
                      <div><h2>{section.heading}</h2><p>{section.text}</p></div>
                    </article>
                  ))}
                  <aside className="quick-example">
                    <span className="section-kicker">Quick real-world example</span>
                    <h2>{activeLesson.example.title}</h2>
                    <p>{activeLesson.example.text}</p>
                  </aside>
                </section>

                {activeGuide && (
                  <>
                    <div className="lesson-deep-dive" id="lesson-deep-dive">
                      {activeGuide.deepDive.map((section, index) => (
                        <section className="lesson-section" key={section.heading}>
                          <span className="section-kicker">Core idea {index + 1}</span>
                          <h2>{section.heading}</h2>
                          {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                        </section>
                      ))}
                    </div>

                    {activeGuide.keyFigures && (
                      <section className="key-figures lesson-section" id="key-figures" aria-labelledby="key-figures-heading">
                        <span className="section-kicker">Key data · {activeGuide.keyFigures.asOf}</span>
                        <h2 id="key-figures-heading">{activeGuide.keyFigures.title}</h2>
                        <ul className="figure-grid">
                          {activeGuide.keyFigures.items.map((item) => (
                            <li key={item.label}>
                              <strong className="figure-value">{item.value}</strong>
                              <span className="figure-label">{item.label}</span>
                              <p>{item.detail}</p>
                              <a href={item.source.url} target="_blank" rel="noopener noreferrer">
                                Source: {item.source.label}<span aria-hidden="true"> ↗</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                        <p className="figure-note">{activeGuide.keyFigures.note}</p>
                      </section>
                    )}

                    {activeGuide.calculator && <PricingCalculator key={activeLesson.id} {...activeGuide.calculator} />}

                    {activeGuide.handsOnLab && (
                      <section className="hands-on-lab lesson-section" id="hands-on-lab" aria-labelledby="hands-on-lab-heading">
                        <span className="section-kicker">Hands-on build lab</span>
                        <h2 id="hands-on-lab-heading">{activeGuide.handsOnLab.title}</h2>
                        <p className="tool-callout"><strong>Tool:</strong> {activeGuide.handsOnLab.tool}</p>
                        <div className="lab-grid">
                          <div>
                            <h3>Before you begin</h3>
                            <ul>{activeGuide.handsOnLab.prerequisites.map((item) => <li key={item}>{item}</li>)}</ul>
                          </div>
                          <div>
                            <h3>Check your result</h3>
                            <ul className="checkpoint-list">{activeGuide.handsOnLab.checkpoints.map((check) => <li key={check}>{check}</li>)}</ul>
                          </div>
                        </div>
                        <h3>Build and iterate</h3>
                        <ol className="numbered-steps">{activeGuide.handsOnLab.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                      </section>
                    )}

                    <section className="worked-example lesson-section" id="worked-example" aria-labelledby="worked-example-heading">
                      <span className="section-kicker">Worked example</span>
                      <h2 id="worked-example-heading">{activeGuide.workedExample.title}</h2>
                      <p>{activeGuide.workedExample.scenario}</p>
                      <ol className="numbered-steps">{activeGuide.workedExample.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                      <p className="example-takeaway"><strong>Takeaway</strong>{activeGuide.workedExample.takeaway}</p>
                    </section>

                    <section className="guided-study lesson-section" id="guided-study" aria-labelledby="guided-study-heading">
                      <span className="section-kicker">Ungraded guided study</span>
                      <h2 id="guided-study-heading">{activeGuide.guidedStudy.title}</h2>
                      <p>{activeGuide.guidedStudy.purpose}</p>
                      <ol className="numbered-steps">{activeGuide.guidedStudy.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                      <div className="debrief-box">
                        <h3>Debrief</h3>
                        <ul>{activeGuide.guidedStudy.debrief.map((question) => <li key={question}>{question}</li>)}</ul>
                      </div>
                      <p className="privacy-caption">Your answers stay with you. This course does not collect them or assign a grade.</p>
                    </section>

                    <section className="lesson-reflection lesson-section" id="lesson-reflection">
                      <span className="section-kicker">Take it with you</span>
                      <h2>Questions to keep</h2>
                      <ul>{activeGuide.reflection.map((question) => <li key={question}>{question}</li>)}</ul>
                    </section>

                    <section className="lesson-notes lesson-section" id="lesson-notes" aria-labelledby="lesson-notes-heading">
                      <div className="notes-heading">
                        <div><span className="section-kicker">Private workspace</span><h2 id="lesson-notes-heading">Your notes for this lesson</h2></div>
                        <span>{authUser ? 'Saved in this browser' : 'Cleared on refresh'}</span>
                      </div>
                      <textarea
                        value={notesState.value[activeLesson.id] ?? ''}
                        onChange={(event) => updateLessonNote(activeLesson.id, event.target.value)}
                        placeholder="Capture an idea, a question, or one action you want to try…"
                        aria-label={`Private notes for ${activeLesson.title}`}
                      />
                      <div className="notes-footer">
                        <span>Notes are not sent to your course account or the progress API.</span>
                        <button disabled={!notesState.value[activeLesson.id]} onClick={() => updateLessonNote(activeLesson.id, '')}>Clear note</button>
                      </div>
                      {notesState.error && <p className="inline-storage-error" role="status">{notesState.error}</p>}
                    </section>

                    {activeGuide.sources && (
                      <section className="lesson-sources lesson-section" id="lesson-sources" aria-labelledby="sources-heading">
                        <span className="section-kicker">Keep exploring</span>
                        <h2 id="sources-heading">Official sources and further reading</h2>
                        <p>Product features change. Use these first-party resources to verify current details and availability.</p>
                        <ul>{activeGuide.sources.map((source) => (
                          <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}<span aria-hidden="true">↗</span></a></li>
                        ))}</ul>
                      </section>
                    )}
                  </>
                )}

                <div className="lesson-end-card">
                  <div>
                    <span className="section-kicker">{completed.has(activeLesson.id) ? 'Nice work' : 'Ready to finish?'}</span>
                    <h2>{completed.has(activeLesson.id) ? 'This lesson is complete.' : 'Mark the lesson complete when you have reviewed and practiced it.'}</h2>
                    <p>{nextLesson ? `Up next: ${nextLesson.title}` : 'You reached the final lesson. Revisit any path from the course library.'}</p>
                  </div>
                  <div className="lesson-end-actions">
                    <Button appearance={completed.has(activeLesson.id) ? 'secondary' : 'primary'} disabled={!progressReady} onClick={() => toggleComplete(activeLesson.id)}>
                      {completed.has(activeLesson.id) ? <><CheckmarkCircleFilled /> Mark incomplete</> : <><CheckmarkCircleFilled /> Mark complete</>}
                    </Button>
                    {nextLesson && (
                      <Button appearance={completed.has(activeLesson.id) ? 'primary' : 'secondary'} onClick={() => navigate(nextLesson.id)}>
                        Next lesson <ChevronRightFilled />
                      </Button>
                    )}
                  </div>
                </div>
                </>
                )}
              </div>
            </div>

            <nav className="lesson-actions content-width" aria-label="Lesson pagination">
              <Button appearance="secondary" onClick={() => navigate(activeIndex > 0 ? lessons[activeIndex - 1].id : undefined)}>
                <ChevronLeftFilled /> {activeIndex > 0 ? 'Previous lesson' : 'Course home'}
              </Button>
              <Button appearance="subtle" onClick={() => goToHomeSection('lesson-library')}>Browse all lessons</Button>
              {nextLesson ? (
                <Button appearance="primary" onClick={() => navigate(nextLesson.id)}>Next lesson <ChevronRightFilled /></Button>
              ) : (
                <Button appearance="primary" onClick={() => goToHomeSection('lesson-library')}>Back to library <ArrowRightFilled /></Button>
              )}
            </nav>
          </article>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner content-width">
          <div className="footer-brand"><span className="brand-mark"><img className="brand-mascot" src="/pachailang-avatar.svg" alt="" /></span><div><strong>AI for Everyone</strong><span>Learn clearly. Build carefully. Stay in charge.</span></div></div>
          <div className="footer-note">
            <span>{authUser ? 'Signed in' : 'Local preview'}</span>
            <p>No prompts, answers, saved lessons, or private notes are sent to the progress API.</p>
          </div>
        </div>
      </footer>
    </FluentProvider>
  )
}
