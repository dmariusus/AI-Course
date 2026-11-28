import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import test from 'node:test'
import { jwtVerify } from 'jose'
import { getStripePaymentDetails, refundStripeCheckout } from '../src/billing/stripe.js'
import { getCoinbasePaymentDetails, refundCoinbaseCheckout } from '../src/billing/coinbase.js'

const checkoutId = '68f7a946db0529ea9b6d3a12'
const uuid = '550e8400-e29b-41d4-a716-446655440000'
const refundId = '68f7a946db0529ea9b6d3a13'
const keys = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const credentials = { keyId: 'test-key', keySecret: keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() }

function stripeResponse(path: string): unknown {
  if (path === '/v1/checkout/sessions/cs_test_123') return {
    id: 'cs_test_123', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_123', customer: 'cus_123',
  }
  if (path === '/v1/payment_intents/pi_123') return { id: 'pi_123', status: 'succeeded', latest_charge: 'ch_123' }
  if (path === '/v1/charges/ch_123') return {
    id: 'ch_123', payment_intent: 'pi_123', status: 'succeeded', paid: true, captured: true,
    amount_captured: 1200, amount_refunded: 0, currency: 'usd', created: 1700000000,
  }
  throw new Error(`Unexpected mock path ${path}`)
}

test('Stripe retrieves a charge and retries the same full refund without treating pending as success', async t => {
  const posts: string[] = []
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    assert.equal(url.host, 'api.stripe.com')
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer test-secret')
    if (url.pathname !== '/v1/refunds') return Response.json(stripeResponse(url.pathname))
    const headers = new Headers(init?.headers)
    assert.equal(headers.get('idempotency-key'), 'durable-key')
    const form = new URLSearchParams(String(init?.body))
    assert.equal(form.get('charge'), 'ch_123')
    assert.equal(form.get('amount'), '1200')
    posts.push(String(init?.body))
    return Response.json({ id: 're_123', charge: 'ch_123', amount: 1200, status: 'pending' })
  })
  const payment = await getStripePaymentDetails('test-secret', 'cs_test_123')
  assert.equal(payment.paymentStatus, 'paid')
  assert.equal(payment.paidAt, null)
  assert.equal(payment.chargeCreatedAt, '2023-11-14T22:13:20.000Z')
  assert.equal(payment.chargeId, 'ch_123')
  assert.deepEqual(await refundStripeCheckout('test-secret', 'cs_test_123', 'durable-key'), { refundId: 're_123', status: 'pending' })
  assert.deepEqual(await refundStripeCheckout('test-secret', 'cs_test_123', 'durable-key'), { refundId: 're_123', status: 'pending' })
  assert.deepEqual(posts, ['charge=ch_123&amount=1200', 'charge=ch_123&amount=1200'])
})

test('Stripe subscription uses only the checkout invoice payment and its paid timestamp', async t => {
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const url = new URL(String(input))
    if (url.pathname === '/v1/checkout/sessions/cs_test_123') return Response.json({
      id: 'cs_test_123', mode: 'subscription', payment_status: 'paid', invoice: 'in_123', subscription: 'sub_123',
    })
    if (url.pathname === '/v1/invoices/in_123') return Response.json({ id: 'in_123', status: 'paid' })
    if (url.pathname === '/v1/invoice_payments') {
      assert.equal(url.searchParams.get('invoice'), 'in_123')
      return Response.json({ has_more: false, data: [{
        invoice: 'in_123', status: 'paid', payment: { type: 'payment_intent', payment_intent: 'pi_123' },
        status_transitions: { paid_at: 1700000100 },
      }] })
    }
    return Response.json(stripeResponse(url.pathname))
  })
  const payment = await getStripePaymentDetails('test-secret', 'cs_test_123')
  assert.equal(payment.invoiceId, 'in_123')
  assert.equal(payment.subscriptionId, 'sub_123')
  assert.equal(payment.paidAt, '2023-11-14T22:15:00.000Z')
  assert.equal(payment.paymentIntentId, 'pi_123')
})

test('Stripe fails closed for unpaid, ambiguous, malformed, and provider error responses', async t => {
  let scenario = 'unpaid'
  let posts = 0
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    if (init?.method === 'POST') posts++
    if (scenario === 'error') return Response.json({ message: 'do not expose secret' }, { status: 503 })
    if (url.pathname === '/v1/checkout/sessions/cs_test_123') {
      return Response.json({ id: 'cs_test_123', mode: scenario === 'ambiguous' ? 'subscription' : 'payment',
        payment_status: scenario === 'unpaid' ? 'unpaid' : 'paid', invoice: 'in_123', payment_intent: 'pi_123' })
    }
    if (url.pathname === '/v1/invoices/in_123') return Response.json({ id: 'in_123', status: 'paid' })
    if (url.pathname === '/v1/invoice_payments') return Response.json({ has_more: true, data: [] })
    if (url.pathname === '/v1/charges/ch_123') return Response.json({ ...stripeResponse(url.pathname) as object, amount_captured: -1 })
    return Response.json(stripeResponse(url.pathname))
  })
  assert.equal((await getStripePaymentDetails('test-secret', 'cs_test_123')).paymentStatus, 'unpaid')
  await assert.rejects(refundStripeCheckout('test-secret', 'cs_test_123', 'key'), /not refundable/)
  scenario = 'ambiguous'
  await assert.rejects(getStripePaymentDetails('test-secret', 'cs_test_123'), /exactly one/)
  scenario = 'malformed'
  await assert.rejects(getStripePaymentDetails('test-secret', 'cs_test_123'), /invalid or uncaptured/)
  scenario = 'error'
  await assert.rejects(getStripePaymentDetails('test-secret', 'cs_test_123'), { message: 'Stripe request failed with status 503.' })
  await assert.rejects(getStripePaymentDetails('test-secret', '../bad'), /Invalid Stripe/)
  assert.equal(posts, 0)
})

test('Coinbase uses signed exact paths, settlement USDC, a stable UUID, and reports pending', async t => {
  let calls = 0
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    const method = init?.method ?? 'GET'
    assert.equal(url.host, 'business.coinbase.com')
    const token = new Headers(init?.headers).get('authorization')?.replace(/^Bearer /, '') ?? ''
    const { payload } = await jwtVerify(token, keys.publicKey, { issuer: 'cdp', subject: 'test-key' })
    assert.equal(payload.uri, `${method} business.coinbase.com${url.pathname}`)
    if (method === 'GET') return Response.json({
      id: checkoutId, uuid, status: 'COMPLETED', updatedAt: '2024-03-20T10:30:00Z',
      amount: '100.00', currency: 'USD', settlement: { totalAmount: '99.75', currency: 'USDC' },
      transactionHash: '0xabc',
    })
    assert.equal(url.pathname, `/api/v1/checkouts/${checkoutId}/refund`)
    assert.equal(new Headers(init?.headers).get('x-idempotency-key'), uuid)
    assert.deepEqual(JSON.parse(String(init?.body)), { amount: '99.75', currency: 'USDC' })
    calls++
    return Response.json({ checkout: { id: checkoutId }, refund: {
      id: refundId, checkoutId, amount: '99.75', currency: 'USDC', status: 'PENDING',
    } })
  })
  const payment = await getCoinbasePaymentDetails(credentials, uuid)
  assert.equal(payment.checkoutId, checkoutId)
  assert.equal(payment.paidAt, null)
  assert.equal(payment.lastUpdatedAt, '2024-03-20T10:30:00.000Z')
  assert.equal(payment.amountUsdc, '99.75')
  assert.deepEqual(await refundCoinbaseCheckout(credentials, uuid, uuid), { refundId, status: 'PENDING' })
  assert.deepEqual(await refundCoinbaseCheckout(credentials, uuid, uuid), { refundId, status: 'PENDING' })
  assert.equal(calls, 2)
})

test('Coinbase fails closed on pending payment, precision, invalid IDs, and mismatched refund', async t => {
  let status = 'PROCESSING'
  let amount = '1.00'
  let posts = 0
  t.mock.method(globalThis, 'fetch', async (_input: string | URL | Request, init?: RequestInit) => {
    if (init?.method === 'POST') {
      posts++
      return Response.json({ checkout: { id: checkoutId }, refund: {
        id: refundId, checkoutId: '68f7a946db0529ea9b6d3a99', amount: '1.00', currency: 'USDC', status: 'COMPLETED',
      } })
    }
    return Response.json({ id: checkoutId, status, settlement: { totalAmount: amount, currency: 'USDC' } })
  })
  await assert.rejects(refundCoinbaseCheckout(credentials, checkoutId, uuid), /not refundable/)
  status = 'COMPLETED'
  amount = '1.001'
  await assert.rejects(refundCoinbaseCheckout(credentials, checkoutId, uuid), /not refundable/)
  await assert.rejects(refundCoinbaseCheckout(credentials, '../bad', uuid), /Invalid Coinbase checkout/)
  await assert.rejects(refundCoinbaseCheckout(credentials, checkoutId, 'bad'), /Invalid Coinbase idempotency/)
  amount = '1.00'
  await assert.rejects(refundCoinbaseCheckout(credentials, checkoutId, uuid), /invalid refund/)
  assert.equal(posts, 1)
})

test('refund outcomes remain explicit and prior partial refunds request the original amount', async t => {
  let stripeStatus = 'requires_action'
  let coinbaseStatus = 'FAILED'
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    if (url.host === 'api.stripe.com') {
      if (url.pathname === '/v1/refunds') {
        assert.equal(new URLSearchParams(String(init?.body)).get('amount'), '1200')
        return Response.json({ id: 're_123', charge: 'ch_123', amount: 1200, status: stripeStatus })
      }
      if (url.pathname === '/v1/charges/ch_123') {
        return Response.json({ ...stripeResponse(url.pathname) as object, amount_refunded: 200 })
      }
      return Response.json(stripeResponse(url.pathname))
    }
    if (init?.method === 'POST') {
      assert.equal(JSON.parse(String(init.body)).amount, '1.00')
      return Response.json({ checkout: { id: checkoutId }, refund: {
        id: refundId, checkoutId, amount: '1.00', currency: 'USDC', status: coinbaseStatus,
      } })
    }
    return Response.json({ id: checkoutId, status: 'PARTIALLY_REFUNDED', settlement: { totalAmount: '1.00', currency: 'USDC' } })
  })
  assert.equal((await refundStripeCheckout('test-secret', 'cs_test_123', 'key')).status, 'requires_action')
  stripeStatus = 'failed'
  assert.equal((await refundStripeCheckout('test-secret', 'cs_test_123', 'key')).status, 'failed')
  assert.equal((await refundCoinbaseCheckout(credentials, checkoutId, uuid)).status, 'FAILED')
  coinbaseStatus = 'COMPLETED'
  assert.equal((await refundCoinbaseCheckout(credentials, checkoutId, uuid)).status, 'COMPLETED')
})

test('network errors do not expose provider error messages or secrets', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('test-secret') })
  await assert.rejects(getStripePaymentDetails('test-secret', 'cs_test_123'),
    { message: 'Stripe request failed; its outcome may be unknown.' })
  await assert.rejects(getCoinbasePaymentDetails(credentials, checkoutId),
    { message: 'Coinbase request failed; its outcome may be unknown.' })
})

test('Stripe retries an unknown refund outcome with the same key and amount', async t => {
  const requests: { key: string | null; body: string }[] = []
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    if (url.pathname !== '/v1/refunds') return Response.json(stripeResponse(url.pathname))
    requests.push({ key: new Headers(init?.headers).get('idempotency-key'), body: String(init?.body) })
    if (requests.length === 1) throw new Error('connection lost after submission')
    return Response.json({ id: 're_123', charge: 'ch_123', amount: 1200, status: 'succeeded' })
  })
  await assert.rejects(refundStripeCheckout('test-secret', 'cs_test_123', uuid), /outcome may be unknown/)
  assert.deepEqual(await refundStripeCheckout('test-secret', 'cs_test_123', uuid), { refundId: 're_123', status: 'succeeded' })
  assert.deepEqual(requests, [
    { key: uuid, body: 'charge=ch_123&amount=1200' },
    { key: uuid, body: 'charge=ch_123&amount=1200' },
  ])
})

test('Coinbase retries an unknown refund outcome with the same key and amount', async t => {
  const requests: { key: string | null; body: string }[] = []
  t.mock.method(globalThis, 'fetch', async (_input: string | URL | Request, init?: RequestInit) => {
    if (init?.method !== 'POST') return Response.json({
      id: checkoutId, status: 'COMPLETED', settlement: { totalAmount: '1.00', currency: 'USDC' },
    })
    requests.push({ key: new Headers(init.headers).get('x-idempotency-key'), body: String(init.body) })
    if (requests.length === 1) throw new Error('connection lost after submission')
    return Response.json({ checkout: { id: checkoutId }, refund: {
      id: refundId, checkoutId, amount: '1.00', currency: 'USDC', status: 'COMPLETED',
    } })
  })
  await assert.rejects(refundCoinbaseCheckout(credentials, checkoutId, uuid), /outcome may be unknown/)
  assert.deepEqual(await refundCoinbaseCheckout(credentials, checkoutId, uuid), { refundId, status: 'COMPLETED' })
  assert.deepEqual(requests, [
    { key: uuid, body: '{"amount":"1.00","currency":"USDC"}' },
    { key: uuid, body: '{"amount":"1.00","currency":"USDC"}' },
  ])
})
