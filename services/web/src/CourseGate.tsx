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
    <AccessScreen title="Sign in to learn">
      <p>This practical AI teaching course was generated from its creator&apos;s experience as a developer at Microsoft.</p>
      <p>Sign in to open your dashboard, read lessons, and track your progress.</p>
      {configured
        ? <button onClick={() => void signIn()}>Sign in</button>
        : <p role="status">Sign-in is unavailable. Please contact the course administrator.</p>}
      {configured && error && <p role="alert">{error}</p>}
      {localPreviewAvailable && <p>
        <a href="/preview.html?course=full&plan=paid">Preview as a paid member</a> · <a href="/preview.html?course=full&plan=free">as a free learner</a> · <a href="/preview.html?course=full&plan=free&admin=1">as an admin</a> · <a href="/preview.html">Sample lessons</a>
      </p>}
    </AccessScreen>
  )
}
