const lessonIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const maxLessonCount = 128

export type LessonUpdate = {
  lessonId: string
  completed: boolean
}

export function parseLessonUpdate(value: unknown): LessonUpdate | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (typeof record.lessonId !== 'string' || !lessonIdPattern.test(record.lessonId)) return null
  if (typeof record.completed !== 'boolean') return null
  return { lessonId: record.lessonId, completed: record.completed }
}

export function parseCompletedLessons(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > maxLessonCount) return null
  if (!value.every((id): id is string => typeof id === 'string' && lessonIdPattern.test(id))) return null
  return [...new Set(value)]
}

export function applyLessonUpdate(current: readonly string[], update: LessonUpdate): string[] {
  const next = new Set(current)
  if (update.completed) next.add(update.lessonId)
  else next.delete(update.lessonId)
  return [...next].sort()
}

export function mergeCompletedLessons(current: readonly string[], imported: readonly string[]): string[] {
  return [...new Set([...current, ...imported])].sort()
}
