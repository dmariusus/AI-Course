import type { CourseWithAccess, LessonContent } from '../../api/src/course/access'
import { apiBaseUrl as apiUrl } from './apiConfig'
import { isCourseAccess } from './billingApi'

export type ProgressResponse = {
  completed: string[]
  updatedAt: string | null
}

export async function getCourse(token: string, signal: AbortSignal): Promise<CourseWithAccess> {
  if (!apiUrl) throw new Error('The course API URL is not configured.')
  const response = await fetch(`${apiUrl}/course`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal,
  })
  if (response.status === 401 || response.status === 403) {
    throw new Error('Access was denied. Sign out and sign in again with your course account.')
  }
  if (!response.ok) throw new Error(`Course access is unavailable (HTTP ${response.status}).`)
  const course: CourseWithAccess = await response.json()
  if (!course || !Array.isArray(course.lessons) || !Array.isArray(course.learningTracks) ||
    !course.lessonGuides || !course.deviceReadyLessonTips || !isCourseAccess(course.access)) {
    throw new Error('The course service returned an invalid response.')
  }
  return course
}

export async function getLessonContent(token: string, lessonId: string, signal: AbortSignal): Promise<LessonContent> {
  if (!apiUrl) throw new Error('The course API URL is not configured.')
  const response = await fetch(`${apiUrl}/course/lessons/${encodeURIComponent(lessonId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal,
  })
  if (response.status === 401) throw new Error('Your sign-in session expired. Sign in again.')
  if (response.status === 403) throw new Error('This lesson is locked for your account.')
  if (response.status === 404) throw new Error('This lesson could not be found.')
  if (!response.ok) throw new Error(`Lesson content is unavailable (HTTP ${response.status}).`)

  const value: unknown = await response.json()
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The lesson service returned an invalid response.')
  }
  const record = value as Record<string, unknown>
  if (!record.lesson || typeof record.lesson !== 'object' || Array.isArray(record.lesson) ||
    (record.deviceReadyLessonTip !== null && typeof record.deviceReadyLessonTip !== 'object') ||
    typeof record.watermark !== 'string') {
    throw new Error('The lesson service returned an invalid response.')
  }
  const lesson = record.lesson as Record<string, unknown>
  if (lesson.id !== lessonId || !Array.isArray(lesson.sections) || !record.guide || typeof record.guide !== 'object') {
    throw new Error('The lesson service returned an invalid response.')
  }
  return value as LessonContent
}

async function requestProgress(path: string, token: string, method: string, body?: unknown): Promise<ProgressResponse> {
  if (!apiUrl) throw new Error('The progress API URL is not configured.')
  const response = await fetch(`${apiUrl}/progress${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  })

  if (!response.ok) {
    if (response.status === 401) throw new Error('Your sign-in session expired. Sign in again to sync progress.')
    if (response.status === 403) throw new Error('Your account is not permitted to sync progress.')
    throw new Error(`Progress sync failed (HTTP ${response.status}). Your browser copy is still available.`)
  }

  const value: unknown = await response.json()
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The progress service returned an invalid response.')
  }
  const record = value as Record<string, unknown>
  if (
    !Array.isArray(record.completed) ||
    !record.completed.every((lessonId) => typeof lessonId === 'string') ||
    !(record.updatedAt === null || typeof record.updatedAt === 'string')
  ) {
    throw new Error('The progress service returned an invalid response.')
  }
  return { completed: record.completed, updatedAt: record.updatedAt }
}

export function getCloudProgress(token: string): Promise<ProgressResponse> {
  return requestProgress('', token, 'GET')
}

export function updateCloudLesson(token: string, lessonId: string, completed: boolean): Promise<ProgressResponse> {
  return requestProgress('/lesson', token, 'POST', { lessonId, completed })
}

export function importCloudProgress(token: string, completed: string[]): Promise<ProgressResponse> {
  return requestProgress('/import', token, 'POST', { completed })
}

export function clearCloudProgress(token: string): Promise<ProgressResponse> {
  return requestProgress('', token, 'DELETE')
}
