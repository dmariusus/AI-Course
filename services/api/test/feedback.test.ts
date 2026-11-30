import assert from 'node:assert/strict'
import test from 'node:test'
import { createFeedbackHandler, createRateLimiter, maxFeedbackLength, parseFeedback, type FeedbackEmail } from '../src/feedback.js'
import { authenticated } from '../src/http.js'
import { call, useTestAuth } from './helpers.js'

test('feedback requires a bounded message and an optional valid reply email', () => {
  assert.deepEqual(parseFeedback({ message: '  Great course  ' }), { message: 'Great course', replyTo: null })
  assert.deepEqual(parseFeedback({ message: 'Hi', replyTo: 'me@example.com' }), { message: 'Hi', replyTo: 'me@example.com' })
  assert.equal(parseFeedback({ message: '   ' }), null)
  assert.equal(parseFeedback({ message: 'x'.repeat(maxFeedbackLength + 1) }), null)
  assert.equal(parseFeedback({ message: 'Hi', replyTo: 'not-an-email' }), null)
  assert.equal(parseFeedback({ message: 'Hi', replyTo: 'a@b.com\nBcc: x@y.com' }), null)
})

test('rate limiter allows a fixed number of messages per window', () => {
  let now = 0
  const allow = createRateLimiter({ count: 2, windowMs: 1000 }, () => now)
  assert.equal(allow('a'), true)
  assert.equal(allow('a'), true)
  assert.equal(allow('a'), false)
  assert.equal(allow('b'), true)
  now = 1001
  assert.equal(allow('a'), true)
})

test('feedback endpoint requires sign-in and emails the message', async (t) => {
  const auth = await useTestAuth(t)
  const sent: FeedbackEmail[] = []
  const handler = authenticated(createFeedbackHandler(async email => { sent.push(email) }))

  const anonymous = await call(handler, { path: 'feedback', method: 'POST', body: { message: 'Hi' } })
  assert.equal(anonymous.status, 401)
  assert.equal(sent.length, 0)

  const response = await call(handler, {
    path: 'feedback', method: 'POST', token: await auth.token('learner'),
    body: { message: 'Loved lesson 3', replyTo: 'me@example.com' },
  })
  assert.equal(response.status, 200)
  assert.equal(sent.length, 1)
  assert.match(sent[0].text, /Loved lesson 3/)
  assert.equal(sent[0].replyTo, 'me@example.com')
})

test('feedback endpoint reports throttling and delivery failures', async (t) => {
  const auth = await useTestAuth(t)
  const token = await auth.token('learner')
  const throttled = authenticated(createFeedbackHandler(async () => {}, () => false))
  assert.equal((await call(throttled, { path: 'feedback', method: 'POST', token, body: { message: 'Hi' } })).status, 429)

  const failing = authenticated(createFeedbackHandler(async () => { throw new Error('ACS down') }))
  const response = await call(failing, { path: 'feedback', method: 'POST', token, body: { message: 'Hi' } })
  assert.equal(response.status, 502)
})
