import assert from 'node:assert/strict'
import test from 'node:test'
import { applyLessonUpdate, mergeCompletedLessons, parseCompletedLessons, parseLessonUpdate } from '../src/progress.js'

test('lesson updates require a well-formed identifier and boolean state', () => {
  assert.deepEqual(parseLessonUpdate({ lessonId: 'what-ai-is', completed: true }), {
    lessonId: 'what-ai-is',
    completed: true,
  })
  assert.equal(parseLessonUpdate({ lessonId: '../other-user', completed: true }), null)
  assert.equal(parseLessonUpdate({ lessonId: 'what-ai-is', completed: 'true' }), null)
})

test('imports reject malformed or oversized completion lists', () => {
  assert.deepEqual(parseCompletedLessons(['one', 'two', 'one']), ['one', 'two'])
  assert.equal(parseCompletedLessons(['lesson/unknown']), null)
  assert.equal(parseCompletedLessons(Array.from({ length: 129 }, (_, index) => `lesson-${index}`)), null)
})

test('updates and imports preserve idempotent progress changes', () => {
  const completed = applyLessonUpdate(['a', 'b'], { lessonId: 'b', completed: false })
  assert.deepEqual(completed, ['a'])
  assert.deepEqual(mergeCompletedLessons(completed, ['c', 'a']), ['a', 'c'])
})
