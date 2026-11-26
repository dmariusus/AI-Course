import { app } from '@azure/functions'
import { authenticated, json, readJson } from '../http.js'
import { parseCompletedLessons, parseLessonUpdate } from '../progress.js'
import { clearProgress, getProgress, importProgress, updateLessonProgress } from '../tableStore.js'

app.http('getProgress', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'progress',
  handler: authenticated(async (user) => json(200, await getProgress(user.userKey))),
})

app.http('updateLessonProgress', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'progress/lesson',
  handler: authenticated(async (user, request) => {
    const body = await readJson(request)
    const update = parseLessonUpdate(body)
    if (!update) return json(400, { error: 'Provide a valid lessonId and completed value.' })
    return json(200, await updateLessonProgress(user.userKey, update))
  }),
})

app.http('importProgress', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'progress/import',
  handler: authenticated(async (user, request) => {
    const body = await readJson(request)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json(400, { error: 'Provide a completed lesson list.' })
    }
    const completed = parseCompletedLessons((body as Record<string, unknown>).completed)
    if (!completed) return json(400, { error: 'The completed lesson list is invalid.' })
    return json(200, await importProgress(user.userKey, completed))
  }),
})

app.http('clearProgress', {
  methods: ['DELETE'],
  authLevel: 'anonymous',
  route: 'progress',
  handler: authenticated(async (user) => json(200, await clearProgress(user.userKey))),
})
