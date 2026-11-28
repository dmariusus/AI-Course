import { createHash, randomUUID } from 'node:crypto'
import { odata, type TableClient, type TableEntityResult } from '@azure/data-tables'
import { isAccountId, isCheckoutProvider, type CheckoutProvider } from './pricing.js'
import { createTableClient } from '../tableStore.js'

export type PaymentLedgerTable = Pick<TableClient, 'getEntity' | 'createEntity' | 'updateEntity' | 'listEntities'>
export type RefundState = 'none' | 'pending' | 'succeeded' | 'failed'
export type DisputeState = 'none' | 'open' | 'won' | 'lost'
export type LedgerPayment = {
  accountId: string
  provider: CheckoutProvider
  checkoutId: string
  providerPaymentId: string | null
  paidAt: string | null
  refundStatus: RefundState
  disputeStatus: DisputeState
  refundRequestedAt: string | null
  idempotencyKey: string | null
  providerRefundId: string | null
}

export type CheckoutResult =
  | { kind: 'created' | 'existing'; payment: LedgerPayment }
  | { kind: 'unavailable' }
export type ConfirmationResult =
  | { kind: 'confirmed' | 'existing'; payment: LedgerPayment }
  | { kind: 'not_found' | 'timestamp_conflict' }
export type RefundRequestResult =
  | { kind: 'ready'; initiated: boolean; payment: LedgerPayment }
  | { kind: 'succeeded' | 'failed'; payment: LedgerPayment }
  | { kind: 'not_found' | 'unpaid' | 'not_eligible' | 'disputed' }
export type RefundOutcomeResult =
  | { kind: 'updated' | 'unchanged'; payment: LedgerPayment }
  | { kind: 'not_found' | 'conflict' }
export type ExternalRefundResult =
  | { kind: 'updated' | 'unchanged'; payment: LedgerPayment }
  | { kind: 'not_found' }
export type DisputeUpdateResult =
  | { kind: 'updated' | 'unchanged'; payment: LedgerPayment }
  | { kind: 'not_found' }

export type PaymentLedger = {
  /** Persist only a checkout created for this authenticated account. */
  createCheckout(accountId: string, provider: CheckoutProvider, checkoutId: string): Promise<CheckoutResult>
  /** accountId must come from the caller's authenticated principal. */
  getOwnedPayment(accountId: string, provider: CheckoutProvider, checkoutId: string): Promise<LedgerPayment | null>
  listOwnedPayments(accountId: string): Promise<LedgerPayment[]>
  findPaymentByProviderId(provider: CheckoutProvider, providerPaymentId: string): Promise<LedgerPayment | null>
  /** Call only with an exact paid timestamp established by a verified successful payment webhook. */
  confirmPaid(provider: CheckoutProvider, checkoutId: string, paidAt: string, providerPaymentId?: string): Promise<ConfirmationResult>
  requestRefund(accountId: string, provider: CheckoutProvider, checkoutId: string): Promise<RefundRequestResult>
  /** Record failed only for a definitive provider failure; ambiguous transport errors remain pending. */
  recordRefundOutcome(accountId: string, provider: CheckoutProvider, checkoutId: string, outcome: {
    idempotencyKey: string
    status: 'pending' | 'succeeded' | 'failed'
    providerRefundId?: string
  }): Promise<RefundOutcomeResult>
  /** Call only for a provider-confirmed refund event with a verified webhook signature. */
  recordExternalRefund(accountId: string, provider: CheckoutProvider, checkoutId: string): Promise<ExternalRefundResult>
  /** Call only for a provider-confirmed dispute webhook with a verified signature. */
  recordDisputeStatus(accountId: string, provider: CheckoutProvider, checkoutId: string, status: Exclude<DisputeState, 'none'>): Promise<DisputeUpdateResult>
}

type StoredPayment = {
  accountId: string
  provider: string
  checkoutId: string
  providerPaymentId: string
  paidAt: string
  refundStatus: string
  disputeStatus: string
  refundRequestedAt: string
  idempotencyKey: string
  providerRefundId: string
}

const partitionKey = 'payment-ledger'
const dayMs = 24 * 60 * 60 * 1000
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const conflict = (error: unknown, status: number): boolean =>
  typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === status

function validateIdentity(provider: CheckoutProvider, checkoutId: string): string {
  if (!isCheckoutProvider(provider) || typeof checkoutId !== 'string' ||
      !(provider === 'stripe' ? /^cs_[a-zA-Z0-9_]{1,252}$/.test(checkoutId) : /^[0-9a-f]{24}$/.test(checkoutId))) {
    throw new Error('Invalid provider checkout ID.')
  }
  return `${provider}-${createHash('sha256').update(checkoutId).digest('hex')}`
}

function validateAccount(accountId: string): void {
  if (!isAccountId(accountId)) throw new Error('Invalid account ID.')
}

function timestamp(value: string): number | null {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value ? parsed : null
}

function fromEntity(entity: TableEntityResult<StoredPayment>, provider: CheckoutProvider, checkoutId: string): LedgerPayment {
  const statuses: RefundState[] = ['none', 'pending', 'succeeded', 'failed']
  const disputes: DisputeState[] = ['none', 'open', 'won', 'lost']
  if (!isAccountId(entity.accountId) || entity.provider !== provider || entity.checkoutId !== checkoutId ||
      !statuses.includes(entity.refundStatus as RefundState) || !disputes.includes(entity.disputeStatus as DisputeState) ||
      typeof entity.paidAt !== 'string' ||
      typeof entity.providerPaymentId !== 'string' ||
      (entity.providerPaymentId !== '' && !/^pi_[a-zA-Z0-9_]{1,252}$/.test(entity.providerPaymentId)) ||
      typeof entity.refundRequestedAt !== 'string' || typeof entity.idempotencyKey !== 'string' ||
      typeof entity.providerRefundId !== 'string' ||
      (entity.paidAt !== '' && timestamp(entity.paidAt) === null) ||
      (entity.refundStatus === 'none'
        ? Boolean(entity.refundRequestedAt || entity.idempotencyKey || entity.providerRefundId)
        : !entity.paidAt ||
          (entity.refundStatus === 'succeeded' && !entity.refundRequestedAt && !entity.idempotencyKey
            ? false
            : timestamp(entity.refundRequestedAt) === null || !uuidV4.test(entity.idempotencyKey)))) {
    throw new Error('Stored payment ledger record is invalid.')
  }
  if (entity.refundStatus !== 'none' && entity.refundRequestedAt) {
    const paid = timestamp(entity.paidAt)!
    const requested = timestamp(entity.refundRequestedAt)!
    if (requested < paid || requested - paid >= dayMs) throw new Error('Stored payment ledger record is invalid.')
  }
  return {
    accountId: entity.accountId, provider, checkoutId, providerPaymentId: entity.providerPaymentId || null, paidAt: entity.paidAt || null,
    refundStatus: entity.refundStatus as RefundState, disputeStatus: entity.disputeStatus as DisputeState,
    refundRequestedAt: entity.refundRequestedAt || null,
    idempotencyKey: entity.idempotencyKey || null, providerRefundId: entity.providerRefundId || null,
  }
}

function toEntity(payment: LedgerPayment, rowKey: string): StoredPayment & { partitionKey: string; rowKey: string } {
  return {
    partitionKey, rowKey, accountId: payment.accountId, provider: payment.provider, checkoutId: payment.checkoutId,
    providerPaymentId: payment.providerPaymentId ?? '',
    paidAt: payment.paidAt ?? '', refundStatus: payment.refundStatus,
    disputeStatus: payment.disputeStatus,
    refundRequestedAt: payment.refundRequestedAt ?? '', idempotencyKey: payment.idempotencyKey ?? '',
    providerRefundId: payment.providerRefundId ?? '',
  }
}

/**
 * The table must already exist and support atomic create and ETag-conditional replace.
 * The caller authenticates accountId and verifies webhook signatures, event type,
 * checkout identity and the paid timestamp before calling confirmPaid. Never substitute
 * webhook arrival time or checkout creation time for an unknown payment timestamp.
 */
export function createPaymentLedger(table: PaymentLedgerTable, options: { now?: () => number; maxAttempts?: number } = {}): PaymentLedger {
  const now = options.now ?? Date.now
  const maxAttempts = options.maxAttempts ?? 5
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100) throw new Error('Invalid ledger retry limit.')
  const clock = () => {
    const value = now()
    if (!Number.isSafeInteger(value) || value <= 0 || !Number.isFinite(new Date(value).getTime())) throw new Error('Invalid ledger clock.')
    return value
  }
  async function read(provider: CheckoutProvider, checkoutId: string, rowKey: string) {
    let entity: TableEntityResult<StoredPayment>
    try {
      entity = await table.getEntity<StoredPayment>(partitionKey, rowKey)
    } catch (error) {
      if (conflict(error, 404)) return null
      throw error
    }
    return { payment: fromEntity(entity, provider, checkoutId), etag: entity.etag }
  }
  async function replace(payment: LedgerPayment, rowKey: string, etag: string | undefined): Promise<boolean> {
    if (!etag || etag === '*') throw new Error('Payment ledger record is missing a conditional ETag.')
    try {
      await table.updateEntity(toEntity(payment, rowKey), 'Replace', { etag })
      return true
    } catch (error) {
      if (conflict(error, 412)) return false
      throw error
    }
  }
  const exhausted = (): never => { throw new Error('Payment ledger changed too frequently; retry the operation.') }

  return {
    async createCheckout(accountId, provider, checkoutId) {
      validateAccount(accountId)
      const rowKey = validateIdentity(provider, checkoutId)
      const payment: LedgerPayment = {
        accountId, provider, checkoutId, paidAt: null, refundStatus: 'none', disputeStatus: 'none',
        providerPaymentId: null,
        refundRequestedAt: null, idempotencyKey: null, providerRefundId: null,
      }
      try {
        await table.createEntity(toEntity(payment, rowKey))
        return { kind: 'created', payment }
      } catch (error) {
        if (!conflict(error, 409)) throw error
      }
      const existing = await read(provider, checkoutId, rowKey)
      if (!existing) throw new Error('Payment ledger conflict could not be read; retry the operation.')
      return existing.payment.accountId === accountId ? { kind: 'existing', payment: existing.payment } : { kind: 'unavailable' }
    },

    async getOwnedPayment(accountId, provider, checkoutId) {
      validateAccount(accountId)
      const rowKey = validateIdentity(provider, checkoutId)
      const existing = await read(provider, checkoutId, rowKey)
      return existing?.payment.accountId === accountId ? existing.payment : null
    },

    async listOwnedPayments(accountId) {
      validateAccount(accountId)
      const payments: LedgerPayment[] = []
      const entities = table.listEntities<StoredPayment>({
        queryOptions: { filter: odata`PartitionKey eq ${partitionKey} and accountId eq ${accountId}` },
      })
      for await (const entity of entities) {
        const provider = entity.provider
        if (!isCheckoutProvider(provider)) throw new Error('Stored payment ledger record is invalid.')
        const payment = fromEntity(entity, provider, entity.checkoutId)
        if (payment.accountId !== accountId) throw new Error('Stored payment ledger record is invalid.')
        payments.push(payment)
      }
      return payments.sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? ''))
    },

    async findPaymentByProviderId(provider, providerPaymentId) {
      if (!isCheckoutProvider(provider) || provider !== 'stripe' ||
          typeof providerPaymentId !== 'string' || !/^pi_[a-zA-Z0-9_]{1,252}$/.test(providerPaymentId)) {
        throw new Error('Invalid provider payment ID.')
      }
      const payments: LedgerPayment[] = []
      const entities = table.listEntities<StoredPayment>({
        queryOptions: { filter: odata`PartitionKey eq ${partitionKey} and provider eq ${provider} and providerPaymentId eq ${providerPaymentId}` },
      })
      for await (const entity of entities) {
        const payment = fromEntity(entity, provider, entity.checkoutId)
        if (payment.providerPaymentId === providerPaymentId) payments.push(payment)
      }
      if (payments.length > 1) throw new Error('Provider payment ID is duplicated in the payment ledger.')
      return payments[0] ?? null
    },

    async confirmPaid(provider, checkoutId, paidAt, providerPaymentId) {
      const rowKey = validateIdentity(provider, checkoutId)
      if (providerPaymentId !== undefined &&
          (provider !== 'stripe' || typeof providerPaymentId !== 'string' || !/^pi_[a-zA-Z0-9_]{1,252}$/.test(providerPaymentId))) {
        throw new Error('Invalid provider payment ID.')
      }
      const paidMs = timestamp(paidAt)
      if (paidMs === null || paidMs <= 0 || paidMs > clock()) throw new Error('Invalid verified payment timestamp.')
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const existing = await read(provider, checkoutId, rowKey)
        if (!existing) return { kind: 'not_found' }
        if (existing.payment.paidAt) {
          if (existing.payment.paidAt !== paidAt ||
              (providerPaymentId && existing.payment.providerPaymentId && existing.payment.providerPaymentId !== providerPaymentId)) {
            return { kind: 'timestamp_conflict' }
          }
          if (!providerPaymentId || existing.payment.providerPaymentId === providerPaymentId) {
            return { kind: 'existing', payment: existing.payment }
          }
        }
        const payment = { ...existing.payment, paidAt, ...(providerPaymentId ? { providerPaymentId } : {}) }
        if (await replace(payment, rowKey, existing.etag)) return { kind: 'confirmed', payment }
      }
      return exhausted()
    },

    async requestRefund(accountId, provider, checkoutId) {
      validateAccount(accountId)
      const rowKey = validateIdentity(provider, checkoutId)
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const existing = await read(provider, checkoutId, rowKey)
        if (!existing || existing.payment.accountId !== accountId) return { kind: 'not_found' }
        const payment = existing.payment
        if (payment.refundStatus === 'pending') return { kind: 'ready', initiated: false, payment }
        if (payment.refundStatus === 'succeeded' || payment.refundStatus === 'failed') {
          return { kind: payment.refundStatus, payment }
        }
        if (payment.disputeStatus === 'open' || payment.disputeStatus === 'lost') return { kind: 'disputed' }
        if (!payment.paidAt) return { kind: 'unpaid' }
        const requested = clock()
        const elapsed = requested - timestamp(payment.paidAt)!
        if (elapsed < 0 || elapsed >= dayMs) return { kind: 'not_eligible' }
        const updated: LedgerPayment = {
          ...payment, refundStatus: 'pending', refundRequestedAt: new Date(requested).toISOString(), idempotencyKey: randomUUID(),
        }
        if (await replace(updated, rowKey, existing.etag)) return { kind: 'ready', initiated: true, payment: updated }
      }
      return exhausted()
    },

    async recordRefundOutcome(accountId, provider, checkoutId, outcome) {
      validateAccount(accountId)
      const rowKey = validateIdentity(provider, checkoutId)
      if (!outcome || typeof outcome.idempotencyKey !== 'string' || !uuidV4.test(outcome.idempotencyKey) ||
          !['pending', 'succeeded', 'failed'].includes(outcome.status) ||
          (outcome.providerRefundId !== undefined && (typeof outcome.providerRefundId !== 'string' ||
            !/^[a-zA-Z0-9_-]{1,255}$/.test(outcome.providerRefundId)))) {
        throw new Error('Invalid refund outcome.')
      }
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const existing = await read(provider, checkoutId, rowKey)
        if (!existing || existing.payment.accountId !== accountId) return { kind: 'not_found' }
        const payment = existing.payment
        if (payment.refundStatus === 'none' || payment.idempotencyKey !== outcome.idempotencyKey ||
            (payment.providerRefundId && outcome.providerRefundId && payment.providerRefundId !== outcome.providerRefundId) ||
            (payment.refundStatus !== 'pending' && outcome.status !== 'pending' && payment.refundStatus !== outcome.status)) {
          return { kind: 'conflict' }
        }
        const updated: LedgerPayment = {
          ...payment,
          refundStatus: payment.refundStatus === 'pending' ? outcome.status : payment.refundStatus,
          providerRefundId: payment.providerRefundId ?? outcome.providerRefundId ?? null,
        }
        if (updated.refundStatus === payment.refundStatus && updated.providerRefundId === payment.providerRefundId) {
          return { kind: 'unchanged', payment }
        }
        if (await replace(updated, rowKey, existing.etag)) return { kind: 'updated', payment: updated }
      }
      return exhausted()
    },

    async recordExternalRefund(accountId, provider, checkoutId) {
      validateAccount(accountId)
      const rowKey = validateIdentity(provider, checkoutId)
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const existing = await read(provider, checkoutId, rowKey)
        if (!existing || existing.payment.accountId !== accountId || !existing.payment.paidAt) return { kind: 'not_found' }
        const payment = existing.payment
        if (payment.refundStatus === 'succeeded') return { kind: 'unchanged', payment }
        const updated: LedgerPayment = {
          ...payment,
          refundStatus: 'succeeded',
          refundRequestedAt: payment.refundRequestedAt,
          idempotencyKey: payment.idempotencyKey,
        }
        if (await replace(updated, rowKey, existing.etag)) return { kind: 'updated', payment: updated }
      }
      return exhausted()
    },

    async recordDisputeStatus(accountId, provider, checkoutId, status) {
      validateAccount(accountId)
      const rowKey = validateIdentity(provider, checkoutId)
      if (provider !== 'stripe' || !['open', 'won', 'lost'].includes(status)) throw new Error('Invalid payment dispute status.')
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const existing = await read(provider, checkoutId, rowKey)
        if (!existing || existing.payment.accountId !== accountId || !existing.payment.paidAt) return { kind: 'not_found' }
        if (existing.payment.disputeStatus === status) return { kind: 'unchanged', payment: existing.payment }
        const payment: LedgerPayment = { ...existing.payment, disputeStatus: status }
        if (await replace(payment, rowKey, existing.etag)) return { kind: 'updated', payment }
      }
      return exhausted()
    },
  }
}

let persistentLedger: Promise<PaymentLedger> | undefined

export function getPersistentPaymentLedger(): Promise<PaymentLedger> {
  persistentLedger ??= (async () => {
    const table = createTableClient(process.env.AZURE_ACCESS_TABLE_NAME || 'CourseAccess')
    await table.createTable()
    return createPaymentLedger(table)
  })().catch((error: unknown) => {
    persistentLedger = undefined
    throw error
  })
  return persistentLedger
}
