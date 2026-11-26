// Which storefront launched the app, what each store allows, and adapters for the store billing bridges.
import { appAccountTokenFor, type AppStore } from '../../api/src/billing/pricing'

export const storeChannels = ['web', 'microsoft', 'google-play', 'apple', 'amazon'] as const
export type StoreChannel = typeof storeChannels[number]

export const channelKey = 'ai-for-everyone.store-channel'

export function isStoreChannel(value: unknown): value is StoreChannel {
  return typeof value === 'string' && (storeChannels as readonly string[]).includes(value)
}

export type ChannelPolicy = {
  // web: Stripe and Coinbase checkout; store: the store's own billing; none: no purchase option at all.
  billing: 'web' | 'store' | 'none'
  store: AppStore | null
  // Google Play, Apple, and Amazon builds must not point buyers to other ways to pay, including invoices.
  mentionOtherPayments: boolean
}

// Microsoft Store lets non-game apps keep their own checkout, so it behaves like the website.
// Amazon in-app purchasing needs native SDK code, so Amazon builds sell nothing and only honor existing access.
export function channelPolicy(channel: StoreChannel): ChannelPolicy {
  if (channel === 'google-play' || channel === 'apple') return { billing: 'store', store: channel, mentionOtherPayments: false }
  if (channel === 'amazon') return { billing: 'none', store: null, mentionOtherPayments: false }
  return { billing: 'web', store: null, mentionOtherPayments: true }
}

export const storeNames: Record<AppStore, string> = {
  'google-play': 'Google Play',
  apple: 'the App Store',
}

function remember(channel: StoreChannel) {
  try {
    sessionStorage.setItem(channelKey, channel)
  } catch {
    // Without session storage the channel is detected again on each page load.
  }
}

// Store builds launch /launch.html?store=<channel> (or /?store=<channel>), which survives the sign-in redirects in sessionStorage.
export function detectStoreChannel(): StoreChannel {
  const url = new URL(window.location.href)
  const requested = url.searchParams.get('store')
  if (requested !== null) {
    url.searchParams.delete('store')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
    if (isStoreChannel(requested)) {
      remember(requested)
      return requested
    }
  }
  try {
    const saved = sessionStorage.getItem(channelKey)
    if (isStoreChannel(saved)) return saved
  } catch {
    // Fall through to detection.
  }
  const detected: StoreChannel = document.referrer.startsWith('app-info://platform/microsoft-store') ? 'microsoft'
    : document.referrer.startsWith('android-app://') ? 'google-play'
      // The PWABuilder iOS shell sets this cookie on every request it makes.
      : /(?:^|;\s*)app-platform=/.test(document.cookie) ? 'apple'
        : 'web'
  if (detected !== 'web') remember(detected)
  return detected
}

export type StorePurchaseProof =
  | { store: 'google-play'; purchaseToken: string }
  | { store: 'apple'; transactionId: string }

export type StorePurchaseOutcome =
  | { kind: 'cancelled' }
  | { kind: 'pending' }
  // settle closes the store's payment sheet once the API has accepted or rejected the purchase.
  | { kind: 'purchased'; proof: StorePurchaseProof; settle: (accepted: boolean) => Promise<void> }

export type StoreBridge = {
  store: AppStore
  getPrice: (productId: string) => Promise<string | null>
  purchase: (productId: string, accountId: string) => Promise<StorePurchaseOutcome>
  restore: (productId: string) => Promise<StorePurchaseProof[]>
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

// Google Play Billing in a Trusted Web Activity, through the Digital Goods API and Payment Request.
const playBillingMethod = 'https://play.google.com/billing'

type DigitalGoodsService = {
  getDetails: (itemIds: string[]) => Promise<{ itemId: string; price?: { currency: string; value: string } }[]>
  listPurchases: () => Promise<{ itemId: string; purchaseToken: string }[]>
}
type DigitalGoodsWindow = Window & { getDigitalGoodsService?: (method: string) => Promise<DigitalGoodsService | null> }

function formatStorePrice(price: { currency: string; value: string } | undefined): string | null {
  if (!price) return null
  const amount = Number(price.value)
  if (!Number.isFinite(amount)) return null
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: price.currency }).format(amount)
  } catch {
    return `${price.value} ${price.currency}`
  }
}

async function connectGooglePlay(): Promise<StoreBridge | null> {
  const { getDigitalGoodsService } = window as DigitalGoodsWindow
  if (typeof getDigitalGoodsService !== 'function' || typeof PaymentRequest === 'undefined') return null
  const service = await getDigitalGoodsService(playBillingMethod).catch(() => null)
  if (!service) return null
  return {
    store: 'google-play',
    getPrice: async productId => formatStorePrice((await service.getDetails([productId])).find(item => item.itemId === productId)?.price),
    purchase: async productId => {
      const request = new PaymentRequest(
        [{ supportedMethods: playBillingMethod, data: { sku: productId } }],
        // Google Play shows its own price; Payment Request still requires a total.
        { total: { label: 'Total', amount: { currency: 'USD', value: '0' } } },
      )
      let response: PaymentResponse
      try {
        response = await request.show()
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return { kind: 'cancelled' }
        throw error
      }
      const details: unknown = response.details
      const purchaseToken = isRecord(details) && typeof details.purchaseToken === 'string' ? details.purchaseToken : ''
      if (!purchaseToken) {
        await response.complete('fail')
        throw new Error('Google Play did not return a purchase receipt.')
      }
      return {
        kind: 'purchased',
        proof: { store: 'google-play', purchaseToken },
        settle: accepted => response.complete(accepted ? 'success' : 'fail'),
      }
    },
    restore: async productId => (await service.listPurchases())
      .filter(item => item.itemId === productId && item.purchaseToken)
      .map(item => ({ store: 'google-play', purchaseToken: item.purchaseToken })),
  }
}

// StoreKit in the PWABuilder iOS shell, which exchanges messages with the page through WebKit message handlers and window events.
type MessageHandler = { postMessage: (message: unknown) => void }
type AppleHandlers = Record<'iap-products-request' | 'iap-purchase-request' | 'iap-transactions-request', MessageHandler>
const appleQueryTimeoutMs = 20_000
// The payment sheet waits on the buyer, including Face ID and password prompts.
const applePurchaseTimeoutMs = 10 * 60_000

function appleHandlers(): AppleHandlers | null {
  const handlers = (window as Window & { webkit?: { messageHandlers?: Record<string, MessageHandler | undefined> } }).webkit?.messageHandlers
  const products = handlers?.['iap-products-request']
  const purchase = handlers?.['iap-purchase-request']
  const transactions = handlers?.['iap-transactions-request']
  return products && purchase && transactions
    ? { 'iap-products-request': products, 'iap-purchase-request': purchase, 'iap-transactions-request': transactions }
    : null
}

function nextBridgeEvent(names: string[], timeoutMs: number): Promise<{ name: string; detail: unknown }> {
  return new Promise((resolve, reject) => {
    const finish = (result?: { name: string; detail: unknown }) => {
      window.clearTimeout(timer)
      names.forEach(name => window.removeEventListener(name, listener))
      if (result) resolve(result)
      else reject(new Error('The App Store did not respond. Check your connection and try again.'))
    }
    const listener = (event: Event) => {
      const raw = (event as CustomEvent<unknown>).detail
      let detail = raw
      if (typeof raw === 'string') {
        try {
          detail = JSON.parse(raw)
        } catch {
          detail = raw
        }
      }
      finish({ name: event.type, detail })
    }
    const timer = window.setTimeout(() => finish(), timeoutMs)
    names.forEach(name => window.addEventListener(name, listener))
  })
}

function appleTransactionId(transaction: unknown): string | null {
  if (!isRecord(transaction)) return null
  const id = String(transaction.transactionId ?? transaction.originalTransactionId ?? '')
  return /^\d{1,32}$/.test(id) ? id : null
}

function connectApple(): StoreBridge | null {
  const handlers = appleHandlers()
  if (!handlers) return null
  const restore = async (productId: string): Promise<StorePurchaseProof[]> => {
    const result = nextBridgeEvent(['iap-transactions-result'], appleQueryTimeoutMs)
    handlers['iap-transactions-request'].postMessage('request')
    const { detail } = await result
    return (Array.isArray(detail) ? detail : [])
      .filter(item => isRecord(item) && item.productId === productId)
      .map(appleTransactionId)
      .filter((id): id is string => id !== null)
      .map(transactionId => ({ store: 'apple', transactionId }))
  }
  return {
    store: 'apple',
    getPrice: async productId => {
      const result = nextBridgeEvent(['iap-products-result'], appleQueryTimeoutMs)
      handlers['iap-products-request'].postMessage([productId])
      const { detail } = await result
      const product = (Array.isArray(detail) ? detail : []).find(item =>
        isRecord(item) && (item.id === productId || (isRecord(item.attributes) && item.attributes.offerName === productId)))
      const offers = isRecord(product) && isRecord(product.attributes) && Array.isArray(product.attributes.offers) ? product.attributes.offers : []
      const price: unknown = isRecord(offers[0]) ? offers[0].priceFormatted : null
      return typeof price === 'string' && price ? price : null
    },
    purchase: async (productId, accountId) => {
      const outcome = nextBridgeEvent(['iap-purchase-transaction', 'iap-purchase-result'], applePurchaseTimeoutMs)
      // The app account token lets the API confirm the purchase was made for this signed-in account.
      handlers['iap-purchase-request'].postMessage(JSON.stringify({ productID: productId, quantity: 1, userUUID: appAccountTokenFor(accountId) }))
      const { name, detail } = await outcome
      const settle = async () => {}
      if (name === 'iap-purchase-transaction') {
        const transactionId = appleTransactionId(detail)
        if (!transactionId) throw new Error('The App Store returned an unreadable receipt. Use Restore purchases to try again.')
        return { kind: 'purchased', proof: { store: 'apple', transactionId }, settle }
      }
      if (detail === 'canceled' || detail === 'cancelled') return { kind: 'cancelled' }
      if (detail === 'pending') return { kind: 'pending' }
      if (detail !== 'success') throw new Error('The App Store could not complete the purchase. You were not charged.')
      // Success without a transaction event: read the entitlement back from StoreKit.
      const [proof] = await restore(productId)
      if (!proof) throw new Error('The purchase finished, but its receipt is not available yet. Use Restore purchases in a moment.')
      return { kind: 'purchased', proof, settle }
    },
    restore,
  }
}

export async function connectStoreBilling(store: AppStore): Promise<StoreBridge | null> {
  return store === 'google-play' ? connectGooglePlay() : connectApple()
}
