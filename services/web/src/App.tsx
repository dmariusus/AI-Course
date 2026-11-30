import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth, type AuthUser } from './auth/useAuth'
import type { Course } from '../../api/src/course/course'
import type { CourseWithAccess, LessonContent } from '../../api/src/course/access'
import type { CheckoutProvider } from '../../api/src/billing/pricing'
import { CourseExperience } from './CourseExperience'
import {
  clearCloudProgress,
  getCloudProgress,
  importCloudProgress,
  getLessonContent,
  updateCloudLesson,
} from './progressApi'
import { createAdminApi, createRefundApi, startCheckout, type AccessNotice } from './billingApi'
import { createFeedbackApi } from './feedbackApi'
import { channelPolicy, type StoreChannel } from './storeChannel'
import { useStoreBilling } from './useStoreBilling'
const STORAGE_KEY = 'ai-for-everyone.progress.v1'

type PendingOperation =
  | { type: 'lesson'; lessonId: string; completed: boolean }
  | { type: 'clear' }

function userProgressKey(userId: string): string {
  return `${STORAGE_KEY}.user.${encodeURIComponent(userId)}`
}

function userPendingKey(userId: string): string {
  return `${STORAGE_KEY}.pending.${encodeURIComponent(userId)}`
}

function loadCompleted(key: string, lessons: Course['lessons']): Set<string> {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    const valid = new Set(lessons.map((lesson) => lesson.id))
    return new Set(parsed.filter((id): id is string => typeof id === 'string' && valid.has(id)))
  } catch {
    return new Set()
  }
}

function parsePendingOperations(value: unknown): PendingOperation[] | null {
  if (!Array.isArray(value)) return null
  const valid = value.every((operation) => {
    if (!operation || typeof operation !== 'object' || Array.isArray(operation)) return false
    const record = operation as Record<string, unknown>
    return record.type === 'clear' ||
      (record.type === 'lesson' && typeof record.lessonId === 'string' &&
        typeof record.completed === 'boolean')
  })
  return valid ? value as PendingOperation[] : null
}

function applyPendingOperation(completed: Set<string>, operation: PendingOperation): Set<string> {
  if (operation.type === 'clear') return new Set()
  const next = new Set(completed)
  if (operation.completed) next.add(operation.lessonId)
  else next.delete(operation.lessonId)
  return next
}

function knownCompleted(ids: readonly string[], lessons: Course['lessons']): Set<string> {
  const valid = new Set(lessons.map((lesson) => lesson.id))
  return new Set(ids.filter((id) => valid.has(id)))
}

type AppProps = {
  course: CourseWithAccess
  authUser: AuthUser
  channel: StoreChannel
  notice: AccessNotice | null
  dismissNotice: () => void
  refreshAccess: () => void
}

export default function App({ course, authUser, channel, notice, dismissNotice, refreshAccess }: AppProps) {
  const auth = useAuth()
  const { getAccessToken } = auth
  const { lessons } = course
  const [checkoutBusy, setCheckoutBusy] = useState<CheckoutProvider | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const storeBilling = useStoreBilling({ channel, access: course.access, getAccessToken, refreshAccess })
  const isAdmin = course.access.isAdmin
  const adminApi = useMemo(() => isAdmin ? createAdminApi(getAccessToken) : undefined, [isAdmin, getAccessToken])
  const refundApi = useMemo(() => channelPolicy(channel).billing === 'web' ? createRefundApi(getAccessToken) : undefined,
    [channel, getAccessToken])
  const feedbackApi = useMemo(() => createFeedbackApi(getAccessToken), [getAccessToken])
  const [completed, setCompleted] = useState<Set<string>>(() => new Set())
  const [progressOwnerId, setProgressOwnerId] = useState<string | null>(null)
  const [cloudStatus, setCloudStatus] = useState<'local' | 'loading' | 'saving' | 'saved' | 'error'>('local')
  const [cloudError, setCloudError] = useState<string | null>(null)
  const [syncRevision, setSyncRevision] = useState(0)
  const [storageError, setStorageError] = useState(() => {
    try {
      const testKey = 'ai-for-everyone.storage-check'
      localStorage.setItem(testKey, '1')
      localStorage.removeItem(testKey)
      return false
    } catch {
      return true
    }
  })
  const [lessonId, setLessonId] = useState(() => window.location.hash.startsWith('#lesson/')
    ? window.location.hash.slice('#lesson/'.length)
    : '')
  const [lessonContent, setLessonContent] = useState<{ lessonId: string; value: LessonContent } | null>(null)
  const [lessonError, setLessonError] = useState<{ lessonId: string; message: string } | null>(null)
  const [lessonLoadRevision, setLessonLoadRevision] = useState(0)
  const pendingOperations = useRef(new Map<string, PendingOperation[]>())
  const syncQueue = useRef<Promise<void>>(Promise.resolve())
  const activeUserId = authUser.id
  const activeUserIdRef = useRef<string | null>(activeUserId)

  const saveLocalProgress = (key: string, value: Set<string>) => {
    try {
      localStorage.setItem(key, JSON.stringify([...value]))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  const removeLocalProgress = (key: string) => {
    try {
      localStorage.removeItem(key)
    } catch {
      setStorageError(true)
    }
  }

  const savePendingOperations = (userId: string, operations: PendingOperation[]) => {
    pendingOperations.current.set(userId, operations)
    try {
      const key = userPendingKey(userId)
      if (operations.length > 0) localStorage.setItem(key, JSON.stringify(operations))
      else localStorage.removeItem(key)
    } catch {
      setStorageError(true)
    }
  }

  const loadPendingOperations = (userId: string): PendingOperation[] => {
    const cached = pendingOperations.current.get(userId)
    if (cached) return cached
    let raw: string | null
    try {
      raw = localStorage.getItem(userPendingKey(userId))
    } catch {
      setStorageError(true)
      pendingOperations.current.set(userId, [])
      return []
    }
    if (!raw) {
      pendingOperations.current.set(userId, [])
      return []
    }
    try {
      const parsed = parsePendingOperations(JSON.parse(raw) as unknown)
      if (!parsed) throw new Error('A saved progress update is invalid.')
      pendingOperations.current.set(userId, parsed)
      return parsed
    } catch (error) {
      setStorageError(true)
      throw error
    }
  }

  useEffect(() => {
    const onHash = () => {
      if (!window.location.hash || window.location.hash.startsWith('#lesson/')) {
        setLessonId(window.location.hash.startsWith('#lesson/') ? window.location.hash.slice('#lesson/'.length) : '')
        setLessonContent(null)
        setLessonError(null)
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!lessonId || course.access.lockedLessonIds.includes(lessonId)) return

    const controller = new AbortController()
    void (async () => {
      try {
        const token = await getAccessToken()
        if (controller.signal.aborted) return
        const value = await getLessonContent(token, lessonId, controller.signal)
        if (!controller.signal.aborted) setLessonContent({ lessonId, value })
      } catch (error) {
        if (controller.signal.aborted) return
        setLessonError({
          lessonId,
          message: error instanceof Error ? error.message : 'Lesson content could not be loaded.',
        })
      }
    })()
    return () => controller.abort()
  }, [course.access.lockedLessonIds, getAccessToken, lessonId, lessonLoadRevision])

  useEffect(() => {
    activeUserIdRef.current = activeUserId
    return () => { activeUserIdRef.current = null }
  }, [activeUserId])

  const flushPendingOperations = useCallback((userId: string) => {
    const run = async () => {
      if (activeUserIdRef.current !== userId) return
      setCloudStatus('saving')
      setCloudError(null)
      const token = await getAccessToken()
      let pending = loadPendingOperations(userId)
      while (pending.length > 0) {
        if (activeUserIdRef.current !== userId) return
        const operation = pending[0]
        if (operation.type === 'clear') {
          await clearCloudProgress(token)
        } else {
          await updateCloudLesson(token, operation.lessonId, operation.completed)
        }
        pending = pending.slice(1)
        savePendingOperations(userId, pending)
      }
      if (activeUserIdRef.current === userId) setCloudStatus('saved')
    }

    syncQueue.current = syncQueue.current.then(run, run).catch((error: unknown) => {
      if (activeUserIdRef.current === userId) {
        setCloudStatus('error')
        setCloudError(error instanceof Error ? error.message : 'Progress could not be synchronized.')
      }
    })
  }, [getAccessToken])

  useEffect(() => {
    let active = true
    void (async () => {
      const userId = authUser.id
      setProgressOwnerId(userId)
      setCloudError(null)
      const key = userProgressKey(userId)
      let hasAccountCache = false
      try {
        hasAccountCache = localStorage.getItem(key) !== null
      } catch {
        setStorageError(true)
      }
      const localFallback = loadCompleted(hasAccountCache ? key : STORAGE_KEY, lessons)
      setCompleted(localFallback)
      setCloudStatus('loading')
      let resolved = new Set(localFallback)
      let accountCacheReady = false
      try {
        const token = await getAccessToken()
        if (!active) return
        const remote = await getCloudProgress(token)
        if (!active) return
        resolved = knownCompleted(remote.completed, lessons)

        if (!hasAccountCache && localFallback.size > 0) {
          const imported = await importCloudProgress(token, [...localFallback])
          if (!active) return
          resolved = knownCompleted(imported.completed, lessons)
        }

        accountCacheReady = true
        saveLocalProgress(key, resolved)
        if (!hasAccountCache) removeLocalProgress(STORAGE_KEY)

        let pending = loadPendingOperations(userId)
        while (pending.length > 0) {
          if (!active || activeUserIdRef.current !== userId) return
          const operation = pending[0]
          const updated = operation.type === 'clear'
            ? await clearCloudProgress(token)
            : await updateCloudLesson(token, operation.lessonId, operation.completed)
          resolved = knownCompleted(updated.completed, lessons)
          pending = pending.slice(1)
          savePendingOperations(userId, pending)
          saveLocalProgress(key, resolved)
        }

        if (!active || activeUserIdRef.current !== userId) return
        setCompleted(resolved)
        setCloudStatus('saved')
      } catch (syncError) {
        if (!active || activeUserIdRef.current !== userId) return
        let fallback = new Set(resolved)
        try {
          for (const operation of loadPendingOperations(userId)) {
            fallback = applyPendingOperation(fallback, operation)
          }
        } catch {
          setStorageError(true)
        }
        setCompleted(fallback)
        if (accountCacheReady) saveLocalProgress(key, fallback)
        setCloudStatus('error')
        setCloudError(syncError instanceof Error ? syncError.message : 'Progress could not be synchronized.')
      }
    })()

    return () => { active = false }
  }, [authUser.id, getAccessToken, lessons, syncRevision])

  const progressBelongsToCurrentUser = progressOwnerId === authUser.id
  const visibleCompleted = progressBelongsToCurrentUser ? completed : new Set<string>()
  const percent = Math.round((visibleCompleted.size / lessons.length) * 100)
  const progressReady = progressBelongsToCurrentUser && cloudStatus !== 'loading'

  const queueProgressOperation = (operation: PendingOperation) => {
    try {
      const pending = loadPendingOperations(authUser.id)
      savePendingOperations(authUser.id, [...pending, operation])
      flushPendingOperations(authUser.id)
    } catch (error) {
      setCloudStatus('error')
      setCloudError(error instanceof Error ? error.message : 'A saved progress update could not be read.')
    }
  }

  const navigate = (id?: string) => {
    setLessonContent(null)
    setLessonError(null)
    window.location.hash = id ? `lesson/${id}` : ''
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isLockedLesson = course.access.lockedLessonIds.includes(lessonId)
  const currentLessonContent = !isLockedLesson && lessonContent?.lessonId === lessonId ? lessonContent.value : null
  const currentLessonError = lessonError?.lessonId === lessonId ? lessonError.message : null
  const lessonContentStatus = !lessonId || isLockedLesson ? 'idle'
    : currentLessonContent ? 'ready'
      : currentLessonError ? 'error' : 'loading'
  const displayedCourse: CourseWithAccess = currentLessonContent
    ? {
      ...course,
      lessons: course.lessons.map(lesson => lesson.id === lessonId ? currentLessonContent.lesson : lesson),
      lessonGuides: { ...course.lessonGuides, [lessonId]: currentLessonContent.guide },
      deviceReadyLessonTips: currentLessonContent.deviceReadyLessonTip
        ? { ...course.deviceReadyLessonTips, [lessonId]: currentLessonContent.deviceReadyLessonTip }
        : course.deviceReadyLessonTips,
    }
    : course

  const toggleComplete = (id: string) => {
    if (!progressReady) return
    const next = new Set(completed)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setCompleted(next)
    saveLocalProgress(userProgressKey(authUser.id), next)
    queueProgressOperation({ type: 'lesson', lessonId: id, completed: next.has(id) })
  }

  const resetProgress = () => {
    if (!progressReady) return
    setCompleted(new Set())
    saveLocalProgress(userProgressKey(authUser.id), new Set())
    queueProgressOperation({ type: 'clear' })
  }

  const retryProgressSync = () => {
    setSyncRevision((revision) => revision + 1)
  }

  const retryLessonLoad = () => {
    setLessonError(null)
    setLessonLoadRevision(revision => revision + 1)
  }

  const beginCheckout = async (provider: CheckoutProvider, lessonIdForReturn?: string) => {
    if (checkoutBusy) return
    setCheckoutBusy(provider)
    setCheckoutError(null)
    try {
      const url = await startCheckout(await getAccessToken(), provider, lessonIdForReturn)
      window.location.assign(url)
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Checkout could not be started.')
      setCheckoutBusy(null)
    }
  }

  return (
    <CourseExperience
      course={displayedCourse}
      lessonId={lessonId}
      completed={visibleCompleted}
      progressReady={progressReady}
      percent={percent}
      authUser={authUser}
      authError={auth.error}
      cloudStatus={cloudStatus}
      cloudError={cloudError}
      storageError={storageError}
      navigate={navigate}
      toggleComplete={toggleComplete}
      resetProgress={resetProgress}
      retryProgressSync={retryProgressSync}
      signOut={() => void auth.signOut()}
      lessonContentStatus={lessonContentStatus}
      lessonContentError={currentLessonError}
      lessonWatermark={currentLessonContent?.watermark ?? null}
      retryLessonContent={retryLessonLoad}
      accessControls={{
        access: course.access,
        channel,
        // Store builds sell through the store only, so web checkout is offered only on the website and Microsoft Store.
        checkout: channelPolicy(channel).billing === 'web'
          ? { start: (provider, id) => void beginCheckout(provider, id), busy: checkoutBusy, error: checkoutError }
          : undefined,
        storeBilling: storeBilling.controls,
        refundApi,
        feedbackApi,
        notice: notice ?? storeBilling.notice,
        dismissNotice: () => {
          dismissNotice()
          storeBilling.dismissNotice()
        },
        adminApi,
        onAccessChanged: refreshAccess,
      }}
    />
  )
}


