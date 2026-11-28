import assert from 'node:assert/strict'
import test from 'node:test'
import { TableClient } from '@azure/data-tables'
import { MinimumAccessError, tableAccessStore } from '../src/billing/store.js'
import { minimumAccessUntil } from '../src/billing/pricing.js'
import { accountIdFor, setEnv } from './helpers.js'

test('persisted payment fulfillment is idempotent, including concurrent delivery and later access changes', async t => {
  setEnv(t, { AZURE_STORAGE_CONNECTION_STRING: 'UseDevelopmentStorage=true' })
  const entities = new Map<string, Record<string, unknown>>()
  let version = 0
  let conflictOnUpdate = false
  let storageFailure = false
  let writes = 0
  const key = (partition: string, row: string) => `${partition}:${row}`
  t.mock.method(TableClient.prototype, 'createTable', async () => {})
  t.mock.method(TableClient.prototype, 'getEntity', async (partition: string, row: string) => {
    const entity = entities.get(key(partition, row))
    if (!entity) throw { statusCode: 404 }
    return { ...entity }
  })
  t.mock.method(TableClient.prototype, 'createEntity', async (entity: { partitionKey: string; rowKey: string }) => {
    if (storageFailure) throw new Error('Storage unavailable')
    const id = key(entity.partitionKey, entity.rowKey)
    if (entities.has(id)) throw { statusCode: 409 }
    entities.set(id, { ...entity, etag: String(++version) })
    writes += 1
  })
  t.mock.method(TableClient.prototype, 'updateEntity', async (
    entity: { partitionKey: string; rowKey: string }, _mode: string, options: { etag: string },
  ) => {
    const id = key(entity.partitionKey, entity.rowKey)
    const existing = entities.get(id)
    if (conflictOnUpdate) {
      conflictOnUpdate = false
      entities.set(id, { ...existing, ...entity, status: 'revoked', etag: String(++version) })
      throw { statusCode: 412 }
    }
    if (!existing || existing.etag !== options.etag) throw { statusCode: 412 }
    entities.set(id, { ...existing, ...entity, etag: String(++version) })
    writes += 1
  })
  t.mock.method(TableClient.prototype, 'upsertEntity', async (entity: { partitionKey: string; rowKey: string }) => {
    const id = key(entity.partitionKey, entity.rowKey)
    entities.set(id, { ...entities.get(id), ...entity, etag: String(++version) })
    writes += 1
  })

  for (const provider of ['stripe', 'coinbase'] as const) {
    const accountId = accountIdFor(provider)
    const pay = (checkoutId = 'checkout-1') => provider === 'stripe'
      ? tableAccessStore.recordStripeCheckout(accountId, {
        customerId: 'cus_1', subscriptionId: 'sub_1', checkoutSessionId: checkoutId,
      })
      : tableAccessStore.recordCoinbasePayment(accountId, {
        checkoutId, expiresAt: '2030-01-01T00:00:00.000Z',
      })
    const before = writes
    const results = await Promise.all([pay(), pay()])
    assert.ok(results.every(member => member.status === 'active'))
    assert.equal(writes, before + 1, 'concurrent duplicate delivery writes once')

    if (provider === 'stripe') await tableAccessStore.updateStripeSubscription(accountId, 'sub_1', false)
    else await tableAccessStore.recordCoinbaseRefund(accountId, 'checkout-1')
    assert.equal((await pay()).status, 'inactive')
    await tableAccessStore.revokeMembership(accountId, 'admin')
    assert.equal((await pay()).status, 'revoked')
    await tableAccessStore.grantMembership(accountId, {
      note: 'Lifetime scholarship', expiresAt: null,
    }, 'admin')
    const granted = await tableAccessStore.getMembership(accountId)
    assert.deepEqual(await pay(), granted, 'duplicate payment preserves manual grant and expiry')

    conflictOnUpdate = true
    assert.equal((await pay('checkout-2')).status, 'revoked', 'conditional retry preserves concurrent revocation')
    assert.equal((await pay('checkout-3')).status, 'active', 'a new purchase can grant access')
  }

  const guaranteedId = accountIdFor('guaranteed')
  const beforePurchase = Date.now()
  await tableAccessStore.recordStripeCheckout(guaranteedId, {
    customerId: 'cus_1', subscriptionId: null, checkoutSessionId: 'cs_guaranteed',
    minimumAccess: true, paidAt: new Date(beforePurchase).toISOString(),
  })
  const guaranteed = entities.get(key('member', guaranteedId))!
  assert.ok(String(guaranteed.minimumAccessUntil) >= minimumAccessUntil(beforePurchase))
  assert.equal(guaranteed.expiresAt, '', 'the minimum period is not an automatic expiry')
  await assert.rejects(tableAccessStore.revokeMembership(guaranteedId, 'admin'), MinimumAccessError)
  await assert.rejects(tableAccessStore.grantMembership(guaranteedId, { note: '', expiresAt: null }, 'admin'), MinimumAccessError)
  guaranteed.minimumAccessUntil = '2000-01-01T00:00:00.000Z'
  assert.equal((await tableAccessStore.revokeMembership(guaranteedId, 'admin'))?.status, 'revoked')

  storageFailure = true
  await assert.rejects(tableAccessStore.recordStripeCheckout(accountIdFor('storage-failure'), {
    customerId: null, subscriptionId: null, checkoutSessionId: 'cs_failure',
  }), /Storage unavailable/)
})
