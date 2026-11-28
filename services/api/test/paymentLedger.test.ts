import assert from 'node:assert/strict'
import test from 'node:test'
import { createPaymentLedger, type PaymentLedgerTable } from '../src/billing/paymentLedger.js'

const account = 'a'.repeat(64)
const otherAccount = 'b'.repeat(64)
const day = 86_400_000
const start = Date.parse('2026-01-01T12:00:00.000Z')
const stripe = 'cs_test_123'
const coinbase = '68f7a946db0529ea9b6d3a12'

function mockedTable() {
  const rows = new Map<string, Record<string, unknown>>()
  let version = 0
  let updates = 0
  let creates = 0
  let fail: 'get' | 'create' | 'update' | null = null
  let forceConflict = false
  let loseUpdateResponse = false
  const key = (partitionKey: string, rowKey: string) => `${partitionKey}:${rowKey}`
  const table = {
    async getEntity(partitionKey: string, rowKey: string) {
      if (fail === 'get') throw new Error('storage unavailable')
      const row = rows.get(key(partitionKey, rowKey))
      if (!row) throw { statusCode: 404 }
      return { ...row }
    },
    async createEntity(entity: { partitionKey: string; rowKey: string }) {
      if (fail === 'create') throw new Error('storage unavailable')
      const id = key(entity.partitionKey, entity.rowKey)
      if (rows.has(id)) throw { statusCode: 409 }
      rows.set(id, { ...entity, etag: String(++version) })
      creates++
    },
    async updateEntity(entity: { partitionKey: string; rowKey: string }, mode: string, options: { etag: string }) {
      if (fail === 'update') throw new Error('storage unavailable')
      assert.equal(mode, 'Replace')
      const id = key(entity.partitionKey, entity.rowKey)
      const row = rows.get(id)
      if (forceConflict || !row || row.etag !== options.etag) throw { statusCode: 412 }
      rows.set(id, { ...entity, etag: String(++version) })
      updates++
      if (loseUpdateResponse) {
        loseUpdateResponse = false
        throw new Error('update response lost')
      }
    },
    async *listEntities(options: { queryOptions?: { filter?: string } }) {
      const filter = options.queryOptions?.filter ?? ''
      const accountId = filter.match(/accountId eq '([0-9a-f]{64})'/)?.[1]
      const provider = filter.match(/provider eq '([^']+)'/)?.[1]
      const providerPaymentId = filter.match(/providerPaymentId eq '([^']+)'/)?.[1]
      for (const row of rows.values()) {
        if (row.partitionKey === 'payment-ledger' && (!accountId || row.accountId === accountId) &&
            (!provider || row.provider === provider) && (!providerPaymentId || row.providerPaymentId === providerPaymentId)) yield { ...row }
      }
    },
  } as unknown as PaymentLedgerTable
  return {
    table, rows,
    counts: () => ({ creates, updates }),
    setFailure: (value: typeof fail) => { fail = value },
    setConflict: (value: boolean) => { forceConflict = value },
    loseNextUpdateResponse: () => { loseUpdateResponse = true },
  }
}

test('checkout creation is atomic across owners and idempotent for its owner', async () => {
  const mock = mockedTable()
  const ledger = createPaymentLedger(mock.table, { now: () => start })
  const results = await Promise.all([
    ...Array.from({ length: 10 }, () => ledger.createCheckout(account, 'stripe', stripe)),
    ledger.createCheckout(otherAccount, 'stripe', stripe),
  ])
  assert.equal(results.filter(result => result.kind === 'created').length, 1)
  assert.equal(results.filter(result => result.kind === 'existing').length, 9)
  assert.equal(results.filter(result => result.kind === 'unavailable').length, 1)
  assert.equal(mock.counts().creates, 1)
  assert.equal(await ledger.getOwnedPayment(otherAccount, 'stripe', stripe), null)
  assert.equal((await ledger.getOwnedPayment(account, 'stripe', stripe))?.accountId, account)
  assert.deepEqual(await ledger.requestRefund(otherAccount, 'stripe', stripe), { kind: 'not_found' })
  assert.equal((await ledger.createCheckout(account, 'coinbase', coinbase)).kind, 'created')
  assert.equal((await ledger.createCheckout(account, 'stripe', 'cs_test_456')).kind, 'created')
  await assert.rejects(ledger.createCheckout(account, 'coinbase', '550e8400-e29b-41d4-a716-446655440000'), /Invalid provider checkout/)
  await assert.rejects(ledger.getOwnedPayment('not-authenticated', 'stripe', stripe), /Invalid account/)
})

test('verified payment confirmation is immutable and does not create missing checkouts', async () => {
  const mock = mockedTable()
  const ledger = createPaymentLedger(mock.table, { now: () => start + 10_000 })
  const paidAt = new Date(start).toISOString()
  assert.deepEqual(await ledger.confirmPaid('stripe', stripe, paidAt), { kind: 'not_found' })
  await ledger.createCheckout(account, 'stripe', stripe)
  assert.deepEqual(await ledger.requestRefund(account, 'stripe', stripe), { kind: 'unpaid' })
  const results = await Promise.all(Array.from({ length: 10 }, () => ledger.confirmPaid('stripe', stripe, paidAt)))
  assert.equal(results.filter(result => result.kind === 'confirmed').length, 1)
  assert.equal(results.filter(result => result.kind === 'existing').length, 9)
  assert.equal(mock.counts().updates, 1)
  assert.deepEqual(await ledger.confirmPaid('stripe', stripe, new Date(start + 1).toISOString()), { kind: 'timestamp_conflict' })
  assert.equal((await ledger.confirmPaid('stripe', stripe, paidAt, 'pi_test_123')).kind, 'confirmed')
  assert.equal((await ledger.findPaymentByProviderId('stripe', 'pi_test_123'))?.checkoutId, stripe)
  assert.equal(await ledger.findPaymentByProviderId('stripe', 'pi_missing'), null)
  await assert.rejects(ledger.confirmPaid('stripe', stripe, 'not-a-date'), /Invalid verified payment timestamp/)
  await assert.rejects(ledger.confirmPaid('stripe', stripe, new Date(start + 20_000).toISOString()), /Invalid verified payment timestamp/)
  assert.equal((await ledger.getOwnedPayment(account, 'stripe', stripe))?.paidAt, paidAt)
})

test('refund eligibility is strictly under 24 hours; accepted pending retries survive expiry', async () => {
  const mock = mockedTable()
  let time = start
  const ledger = createPaymentLedger(mock.table, { now: () => time })
  await ledger.createCheckout(account, 'coinbase', coinbase)
  await ledger.confirmPaid('coinbase', coinbase, new Date(start).toISOString())
  time = start + day - 1
  const first = await ledger.requestRefund(account, 'coinbase', coinbase)
  assert.equal(first.kind, 'ready')
  if (first.kind !== 'ready') throw new Error('Expected ready')
  assert.equal(first.initiated, true)
  assert.match(first.payment.idempotencyKey ?? '', /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  time = start + day + 100_000
  const retry = await ledger.requestRefund(account, 'coinbase', coinbase)
  assert.equal(retry.kind, 'ready')
  if (retry.kind !== 'ready') throw new Error('Expected ready')
  assert.equal(retry.initiated, false)
  assert.equal(retry.payment.idempotencyKey, first.payment.idempotencyKey)
  assert.equal(retry.payment.refundRequestedAt, first.payment.refundRequestedAt)

  time = start
  await ledger.createCheckout(account, 'stripe', stripe)
  await ledger.confirmPaid('stripe', stripe, new Date(start).toISOString())
  time = start + day
  assert.deepEqual(await ledger.requestRefund(account, 'stripe', stripe), { kind: 'not_eligible' })
  time = start - 1
  assert.deepEqual(await ledger.requestRefund(account, 'stripe', stripe), { kind: 'not_eligible' })
  time = start
  assert.equal((await ledger.requestRefund(account, 'stripe', stripe)).kind, 'ready')
})

test('concurrent refund attempts and outcomes retain one key and monotonic state', async () => {
  const mock = mockedTable()
  const ledger = createPaymentLedger(mock.table, { now: () => start })
  await ledger.createCheckout(account, 'stripe', stripe)
  await ledger.confirmPaid('stripe', stripe, new Date(start).toISOString())
  const results = await Promise.all(Array.from({ length: 20 }, () => ledger.requestRefund(account, 'stripe', stripe)))
  assert.ok(results.every(result => result.kind === 'ready'))
  const ready = results.filter(result => result.kind === 'ready')
  assert.equal(ready.filter(result => result.initiated).length, 1)
  const key = ready[0].payment.idempotencyKey!
  assert.ok(ready.every(result => result.payment.idempotencyKey === key))
  assert.equal(mock.counts().updates, 2)

  assert.deepEqual(await ledger.recordRefundOutcome(account, 'stripe', stripe, {
    idempotencyKey: '550e8400-e29b-41d4-a716-446655440000', status: 'succeeded',
  }), { kind: 'conflict' })
  assert.deepEqual(await ledger.recordRefundOutcome(otherAccount, 'stripe', stripe, {
    idempotencyKey: key, status: 'succeeded',
  }), { kind: 'not_found' })
  const pending = { idempotencyKey: key, status: 'pending' as const, providerRefundId: 're_123' }
  assert.equal((await ledger.recordRefundOutcome(account, 'stripe', stripe, pending)).kind, 'updated')
  assert.equal((await ledger.recordRefundOutcome(account, 'stripe', stripe, pending)).kind, 'unchanged')
  assert.deepEqual(await ledger.recordRefundOutcome(account, 'stripe', stripe, { ...pending, providerRefundId: 're_456' }), { kind: 'conflict' })
  const success = { ...pending, status: 'succeeded' as const }
  const completions = await Promise.all(Array.from({ length: 10 }, () => ledger.recordRefundOutcome(account, 'stripe', stripe, success)))
  assert.equal(completions.filter(result => result.kind === 'updated').length, 1)
  assert.equal(completions.filter(result => result.kind === 'unchanged').length, 9)
  assert.equal((await ledger.recordRefundOutcome(account, 'stripe', stripe, pending)).kind, 'unchanged')
  assert.deepEqual(await ledger.recordRefundOutcome(account, 'stripe', stripe, { ...pending, status: 'failed' }), { kind: 'conflict' })
  const terminal = await ledger.requestRefund(account, 'stripe', stripe)
  assert.equal(terminal.kind, 'succeeded')
  if (terminal.kind === 'succeeded') assert.equal(terminal.payment.idempotencyKey, key)
})

test('failed outcomes remain terminal and storage errors and exhausted retries surface', async () => {
  const mock = mockedTable()
  const ledger = createPaymentLedger(mock.table, { now: () => start, maxAttempts: 2 })
  mock.setFailure('create')
  await assert.rejects(ledger.createCheckout(account, 'stripe', stripe), /storage unavailable/)
  mock.setFailure(null)
  await ledger.createCheckout(account, 'stripe', stripe)
  mock.setFailure('get')
  await assert.rejects(ledger.getOwnedPayment(account, 'stripe', stripe), /storage unavailable/)
  mock.setFailure('update')
  await assert.rejects(ledger.confirmPaid('stripe', stripe, new Date(start).toISOString()), /storage unavailable/)
  mock.setFailure(null)
  mock.setConflict(true)
  await assert.rejects(ledger.confirmPaid('stripe', stripe, new Date(start).toISOString()), /retry the operation/)
  mock.setConflict(false)
  await ledger.confirmPaid('stripe', stripe, new Date(start).toISOString())
  const result = await ledger.requestRefund(account, 'stripe', stripe)
  if (result.kind !== 'ready') throw new Error('Expected ready')
  const key = result.payment.idempotencyKey!
  assert.equal((await ledger.recordRefundOutcome(account, 'stripe', stripe, { idempotencyKey: key, status: 'failed' })).kind, 'updated')
  assert.equal((await ledger.requestRefund(account, 'stripe', stripe)).kind, 'failed')
  assert.deepEqual(await ledger.recordRefundOutcome(account, 'stripe', stripe, { idempotencyKey: key, status: 'succeeded' }), { kind: 'conflict' })
})

test('corrupt records and missing ETags fail closed', async () => {
  const mock = mockedTable()
  const ledger = createPaymentLedger(mock.table, { now: () => start })
  await ledger.createCheckout(account, 'stripe', stripe)
  const row = [...mock.rows.values()][0]
  row.etag = '*'
  await assert.rejects(ledger.confirmPaid('stripe', stripe, new Date(start).toISOString()), /conditional ETag/)
  row.etag = '1'
  row.refundStatus = 'pending'
  await assert.rejects(ledger.getOwnedPayment(account, 'stripe', stripe), /record is invalid/)
})

test('a committed refund with a lost storage response retains its key on retry', async () => {
  const mock = mockedTable()
  let time = start
  const ledger = createPaymentLedger(mock.table, { now: () => time })
  await ledger.createCheckout(account, 'stripe', stripe)
  await ledger.confirmPaid('stripe', stripe, new Date(start).toISOString())
  mock.loseNextUpdateResponse()
  await assert.rejects(ledger.requestRefund(account, 'stripe', stripe), /update response lost/)
  const saved = await ledger.getOwnedPayment(account, 'stripe', stripe)
  assert.equal(saved?.refundStatus, 'pending')
  assert.ok(saved.idempotencyKey)
  time += day + 1
  const retry = await ledger.requestRefund(account, 'stripe', stripe)
  assert.equal(retry.kind, 'ready')
  if (retry.kind === 'ready') {
    assert.equal(retry.initiated, false)
    assert.equal(retry.payment.idempotencyKey, saved.idempotencyKey)
  }
})

test('refund state and eligibility are isolated between purchases on the same account', async () => {
  const mock = mockedTable()
  let time = start
  const ledger = createPaymentLedger(mock.table, { now: () => time })
  const laterCheckout = 'cs_test_later'
  await ledger.createCheckout(account, 'stripe', stripe)
  await ledger.confirmPaid('stripe', stripe, new Date(time).toISOString())
  time += day - 1
  await ledger.createCheckout(account, 'stripe', laterCheckout)
  await ledger.confirmPaid('stripe', laterCheckout, new Date(time).toISOString())
  const first = await ledger.requestRefund(account, 'stripe', stripe)
  assert.equal(first.kind, 'ready')
  if (first.kind !== 'ready' || !first.payment.idempotencyKey) throw new Error('Expected refund key')
  await ledger.recordRefundOutcome(account, 'stripe', stripe, {
    idempotencyKey: first.payment.idempotencyKey, status: 'succeeded', providerRefundId: 're_first',
  })

  time += 1
  const second = await ledger.requestRefund(account, 'stripe', laterCheckout)
  assert.equal(second.kind, 'ready')
  if (second.kind !== 'ready') throw new Error('Expected second refund')
  assert.notEqual(second.payment.idempotencyKey, first.payment.idempotencyKey)
  assert.equal(second.payment.refundStatus, 'pending')
  assert.equal((await ledger.requestRefund(account, 'stripe', stripe)).kind, 'succeeded')
})
