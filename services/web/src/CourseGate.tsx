import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth, type AuthUser } from './auth/useAuth'
import { getCourse } from './progressApi'
import { localPreviewAvailable } from './localPreview'
import type { AccessNotice } from './billingApi'
import { detectStoreChannel } from './storeChannel'
import type { CourseWithAccess } from '../../api/src/course/access'

const App = lazy(() => import('./App'))

// Read once at startup so the store's launch parameter is captured before it is removed from the URL.
const channel = detectStoreChannel()

type CheckoutPhase = 'confirming' | 'confirmed' | 'pending' | 'cancelled'

const checkoutPollLimit = 8
const checkoutPollDelayMs = 2500

// Stripe and Coinbase return learners to /?checkout=success|cancelled; read it once and remove it so a reload does not repeat the notice.
const checkoutReturn: CheckoutPhase | null = (() => {
  const url = new URL(window.location.href)
  const value = url.searchParams.get('checkout')
  if (value === null) return null
  url.searchParams.delete('checkout')
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  return value === 'success' ? 'confirming' : value === 'cancelled' ? 'cancelled' : null
})()

function AccessScreen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="access-screen">
      <span>AI for Everyone</span>
      <h1>{title}</h1>
      {children}
    </main>
  )
}

function OpenCourse({ user }: { user: AuthUser }) {
  const { getAccessToken, signOut } = useAuth()
  const [course, setCourse] = useState<CourseWithAccess | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [checkoutPhase, setCheckoutPhase] = useState<CheckoutPhase | null>(checkoutReturn)
  const [checkoutPolls, setCheckoutPolls] = useState(0)
  const loaded = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const token = await getAccessToken()
        if (controller.signal.aborted) return
        const result = await getCourse(token, controller.signal)
        if (controller.signal.aborted) return
        loaded.current = true
        setRefreshError(null)
        // Keep the current object when access is unchanged so progress sync does not restart on every refresh.
        setCourse(current => current && JSON.stringify(current.access) === JSON.stringify(result.access) ? current : result)
      } catch (err) {
        if (controller.signal.aborted) return
        const message = err instanceof Error ? err.message : 'The course could not be loaded.'
        if (loaded.current) setRefreshError(`Course access could not be refreshed. ${message}`)
        else setError(message)
      }
    })()
    return () => controller.abort()
  }, [getAccessToken, attempt])

  const plan = course?.access.plan
  // Confirmed and timed-out states are derived so the effect only schedules polling.
  const displayedPhase: CheckoutPhase | null = checkoutPhase !== 'confirming' || !plan ? checkoutPhase
    : plan !== 'free' ? 'confirmed'
      : checkoutPolls >= checkoutPollLimit ? 'pending'
        : 'confirming'
  useEffect(() => {
    if (displayedPhase !== 'confirming' || !plan) return
    const timer = window.setTimeout(() => {
      setCheckoutPolls(count => count + 1)
      setAttempt(count => count + 1)
    }, checkoutPollDelayMs)
    return () => window.clearTimeout(timer)
  }, [displayedPhase, checkoutPolls, plan])

  const refreshAccess = useCallback(() => setAttempt(count => count + 1), [])

  if (error) {
    return (
      <AccessScreen title="We couldn't open the course">
        <p role="alert">{error}</p>
        <button onClick={() => { setError(null); setAttempt(n => n + 1) }}>Try again</button>
        <button onClick={() => void signOut()}>Sign out</button>
      </AccessScreen>
    )
  }
  const loading = <AccessScreen title="Opening your course"><p role="status">Checking course access…</p></AccessScreen>
  if (!course) return loading

  const checkAgain = () => {
    setCheckoutPolls(0)
    setCheckoutPhase('confirming')
  }
  const notice: AccessNotice | null = refreshError
    ? { tone: 'warning', text: refreshError, action: { label: 'Retry', run: refreshAccess } }
    : displayedPhase === 'confirming'
      ? { tone: 'info', text: 'Thanks! Confirming your payment and unlocking the full course…' }
      : displayedPhase === 'confirmed'
        ? { tone: 'success', text: 'Payment confirmed. Every lesson is now unlocked — enjoy the full course.' }
        : displayedPhase === 'pending'
          ? {
            tone: 'warning',
            text: 'Your payment is still being confirmed. Lessons unlock automatically once it clears, so there is no need to pay again.',
            action: { label: 'Check again', run: checkAgain },
          }
          : displayedPhase === 'cancelled'
            ? { tone: 'info', text: 'Checkout was cancelled and you were not charged. You can unlock the full course any time.' }
            : null
  const dismissNotice = () => {
    setRefreshError(null)
    setCheckoutPhase(null)
  }

  return (
    <Suspense fallback={loading}>
      <App course={course} authUser={user} channel={channel} notice={notice} dismissNotice={dismissNotice} refreshAccess={refreshAccess} />
    </Suspense>
  )
}

export function CourseGate() {
  const { ready, configured, user, error, signIn } = useAuth()
  if (!ready) return <AccessScreen title="Checking sign-in"><p role="status">Please wait…</p></AccessScreen>
  if (user && configured) return <OpenCourse key={user.id} user={user} />
  return (
    <div className="signin-page">
      <header className="signin-header">
        <a className="signin-brand" href="/">
          <img src="/pachailang-avatar.svg" alt="" />
          <span>AI for Everyone</span>
        </a>
        <a className="signin-home-link" href="/">Back to home</a>
      </header>
      <main className="signin-layout">
        <section className="signin-panel" aria-labelledby="signin-heading">
          <div className="signin-panel-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 3v2m0 14v2M3 12h2m14 0h2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </div>
          <p className="signin-panel-label">Your learning space</p>
          <h1 id="signin-heading">Sign in to learn</h1>
          <p className="signin-description">Open your dashboard, follow guided lessons, and keep track of your progress.</p>
          {configured
            ? <button className="signin-button" onClick={() => void signIn()}>Sign in <span aria-hidden="true">→</span></button>
            : <p className="signin-status" role="status">Sign-in is unavailable. Please contact the course administrator.</p>}
          {configured && error && <p className="signin-error" role="alert">{error}</p>}
          <p className="signin-note">Learn clearly. Build carefully. Stay in charge.</p>
          {localPreviewAvailable && <div className="signin-preview">
            <strong>Local course previews</strong>
            <p>
              <a href="/preview.html?course=full&plan=paid">Paid member</a> · <a href="/preview.html?course=full&plan=free">Free learner</a> · <a href="/preview.html?course=full&plan=free&admin=1">Admin</a> · <a href="/preview.html">Sample lessons</a>
            </p>
          </div>}
        </section>
        <section className="signin-intro" aria-labelledby="signin-intro-heading">
          <div className="signin-intro-copy">
            <p className="signin-eyebrow">A practical course for curious minds</p>
            <h2 id="signin-intro-heading">Learn AI with <em>confidence.</em></h2>
            <p>
              This AI teaching course was generated from my experience as a developer at Microsoft.
              Explore clear lessons and practical exercises at your own pace.
            </p>
          </div>
          <div className="signin-guide">
            <img src="/pachailang-guide.svg" alt="" />
            <div><strong>A friendly guide to AI</strong><span>From the fundamentals to hands-on practice.</span></div>
          </div>
        </section>
      </main>
    </div>
  )
}
