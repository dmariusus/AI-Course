import { createHash } from 'node:crypto'
import { odata, type TableClient, type TableEntityResult } from '@azure/data-tables'
import { createTableClient, isStatusCode } from '../tableStore.js'
import {
  defaultPricingSettings,
  isAppStore,
  membershipSources,
  minimumAccessUntil,
  parsePricingSettings,
  type AppStore,
  type MemberGrant,
  type Membership,
  type MembershipStatus,
  type PricingSettings,
  type StoredPricingSettings,
} from './pricing.js'

export type StripeCheckoutRecord = {
  customerId: string | null
  subscriptionId: string | null
  checkoutSessionId: string
  minimumAccess?: boolean
  paidAt?: string
}

export type CoinbasePaymentRecord = {
  checkoutId: string
  expiresAt: string | null
  minimumAccess?: boolean
  paidAt?: string
}

export type StorePurchaseRecord = {
  store: AppStore
  purchaseId: string
  productId: string
  active: boolean
  expiresAt: string | null
}

export type AccessStore = {
  loadPricing(): Promise<StoredPricingSettings>
  savePricing(settings: PricingSettings, updatedBy: string): Promise<StoredPricingSettings>
  getMembership(accountId: string): Promise<Membership | null>
  listMemberships(): Promise<Membership[]>
  grantMembership(accountId: string, grant: MemberGrant, updatedBy: string): Promise<Membership>
  revokeMembership(accountId: string, updatedBy: string): Promise<Membership | null>
  recordStripeCheckout(accountId: string, checkout: StripeCheckoutRecord): Promise<Membership>
  recordStripeRefund(accountId: string, checkoutSessionId: string): Promise<Membership | null>
  restoreStripeMembership(accountId: string, checkoutSessionId: string): Promise<Membership | null>
  updateStripeSubscription(accountId: string, subscriptionId: string, active: boolean): Promise<Membership | null>
  recordCoinbasePayment(accountId: string, payment: CoinbasePaymentRecord): Promise<Membership>
  recordCoinbaseRefund(accountId: string, checkoutId: string): Promise<Membership | null>
  // Links a store purchase to the first account that presents it and returns that owner's account ID.
  claimStorePurchase(store: AppStore, purchaseId: string, accountId: string): Promise<string>
  recordStorePurchase(accountId: string, purchase: StorePurchaseRecord): Promise<Membership>
}

type SettingsEntity = {
  productName: string
  unitAmount: number
  currency: string
  interval: string
  accessMode: string
  freeTrackIdsJson: string
  updatedAt: string
  updatedBy: string
}

type MemberEntity = {
  status: string
  source: string
  note?: string
  expiresAt?: string
  grantedAt: string
  updatedAt: string
  updatedBy: string
  stripeCustomerId?: string
  stripeSubscriptionId?: string
  stripeCheckoutSessionId?: string
  coinbaseCheckoutId?: string
  storePurchaseId?: string
  storeProductId?: string
  storeCheckedAt?: string
  minimumAccessUntil?: string
}

export class MinimumAccessError extends Error {
  constructor() {
    super('This paid membership is guaranteed for six months and cannot be changed yet.')
  }
}

type ClaimEntity = {
  accountId: string
  store: string
  claimedAt: string
}

const settingsPartition = 'settings'
const settingsRow = 'pricing'
const memberPartition = 'member'
const claimPartition = 'store-claim'
const settingsCacheMs = 30_000
const maxListedMembers = 1000
const maxPaymentWriteAttempts = 5
const statuses: readonly MembershipStatus[] = ['active', 'revoked', 'inactive']

let tableReady: Promise<TableClient> | undefined
let cachedSettings: { value: StoredPricingSettings; expiresAt: number } | undefined

async function getTable(): Promise<TableClient> {
  tableReady ??= (async () => {
    const client = createTableClient(process.env.AZURE_ACCESS_TABLE_NAME || 'CourseAccess')
    await client.createTable()
    return client
  })().catch((error: unknown) => {
    tableReady = undefined
    throw error
  })
  return tableReady
}

async function readEntity<T extends object>(client: TableClient, partitionKey: string, rowKey: string): Promise<TableEntityResult<T> | null> {
  try {
    return await client.getEntity<T>(partitionKey, rowKey)
  } catch (error) {
    if (isStatusCode(error, 404)) return null
    throw error
  }
}

function toSettings(entity: TableEntityResult<SettingsEntity>): StoredPricingSettings {
  const parsed = parsePricingSettings({
    productName: entity.productName,
    unitAmount: entity.unitAmount,
    currency: entity.currency,
    interval: entity.interval,
    accessMode: entity.accessMode,
    freeTrackIds: JSON.parse(entity.freeTrackIdsJson) as unknown,
  })
  if (!parsed.ok) throw new Error(`Stored pricing settings are invalid: ${parsed.error}`)
  return { ...parsed.value, updatedAt: entity.updatedAt }
}

function toMembership(entity: TableEntityResult<MemberEntity>): Membership {
  return {
    accountId: entity.rowKey ?? '',
    status: statuses.find(status => status === entity.status) ?? 'inactive',
    source: membershipSources.find(source => source === entity.source) ?? 'admin',
    note: entity.note ?? '',
    expiresAt: entity.expiresAt || null,
    grantedAt: entity.grantedAt,
    updatedAt: entity.updatedAt,
    updatedBy: entity.updatedBy,
    stripeCustomerId: entity.stripeCustomerId || null,
    stripeSubscriptionId: entity.stripeSubscriptionId || null,
    stripeCheckoutSessionId: entity.stripeCheckoutSessionId || null,
    coinbaseCheckoutId: entity.coinbaseCheckoutId || null,
    storePurchase: entity.storePurchaseId && isAppStore(entity.source)
      ? { purchaseId: entity.storePurchaseId, productId: entity.storeProductId ?? '', checkedAt: entity.storeCheckedAt ?? entity.updatedAt }
      : null,
  }
}

async function readMembership(client: TableClient, accountId: string): Promise<Membership | null> {
  const entity = await readEntity<MemberEntity>(client, memberPartition, accountId)
  return entity ? toMembership(entity) : null
}

async function writeMembership(accountId: string, fields: Partial<MemberEntity>): Promise<Membership> {
  const client = await getTable()
  await client.upsertEntity({ partitionKey: memberPartition, rowKey: accountId, ...fields }, 'Merge')
  const membership = await readMembership(client, accountId)
  if (!membership) throw new Error('The membership could not be saved.')
  return membership
}

async function recordPayment(
  accountId: string,
  idField: 'stripeCheckoutSessionId' | 'coinbaseCheckoutId' | 'storePurchaseId',
  fields: Partial<MemberEntity>,
): Promise<Membership> {
  const client = await getTable()
  for (let attempt = 0; attempt < maxPaymentWriteAttempts; attempt += 1) {
    const existing = await readEntity<MemberEntity>(client, memberPartition, accountId)
    // Keep later subscription changes, refunds, and manual grants when a checkout is redelivered.
    if (existing && existing[idField] === fields[idField]) return toMembership(existing)
    const guaranteedUntil = [existing?.minimumAccessUntil, fields.minimumAccessUntil]
      .filter((value): value is string => Boolean(value))
      .sort()
      .pop()
    const entity = { partitionKey: memberPartition, rowKey: accountId, ...fields, ...(guaranteedUntil ? { minimumAccessUntil: guaranteedUntil } : {}) }
    try {
      if (existing) {
        await client.updateEntity(entity, 'Merge', { etag: existing.etag })
      } else {
        await client.createEntity(entity)
      }
    } catch (error) {
      if (isStatusCode(error, 409) || isStatusCode(error, 412)) continue
      throw error
    }
    const membership = await readMembership(client, accountId)
    if (!membership) throw new Error('The payment membership could not be saved.')
    return membership
  }
  throw new Error('Membership changed too frequently; retry the payment event.')
}

async function writeManualMembership(accountId: string, fields: Partial<MemberEntity>, requireExisting: boolean): Promise<Membership | null> {
  const client = await getTable()
  for (let attempt = 0; attempt < maxPaymentWriteAttempts; attempt += 1) {
    const existing = await readEntity<MemberEntity>(client, memberPartition, accountId)
    if (!existing && requireExisting) return null
    if (existing?.status === 'active' && existing.minimumAccessUntil && Date.parse(existing.minimumAccessUntil) > Date.now()) {
      throw new MinimumAccessError()
    }
    const entity = { partitionKey: memberPartition, rowKey: accountId, ...fields }
    try {
      if (existing) await client.updateEntity(entity, 'Merge', { etag: existing.etag })
      else await client.createEntity(entity)
    } catch (error) {
      if (isStatusCode(error, 409) || isStatusCode(error, 412)) continue
      throw error
    }
    const membership = await readMembership(client, accountId)
    if (!membership) throw new Error('The membership could not be saved.')
    return membership
  }
  throw new Error('Membership changed too frequently; retry the request.')
}

async function revokePaymentMembership(
  accountId: string,
  source: 'stripe' | 'coinbase',
  idField: 'stripeCheckoutSessionId' | 'coinbaseCheckoutId',
  checkoutId: string,
): Promise<Membership | null> {
  const client = await getTable()
  for (let attempt = 0; attempt < maxPaymentWriteAttempts; attempt += 1) {
    const existing = await readEntity<MemberEntity>(client, memberPartition, accountId)
    if (!existing || existing.source !== source || existing[idField] !== checkoutId) return null
    try {
      await client.updateEntity({
        partitionKey: memberPartition, rowKey: accountId, status: 'inactive',
        updatedAt: new Date().toISOString(), updatedBy: source,
      }, 'Merge', { etag: existing.etag })
    } catch (error) {
      if (isStatusCode(error, 409) || isStatusCode(error, 412)) continue
      throw error
    }
    return readMembership(client, accountId)
  }
  throw new Error('Membership changed too frequently; retry the refund event.')
}

async function restoreStripePaymentMembership(accountId: string, checkoutSessionId: string): Promise<Membership | null> {
  const client = await getTable()
  for (let attempt = 0; attempt < maxPaymentWriteAttempts; attempt += 1) {
    const existing = await readEntity<MemberEntity>(client, memberPartition, accountId)
    if (!existing || existing.source !== 'stripe' || existing.stripeCheckoutSessionId !== checkoutSessionId ||
        existing.status !== 'inactive') return null
    try {
      await client.updateEntity({
        partitionKey: memberPartition, rowKey: accountId, status: 'active',
        updatedAt: new Date().toISOString(), updatedBy: 'stripe',
      }, 'Merge', { etag: existing.etag })
    } catch (error) {
      if (isStatusCode(error, 409) || isStatusCode(error, 412)) continue
      throw error
    }
    return readMembership(client, accountId)
  }
  throw new Error('Membership changed too frequently; retry the dispute event.')
}

export const tableAccessStore: AccessStore = {
  async loadPricing() {
    if (cachedSettings && cachedSettings.expiresAt > Date.now()) return cachedSettings.value
    const entity = await readEntity<SettingsEntity>(await getTable(), settingsPartition, settingsRow)
    const value = entity ? toSettings(entity) : { ...defaultPricingSettings, freeTrackIds: [...defaultPricingSettings.freeTrackIds], updatedAt: null }
    cachedSettings = { value, expiresAt: Date.now() + settingsCacheMs }
    return value
  },

  async savePricing(settings, updatedBy) {
    const updatedAt = new Date().toISOString()
    const entity: SettingsEntity & { partitionKey: string; rowKey: string } = {
      partitionKey: settingsPartition,
      rowKey: settingsRow,
      productName: settings.productName,
      unitAmount: settings.unitAmount,
      currency: settings.currency,
      interval: settings.interval,
      accessMode: settings.accessMode,
      freeTrackIdsJson: JSON.stringify(settings.freeTrackIds),
      updatedAt,
      updatedBy,
    }
    await (await getTable()).upsertEntity(entity, 'Replace')
    const value = { ...settings, freeTrackIds: [...settings.freeTrackIds], updatedAt }
    cachedSettings = { value, expiresAt: Date.now() + settingsCacheMs }
    return value
  },

  async getMembership(accountId) {
    return readMembership(await getTable(), accountId)
  },

  async listMemberships() {
    const client = await getTable()
    const members: Membership[] = []
    const entities = client.listEntities<MemberEntity>({
      queryOptions: { filter: odata`PartitionKey eq ${memberPartition}` },
    })
    for await (const entity of entities) {
      members.push(toMembership(entity))
      if (members.length >= maxListedMembers) break
    }
    return members.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  async grantMembership(accountId, grant, updatedBy) {
    const now = new Date().toISOString()
    const membership = await writeManualMembership(accountId, {
      status: 'active',
      source: 'admin',
      note: grant.note,
      expiresAt: grant.expiresAt ?? '',
      grantedAt: now,
      updatedAt: now,
      updatedBy,
    }, false)
    if (!membership) throw new Error('The membership could not be saved.')
    return membership
  },

  async revokeMembership(accountId, updatedBy) {
    return writeManualMembership(accountId, { status: 'revoked', updatedAt: new Date().toISOString(), updatedBy }, true)
  },

  async recordStripeCheckout(accountId, checkout) {
    const now = new Date().toISOString()
    return recordPayment(accountId, 'stripeCheckoutSessionId', {
      status: 'active',
      source: 'stripe',
      expiresAt: '',
      grantedAt: now,
      updatedAt: now,
      updatedBy: 'stripe',
      stripeCustomerId: checkout.customerId ?? '',
      stripeSubscriptionId: checkout.subscriptionId ?? '',
      stripeCheckoutSessionId: checkout.checkoutSessionId,
      ...(checkout.minimumAccess && checkout.paidAt ? { minimumAccessUntil: minimumAccessUntil(Date.parse(checkout.paidAt)) } : {}),
    })
  },

  async recordStripeRefund(accountId, checkoutSessionId) {
    return revokePaymentMembership(accountId, 'stripe', 'stripeCheckoutSessionId', checkoutSessionId)
  },

  async restoreStripeMembership(accountId, checkoutSessionId) {
    return restoreStripePaymentMembership(accountId, checkoutSessionId)
  },

  async updateStripeSubscription(accountId, subscriptionId, active) {
    const existing = await readMembership(await getTable(), accountId)
    // Only a Stripe-sourced membership for the same subscription follows subscription changes; manual grants win.
    if (!existing || existing.source !== 'stripe' || existing.stripeSubscriptionId !== subscriptionId) return null
    return writeMembership(accountId, {
      status: active ? 'active' : 'inactive',
      updatedAt: new Date().toISOString(),
      updatedBy: 'stripe',
    })
  },

  async recordCoinbasePayment(accountId, payment) {
    const now = new Date().toISOString()
    return recordPayment(accountId, 'coinbaseCheckoutId', {
      status: 'active',
      source: 'coinbase',
      expiresAt: payment.expiresAt ?? '',
      grantedAt: now,
      updatedAt: now,
      updatedBy: 'coinbase',
      coinbaseCheckoutId: payment.checkoutId,
      ...(payment.minimumAccess && payment.paidAt ? { minimumAccessUntil: minimumAccessUntil(Date.parse(payment.paidAt)) } : {}),
    })
  },

  async recordCoinbaseRefund(accountId, checkoutId) {
    return revokePaymentMembership(accountId, 'coinbase', 'coinbaseCheckoutId', checkoutId)
  },

  async claimStorePurchase(store, purchaseId, accountId) {
    const client = await getTable()
    // Purchase tokens are long and may contain characters Table Storage keys reject, so the key is a hash.
    const rowKey = `${store}-${createHash('sha256').update(purchaseId).digest('hex')}`
    try {
      await client.createEntity<ClaimEntity>({ partitionKey: claimPartition, rowKey, accountId, store, claimedAt: new Date().toISOString() })
      return accountId
    } catch (error) {
      if (!isStatusCode(error, 409)) throw error
    }
    const claim = await readEntity<ClaimEntity>(client, claimPartition, rowKey)
    if (!claim) throw new Error('The store purchase claim could not be read.')
    return claim.accountId
  },

  async recordStorePurchase(accountId, purchase) {
    const existing = await readMembership(await getTable(), accountId)
    const samePurchase = existing?.source === purchase.store && existing.storePurchase?.purchaseId === purchase.purchaseId
    const now = new Date().toISOString()
    const fields = {
      status: purchase.active ? 'active' : 'inactive',
      source: purchase.store,
      ...(samePurchase ? {} : { note: '', grantedAt: now }),
      expiresAt: purchase.expiresAt ?? '',
      updatedAt: now,
      updatedBy: purchase.store,
      storePurchaseId: purchase.purchaseId,
      storeProductId: purchase.productId,
      storeCheckedAt: now,
      ...(!samePurchase && purchase.active && purchase.expiresAt === null
        ? { minimumAccessUntil: minimumAccessUntil(Date.now()) }
        : {}),
    }
    return samePurchase ? writeMembership(accountId, fields) : recordPayment(accountId, 'storePurchaseId', fields)
  },
}
