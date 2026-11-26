import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import test from 'node:test'
import { decodeProtectedHeader, jwtVerify } from 'jose'
import { createAccessHandlers } from '../src/accessHandlers.js'
import { createCoinbaseToken } from '../src/billing/coinbase.js'
import { course } from '../src/course/course.js'
import type { CourseWithAccess } from '../src/course/access.js'
import { accountIdFor, call, createMemoryAccessStore, setEnv, signCoinbasePayload, signStripePayload, useTestAuth } from './helpers.js'

const freeLessonIds = new Set(course.learningTracks.find(track => track.id === 'foundations')!.lessonIds)
const lockedLesson = course.lessons.find(lesson => !freeLessonIds.has(lesson.id))!

function paidSetup(settings = {}) {
  const store = createMemoryAccessStore({ accessMode: 'paid', ...settings })
  return { store, handlers: createAccessHandlers(store) }
}

async function readCourse(handlers: ReturnType<typeof createAccessHandlers>, token: string) {
  const response = await call(handlers.getCourse, { path: 'course', token })
  assert.equal(response.status, 200)
  return response.jsonBody as CourseWithAccess
}

test('free learners get outlines only and cannot fetch locked lesson content', async t => {
  const { token } = await useTestAuth(t)
  const { handlers } = paidSetup()
  const learnerToken = await token('free-learner')
  const body = await readCourse(handlers, learnerToken)

  assert.equal(body.access.plan, 'free')
  assert.equal(body.access.accountId, accountIdFor('free-learner'))
  assert.deepEqual(body.access.pricing.checkoutProviders, [])
  assert.deepEqual(new Set(body.access.lockedLessonIds), new Set(course.lessons.filter(lesson => !freeLessonIds.has(lesson.id)).map(lesson => lesson.id)))
  assert.equal(body.lessons.length, course.lessons.length)
  for (const lesson of body.lessons) {
    assert.ok(lesson.sections.every(section => section.text === ''), lesson.id)
    assert.deepEqual(lesson.example, { title: '', text: '' })
    assert.equal(body.lessonGuides[lesson.id], undefined, lesson.id)
    const tip = body.deviceReadyLessonTips[lesson.id]
    if (tip) assert.ok(tip.summary === '' && tip.tips.length === 0, lesson.id)
  }
  assert.deepEqual(body.lessonGuides, {})
  const serialized = JSON.stringify(body)
  assert.ok(!serialized.includes(lockedLesson.sections[0].text))
  assert.ok(!serialized.includes(course.lessonGuides[lockedLesson.id].deepDive[0].paragraphs[0]))
  assert.ok(!serialized.includes(course.lessons[0].sections[0].text))

  const freeLessonId = course.learningTracks.find(track => track.id === 'foundations')!.lessonIds[0]
  const freeResponse = await call(handlers.getLesson, {
    path: `course/lessons/${freeLessonId}`, token: learnerToken, params: { lessonId: freeLessonId },
  })
  assert.equal(freeResponse.status, 200)
  assert.deepEqual((freeResponse.jsonBody as { lesson: unknown }).lesson, course.lessons.find(lesson => lesson.id === freeLessonId))
  assert.equal((freeResponse.jsonBody as { watermark: string }).watermark, `Licensed learner reference ${accountIdFor('free-learner').slice(-8)}`)

  const lockedResponse = await call(handlers.getLesson, {
    path: `course/lessons/${lockedLesson.id}`, token: learnerToken, params: { lessonId: lockedLesson.id },
  })
  assert.equal(lockedResponse.status, 403)
  assert.deepEqual(lockedResponse.jsonBody, { error: 'This lesson requires full course access.' })
})

test('members, administrators, and open mode receive every lesson; expiry and revocation relock', async t => {
  const { token } = await useTestAuth(t)
  const { store, handlers } = paidSetup()
  const adminToken = await token('course-admin', { roles: ['Course.Admin'] })
  const memberId = accountIdFor('member')

  const admin = await readCourse(handlers, adminToken)
  assert.equal(admin.access.isAdmin, true)
  assert.deepEqual(admin.access.lockedLessonIds, [])

  const granted = await call(handlers.grantMember, {
    path: `manage/members/${memberId}`, method: 'PUT', token: adminToken,
    params: { accountId: memberId }, body: { note: 'Workshop seat', expiresAt: '' },
  })
  assert.equal(granted.status, 200)
  const member = await readCourse(handlers, await token('member'))
  assert.equal(member.access.plan, 'paid')
  assert.deepEqual(member.access.membership, { source: 'admin', expiresAt: null })
  assert.deepEqual(member.lessonGuides, {})
  assert.ok(member.lessons.every(lesson => lesson.sections.every(section => section.text === '')))
  const paidContent = await call(handlers.getLesson, {
    path: `course/lessons/${lockedLesson.id}`, token: await token('member'), params: { lessonId: lockedLesson.id },
  })
  assert.equal(paidContent.status, 200)
  assert.deepEqual((paidContent.jsonBody as { lesson: unknown }).lesson, lockedLesson)

  store.members.set(memberId, { ...store.members.get(memberId)!, expiresAt: new Date(Date.now() - 1000).toISOString() })
  assert.equal((await readCourse(handlers, await token('member'))).access.plan, 'free')
  const memberToken = await token('member')
  assert.equal((await call(handlers.getLesson, {
    path: `course/lessons/${lockedLesson.id}`, token: memberToken, params: { lessonId: lockedLesson.id },
  })).status, 403)

  store.members.set(memberId, { ...store.members.get(memberId)!, expiresAt: null })
  const revoked = await call(handlers.revokeMember, {
    path: `manage/members/${memberId}`, method: 'DELETE', token: adminToken, params: { accountId: memberId },
  })
  assert.equal(revoked.status, 200)
  assert.equal((await readCourse(handlers, await token('member'))).access.plan, 'free')
  assert.equal((await call(handlers.getLesson, {
    path: `course/lessons/${lockedLesson.id}`, token: memberToken, params: { lessonId: lockedLesson.id },
  })).status, 403)

  setEnv(t, { COURSE_ADMIN_ACCOUNT_IDS: `other, ${accountIdFor('bootstrap-admin')}` })
  assert.equal((await readCourse(handlers, await token('bootstrap-admin'))).access.isAdmin, true)

  store.settings = { ...store.settings, accessMode: 'open' }
  assert.equal((await readCourse(handlers, await token('free-learner'))).access.plan, 'open')
})

test('only administrators can view or change pricing and members', async t => {
  const { token } = await useTestAuth(t)
  const { store, handlers } = paidSetup()
  const learnerToken = await token('learner', { roles: ['Some.Other.Role'] })
  const memberId = accountIdFor('member')
  const attempts = [
    { handler: handlers.getPricing, path: 'manage/pricing' },
    { handler: handlers.updatePricing, path: 'manage/pricing', method: 'PUT', body: { ...store.settings, unitAmount: 100 } },
    { handler: handlers.listMembers, path: 'manage/members' },
    { handler: handlers.grantMember, path: `manage/members/${memberId}`, method: 'PUT', params: { accountId: memberId }, body: {} },
    { handler: handlers.revokeMember, path: `manage/members/${memberId}`, method: 'DELETE', params: { accountId: memberId } },
  ]
  for (const { handler, ...options } of attempts) {
    assert.equal((await call(handler, options)).status, 401, options.path)
    const response = await call(handler, { ...options, token: learnerToken })
    assert.equal(response.status, 403, options.path)
  }
  assert.equal(store.settings.unitAmount, 4900)
  assert.equal(store.members.size, 0)
})

test('administrators set a validated price that learners see', async t => {
  const { token } = await useTestAuth(t)
  const { store, handlers } = paidSetup()
  const adminToken = await token('course-admin', { roles: ['Course.Admin'] })
  const valid = {
    productName: '  Team plan  ', unitAmount: 1900, currency: 'eur', interval: 'month',
    accessMode: 'paid', freeTrackIds: ['foundations', 'prompting'],
  }
  const invalid = [
    { ...valid, unitAmount: 10 },
    { ...valid, unitAmount: 19.5 },
    { ...valid, currency: 'xyz' },
    { ...valid, interval: 'week' },
    { ...valid, accessMode: 'closed' },
    { ...valid, productName: ' ' },
    { ...valid, freeTrackIds: ['not-a-track'] },
    'not json',
  ]
  for (const body of invalid) {
    const response = await call(handlers.updatePricing, { path: 'manage/pricing', method: 'PUT', token: adminToken, body })
    assert.equal(response.status, 400, JSON.stringify(body))
  }
  assert.equal(store.settings.unitAmount, 4900)

  const saved = await call(handlers.updatePricing, { path: 'manage/pricing', method: 'PUT', token: adminToken, body: valid })
  assert.equal(saved.status, 200)
  const view = await call(handlers.getPricing, { path: 'manage/pricing', token: adminToken })
  assert.deepEqual((view.jsonBody as { settings: unknown }).settings, { ...valid, productName: 'Team plan', updatedAt: store.settings.updatedAt })

  const learner = await readCourse(handlers, await token('learner'))
  assert.deepEqual(learner.access.pricing, { productName: 'Team plan', unitAmount: 1900, currency: 'eur', interval: 'month', checkoutProviders: [], storeProductIds: {} })
  const promptingLesson = course.learningTracks.find(track => track.id === 'prompting')!.lessonIds[0]
  assert.ok(!learner.access.lockedLessonIds.includes(promptingLesson))

  const badId = await call(handlers.grantMember, { path: 'manage/members/abc', method: 'PUT', token: adminToken, params: { accountId: 'abc' }, body: {} })
  assert.equal(badId.status, 400)
  const memberId = accountIdFor('member')
  const pastExpiry = await call(handlers.grantMember, {
    path: `manage/members/${memberId}`, method: 'PUT', token: adminToken, params: { accountId: memberId }, body: { expiresAt: '2001-01-01' },
  })
  assert.equal(pastExpiry.status, 400)
  const missing = await call(handlers.revokeMember, { path: `manage/members/${memberId}`, method: 'DELETE', token: adminToken, params: { accountId: memberId } })
  assert.equal(missing.status, 404)
})

test('checkout creates a Stripe session for the configured price and only when it is useful', async t => {
  let stripeRequest: { url: string; init?: RequestInit } | undefined
  const { token } = await useTestAuth(t, (url, init) => {
    if (url !== 'https://api.stripe.com/v1/checkout/sessions') return undefined
    stripeRequest = { url, init }
    return Response.json({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' })
  })
  const { store, handlers } = paidSetup({ unitAmount: 1500, currency: 'gbp', interval: 'month', productName: 'Monthly access' })
  const learnerToken = await token('learner')
  const checkout = (body?: unknown) => call(handlers.startCheckout, { path: 'billing/checkout', method: 'POST', token: learnerToken, body })

  assert.equal((await checkout()).status, 503)
  setEnv(t, { STRIPE_SECRET_KEY: 'sk_test_example', STRIPE_WEBHOOK_SECRET: 'whsec_example', WEB_ORIGIN: 'https://course.example/' })
  assert.deepEqual((await readCourse(handlers, learnerToken)).access.pricing.checkoutProviders, ['stripe'])
  assert.equal((await checkout({ lessonId: '../elsewhere' })).status, 400)
  assert.equal((await checkout({ provider: 'paypal' })).status, 400)
  assert.equal((await checkout({ provider: 'coinbase' })).status, 503)

  const response = await checkout({ lessonId: lockedLesson.id })
  assert.equal(response.status, 200)
  assert.deepEqual(response.jsonBody, { url: 'https://checkout.stripe.com/c/pay/cs_test_1' })
  assert.equal(new Headers(stripeRequest?.init?.headers).get('authorization'), 'Bearer sk_test_example')
  const form = new URLSearchParams(String(stripeRequest?.init?.body))
  assert.equal(form.get('mode'), 'subscription')
  assert.equal(form.get('client_reference_id'), accountIdFor('learner'))
  assert.equal(form.get('subscription_data[metadata][accountId]'), accountIdFor('learner'))
  assert.equal(form.get('line_items[0][price_data][currency]'), 'gbp')
  assert.equal(form.get('line_items[0][price_data][unit_amount]'), '1500')
  assert.equal(form.get('line_items[0][price_data][recurring][interval]'), 'month')
  assert.equal(form.get('line_items[0][price_data][product_data][name]'), 'Monthly access')
  assert.equal(form.get('success_url'), `https://course.example/?checkout=success#lesson/${lockedLesson.id}`)

  await store.grantMembership(accountIdFor('learner'), { note: '', expiresAt: null }, 'admin')
  assert.equal((await checkout()).status, 409)
  store.settings = { ...store.settings, accessMode: 'open' }
  assert.equal((await checkout()).status, 409)
})

test('Stripe webhooks grant or end access only with a valid signature', async t => {
  await useTestAuth(t)
  const secret = 'whsec_example'
  setEnv(t, { STRIPE_WEBHOOK_SECRET: secret })
  const { store, handlers } = paidSetup()
  const accountId = accountIdFor('buyer')
  const send = (event: unknown, signature?: (payload: string) => string) => {
    const payload = JSON.stringify(event)
    return call(handlers.stripeWebhook, {
      path: 'billing/webhook', method: 'POST', body: payload,
      headers: { 'stripe-signature': (signature ?? (value => signStripePayload(value, secret)))(payload) },
    })
  }
  const completed = {
    type: 'checkout.session.completed',
    data: { object: { id: 'cs_1', payment_status: 'paid', client_reference_id: accountId, customer: 'cus_1', subscription: 'sub_1' } },
  }

  assert.equal((await send(completed, payload => signStripePayload(payload, 'whsec_wrong'))).status, 400)
  assert.equal((await send(completed, payload => signStripePayload(payload, secret, Math.floor(Date.now() / 1000) - 600))).status, 400)
  assert.equal((await send(completed, () => '')).status, 400)
  assert.equal(store.members.size, 0)

  assert.equal((await send({ ...completed, data: { object: { ...completed.data.object, payment_status: 'unpaid' } } })).status, 200)
  assert.equal(store.members.size, 0)

  assert.equal((await send(completed)).status, 200)
  assert.equal(store.members.get(accountId)?.status, 'active')
  assert.equal(store.members.get(accountId)?.source, 'stripe')

  const subscription = (type: string, status: string, id = 'sub_1') => ({ type, data: { object: { id, status, metadata: { accountId } } } })
  await send(subscription('customer.subscription.updated', 'canceled', 'sub_other'))
  assert.equal(store.members.get(accountId)?.status, 'active')
  await send(subscription('customer.subscription.deleted', 'canceled'))
  assert.equal(store.members.get(accountId)?.status, 'inactive')
  await send(subscription('customer.subscription.updated', 'active'))
  assert.equal(store.members.get(accountId)?.status, 'active')
})

const coinbaseKeyId = 'organizations/org-1/apiKeys/key-1'
const coinbaseEcKey = generateKeyPairSync('ec', { namedCurve: 'P-256' })
// Environment variables usually hold the PEM on one line with literal \n separators.
const coinbaseEcSecret = String(coinbaseEcKey.privateKey.export({ type: 'sec1', format: 'pem' })).replace(/\n/g, '\\n')

test('Coinbase API tokens are signed with ECDSA or Ed25519 secret keys for one request', async () => {
  const edKey = generateKeyPairSync('ed25519')
  const jwk = edKey.privateKey.export({ format: 'jwk' })
  const edSecret = Buffer.concat([Buffer.from(jwk.d!, 'base64url'), Buffer.from(jwk.x!, 'base64url')]).toString('base64')
  const now = Date.now()

  for (const [secret, publicKey, alg] of [[coinbaseEcSecret, coinbaseEcKey.publicKey, 'ES256'], [edSecret, edKey.publicKey, 'EdDSA']] as const) {
    const token = await createCoinbaseToken({ keyId: coinbaseKeyId, keySecret: secret }, 'POST', '/api/v1/checkouts', now)
    const { payload, protectedHeader } = await jwtVerify(token, publicKey, { issuer: 'cdp', subject: coinbaseKeyId, currentDate: new Date(now) })
    assert.equal(protectedHeader.alg, alg)
    assert.equal(protectedHeader.kid, coinbaseKeyId)
    assert.match(String(protectedHeader.nonce), /^[0-9a-f]{32}$/)
    assert.equal(payload.uri, 'POST business.coinbase.com/api/v1/checkouts')
    assert.deepEqual(payload.uris, ['POST business.coinbase.com/api/v1/checkouts'])
    assert.equal(payload.exp! - payload.iat!, 120)
  }

  const p384 = String(generateKeyPairSync('ec', { namedCurve: 'P-384' }).privateKey.export({ type: 'pkcs8', format: 'pem' }))
  await assert.rejects(createCoinbaseToken({ keyId: coinbaseKeyId, keySecret: p384 }, 'POST', '/api/v1/checkouts'))
  await assert.rejects(createCoinbaseToken({ keyId: coinbaseKeyId, keySecret: 'not-a-key' }, 'POST', '/api/v1/checkouts'))
})

test('Coinbase checkout works without Stripe and charges the configured price in crypto', async t => {
  let coinbaseRequest: RequestInit | undefined
  const { token } = await useTestAuth(t, (url, init) => {
    if (url !== 'https://business.coinbase.com/api/v1/checkouts') return undefined
    coinbaseRequest = init
    return Response.json({ id: '68f7a946db0529ea9b6d3a12', url: 'https://payments.coinbase.com/payment-links/pl_01', status: 'ACTIVE' }, { status: 201 })
  })
  const { handlers } = paidSetup({ unitAmount: 1500, currency: 'gbp', interval: 'month', productName: 'Monthly access' })
  const learnerToken = await token('learner')
  const checkout = (body?: unknown) => call(handlers.startCheckout, { path: 'billing/checkout', method: 'POST', token: learnerToken, body })
  setEnv(t, {
    COINBASE_API_KEY_ID: coinbaseKeyId,
    COINBASE_API_KEY_SECRET: coinbaseEcSecret,
    COINBASE_WEBHOOK_SECRET: 'coinbase-secret',
    WEB_ORIGIN: 'https://course.example',
  })

  assert.deepEqual((await readCourse(handlers, learnerToken)).access.pricing.checkoutProviders, ['coinbase'])
  assert.equal((await checkout({ provider: 'stripe' })).status, 503)
  const response = await checkout({ lessonId: lockedLesson.id })
  assert.equal(response.status, 200)
  assert.deepEqual(response.jsonBody, { url: 'https://payments.coinbase.com/payment-links/pl_01' })

  const headers = new Headers(coinbaseRequest?.headers)
  const bearer = headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  assert.equal(decodeProtectedHeader(bearer).kid, coinbaseKeyId)
  await jwtVerify(bearer, coinbaseEcKey.publicKey, { issuer: 'cdp' })
  assert.match(headers.get('x-idempotency-key') ?? '', /^[0-9a-f-]{36}$/)
  assert.deepEqual(JSON.parse(String(coinbaseRequest?.body)), {
    amount: '15.00',
    currency: 'GBP',
    description: 'Monthly access — 1 month of access',
    metadata: { accountId: accountIdFor('learner'), interval: 'month' },
    successRedirectUrl: `https://course.example/?checkout=success#lesson/${lockedLesson.id}`,
    failRedirectUrl: `https://course.example/?checkout=cancelled#lesson/${lockedLesson.id}`,
  })

  // Coinbase rejects plain-http redirects, so local development relies on Coinbase's own receipt page.
  setEnv(t, { WEB_ORIGIN: 'http://localhost:5173', STRIPE_SECRET_KEY: 'sk_test_example', STRIPE_WEBHOOK_SECRET: 'whsec_example' })
  assert.deepEqual((await readCourse(handlers, learnerToken)).access.pricing.checkoutProviders, ['stripe', 'coinbase'])
  assert.equal((await checkout({ provider: 'coinbase' })).status, 200)
  const local = JSON.parse(String(coinbaseRequest?.body)) as Record<string, unknown>
  assert.equal(local.successRedirectUrl, undefined)
  assert.equal(local.failRedirectUrl, undefined)
})

test('Coinbase webhooks grant one paid period and end it on refund, only with a valid signature', async t => {
  await useTestAuth(t)
  const secret = 'coinbase-webhook-secret'
  setEnv(t, { COINBASE_WEBHOOK_SECRET: secret })
  const { store, handlers } = paidSetup({ interval: 'month' })
  const accountId = accountIdFor('crypto-buyer')
  const signedHeaders = { 'content-type': 'application/json', 'x-hook0-id': 'evt-1' }
  const send = (event: unknown, signature?: (payload: string) => string) => {
    const payload = JSON.stringify(event)
    return call(handlers.coinbaseWebhook, {
      path: 'billing/coinbase-webhook', method: 'POST', body: payload,
      headers: { ...signedHeaders, 'x-webhook-signature': (signature ?? (value => signCoinbasePayload(value, secret, signedHeaders)))(payload) },
    })
  }
  const paid = {
    id: '68f7a946db0529ea9b6d3a12',
    eventType: 'checkout.payment.success',
    status: 'COMPLETED',
    amount: '15.00',
    currency: 'USDC',
    metadata: { accountId, interval: 'month' },
    updatedAt: '2026-01-31T10:00:00Z',
  }

  assert.equal((await send(paid, payload => signCoinbasePayload(payload, 'wrong-secret', signedHeaders))).status, 400)
  assert.equal((await send(paid, payload => signCoinbasePayload(payload, secret, signedHeaders, Math.floor(Date.now() / 1000) - 600))).status, 400)
  assert.equal((await send(paid, payload => signCoinbasePayload(payload, secret, { ...signedHeaders, 'x-hook0-id': 'evt-forged' }))).status, 400)
  assert.equal((await send(paid, () => '')).status, 400)
  assert.equal(store.members.size, 0)

  for (const ignored of [
    { ...paid, eventType: 'checkout.payment.failed', status: 'FAILED' },
    { ...paid, eventType: 'checkout.payment.expired', status: 'EXPIRED' },
    { ...paid, metadata: { interval: 'month' } },
    { ...paid, metadata: { accountId, interval: 'weekly' } },
  ]) {
    assert.equal((await send(ignored)).status, 200)
  }
  assert.equal(store.members.size, 0)

  assert.equal((await send(paid)).status, 200)
  const member = store.members.get(accountId)
  assert.equal(member?.status, 'active')
  assert.equal(member?.source, 'coinbase')
  assert.equal(member?.coinbaseCheckoutId, paid.id)
  // January 31 plus one month is clamped to the last day of February.
  assert.equal(member?.expiresAt, '2026-02-28T10:00:00.000Z')

  await send({ ...paid, id: 'other-checkout', eventType: 'checkout.refund.success', status: 'REFUNDED' })
  assert.equal(store.members.get(accountId)?.status, 'active')
  await send({ ...paid, eventType: 'checkout.refund.success', status: 'REFUNDED' })
  assert.equal(store.members.get(accountId)?.status, 'inactive')
  await send(paid)
  assert.equal(store.members.get(accountId)?.status, 'inactive', 'a redelivered payment must not undo the refund')
})
