import assert from 'node:assert/strict'
import test from 'node:test'
import { createAccessHandlers } from '../src/accessHandlers.js'
import { course } from '../src/course/course.js'
import { accountIdFor, call, createMemoryAccessStore, useTestAuth } from './helpers.js'

const handlers = createAccessHandlers(createMemoryAccessStore())
const { getCourse, getLesson } = handlers

function request(token?: string) {
  return call(getCourse, { path: 'course', token })
}

test('the curriculum endpoint challenges anonymous readers without returning lessons', async () => {
  const response = await request()
  assert.equal(response.status, 401)
  assert.equal(new Headers(response.headers).get('www-authenticate'), 'Bearer')
  assert.deepEqual(response.jsonBody, { error: 'Sign in is required.' })
})

test('only a current delegated course token can read the course catalog', async t => {
  const { token } = await useTestAuth(t)

  for (const invalid of ['invalid', await token('test-learner', { scope: 'other.scope' }), await token('test-learner', { expires: '-5m' })]) {
    const response = await request(invalid)
    assert.equal(response.status, 401)
    assert.deepEqual(response.jsonBody, { error: 'Sign in is required.' })
  }
  const response = await request(await token('test-learner'))
  assert.equal(response.status, 200)
  assert.equal(new Headers(response.headers).get('cache-control'), 'private, no-store')
  const catalog = response.jsonBody as typeof course & { access: { plan: string; lockedLessonIds: string[]; handsOnLabCount: number } }
  assert.deepEqual(catalog.lessons.map(({ id }) => id), course.lessons.map(({ id }) => id))
  assert.deepEqual(catalog.lessonGuides, {})
  assert.ok(catalog.lessons.every(lesson =>
    lesson.sections.every(section => section.text === '') &&
    lesson.example.title === '' && lesson.example.text === ''))
  assert.ok(Object.values(catalog.deviceReadyLessonTips).every(tip => tip.summary === '' && tip.tips.length === 0))
  assert.equal(catalog.access.handsOnLabCount, Object.values(course.lessonGuides).filter(guide => guide.handsOnLab).length)
  const { access } = catalog
  assert.equal(access.plan, 'open')
  assert.deepEqual(access.lockedLessonIds, [])
  assert.equal(course.lessons.length, 53)
  for (const lesson of course.lessons) {
    assert.ok(course.lessonGuides[lesson.id], lesson.id)
    assert.equal(course.learningTracks.filter(track => track.lessonIds.includes(lesson.id)).length, 1, lesson.id)
  }
  const monetize = course.learningTracks.find(track => track.id === 'monetize')
  assert.ok(monetize, 'monetize track')
  assert.ok(monetize.lessonIds.includes('salesforce-agentforce-value'))
  for (const id of monetize.lessonIds) {
    const guide = course.lessonGuides[id]
    assert.ok(guide.handsOnLab && guide.deepDive.length >= 3, `${id} depth`)
    assert.ok(guide.keyFigures && guide.keyFigures.items.length >= 3, `${id} key figures`)
    for (const { source } of guide.keyFigures.items) assert.match(source.url, /^https:\/\//, `${id} figure source`)
    for (const preset of guide.calculator?.presets ?? []) {
      assert.ok(preset.inputs.successRate >= 0 && preset.inputs.successRate <= 100, `${id} ${preset.id}`)
    }
  }
  assert.ok(course.lessonGuides['salesforce-agentforce-value'].calculator, 'Agentforce calculator')
  for (const device of ['ipad', 'iphone'] as const) {
    const focusedLessons = course.lessons.filter(lesson =>
      course.deviceReadyLessonTips[lesson.id]?.device === device &&
      course.deviceReadyLessonTips[lesson.id]?.focus)
    assert.equal(focusedLessons.length, 3, `${device} focused lesson count`)
    for (const lesson of focusedLessons) {
      const guide = course.lessonGuides[lesson.id]
      assert.ok(lesson.title.toLowerCase().includes(device), lesson.id)
      assert.ok(guide.deepDive.length >= 3, `${lesson.id} deep dive`)
      assert.ok(guide.handsOnLab, `${lesson.id} hands-on lab`)
      assert.ok(guide.guidedStudy.steps.length >= 6, `${lesson.id} guided study`)
    }
  }
})

test('lesson content is returned one lesson at a time after server-side access checks', async t => {
  const { token } = await useTestAuth(t)
  const lesson = course.lessons[0]
  const requestLesson = (accessToken?: string, lessonId = lesson.id) => call(getLesson, {
    path: `course/lessons/${lessonId}`,
    token: accessToken,
    params: { lessonId },
  })

  assert.equal((await requestLesson()).status, 401)
  const response = await requestLesson(await token('test-learner'))
  assert.equal(response.status, 200)
  assert.equal(new Headers(response.headers).get('cache-control'), 'private, no-store')
  assert.deepEqual(response.jsonBody, {
    lesson,
    guide: course.lessonGuides[lesson.id],
    deviceReadyLessonTip: course.deviceReadyLessonTips[lesson.id] ?? null,
    watermark: `Licensed learner reference ${accountIdFor('test-learner').slice(-8)}`,
  })
  assert.equal((await requestLesson(await token('test-learner'), 'not-a-lesson')).status, 404)
})
