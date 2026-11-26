import { useCallback, useEffect, useState } from 'react'
import type { CourseAccess } from '../../api/src/course/access'
import { verifyStorePurchase, type AccessNotice, type StoreBillingControls } from './billingApi'
import { channelPolicy, connectStoreBilling, storeNames, type StoreBridge, type StoreChannel } from './storeChannel'

type Connection = { key: string; bridge: StoreBridge | null; price: string | null }

type StoreBillingOptions = {
  channel: StoreChannel
  access: CourseAccess
  getAccessToken: () => Promise<string>
  refreshAccess: () => void
}

const errorText = (error: unknown, fallback: string) => error instanceof Error && error.message ? error.message : fallback

// Drives in-app purchases in the Google Play and App Store builds. Other channels get no controls.
export function useStoreBilling({ channel, access, getAccessToken, refreshAccess }: StoreBillingOptions) {
  const { store } = channelPolicy(channel)
  const offered = store !== null && access.plan === 'free'
  const productId = store ? access.pricing.storeProductIds[store] ?? null : null
  const key = offered && store && productId ? `${store}:${productId}` : null
  const [connection, setConnection] = useState<Connection | null>(null)
  const [busy, setBusy] = useState<StoreBillingControls['busy']>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<AccessNotice | null>(null)

  useEffect(() => {
    if (!key || !store || !productId) return
    let cancelled = false
    void (async () => {
      const bridge = await connectStoreBilling(store).catch(() => null)
      if (cancelled) return
      setConnection({ key, bridge, price: null })
      if (!bridge) return
      const price = await bridge.getPrice(productId).catch(() => null)
      if (!cancelled && price) setConnection({ key, bridge, price })
    })()
    return () => { cancelled = true }
  }, [key, store, productId])

  const current = connection?.key === key ? connection : null
  const bridge = current?.bridge ?? null
  const storeName = store ? storeNames[store] : ''

  const unlocked = useCallback(() => {
    setNotice({ tone: 'success', text: 'Purchase confirmed. Every lesson is now unlocked — enjoy the full course.' })
    refreshAccess()
  }, [refreshAccess])

  const pendingNotice: AccessNotice = {
    tone: 'warning',
    text: `Your payment is waiting for approval from ${storeName}. Once it goes through, choose Restore purchases to unlock the course.`,
  }

  const purchase = async () => {
    if (!bridge || !productId || busy) return
    setBusy('purchase')
    setError(null)
    setNotice(null)
    try {
      const outcome = await bridge.purchase(productId, access.accountId)
      if (outcome.kind === 'cancelled') {
        setNotice({ tone: 'info', text: 'The purchase was cancelled and you were not charged.' })
        return
      }
      if (outcome.kind === 'pending') {
        setNotice(pendingNotice)
        return
      }
      let status: 'active' | 'pending'
      try {
        status = await verifyStorePurchase(await getAccessToken(), outcome.proof)
      } catch (verifyError) {
        await outcome.settle(false).catch(() => undefined)
        setError(`${errorText(verifyError, 'The purchase could not be confirmed.')} Your purchase is safe; choose Restore purchases to try again without paying twice.`)
        return
      }
      await outcome.settle(true).catch(() => undefined)
      if (status === 'pending') setNotice(pendingNotice)
      else unlocked()
    } catch (purchaseError) {
      setError(errorText(purchaseError, `${storeName} could not complete the purchase.`))
    } finally {
      setBusy(null)
    }
  }

  const restore = async () => {
    if (!bridge || !productId || busy) return
    setBusy('restore')
    setError(null)
    setNotice(null)
    try {
      const proofs = await bridge.restore(productId)
      let pending = false
      let lastError: unknown = null
      for (const proof of proofs) {
        try {
          const status = await verifyStorePurchase(await getAccessToken(), proof)
          if (status === 'active') {
            unlocked()
            return
          }
          pending = true
        } catch (verifyError) {
          lastError = verifyError
        }
      }
      if (pending) setNotice(pendingNotice)
      else if (lastError) setError(errorText(lastError, 'Your purchase could not be restored.'))
      else setNotice({ tone: 'info', text: `No earlier purchase of this course was found for your ${storeName} account.` })
    } catch (restoreError) {
      setError(errorText(restoreError, 'Your purchases could not be loaded.'))
    } finally {
      setBusy(null)
    }
  }

  const controls: StoreBillingControls | undefined = offered && store ? {
    store,
    status: !key ? 'unavailable' : !current ? 'connecting' : bridge ? 'ready' : 'unavailable',
    price: current?.price ?? null,
    busy,
    error,
    purchase: () => void purchase(),
    restore: () => void restore(),
  } : undefined

  return { controls, notice, dismissNotice: () => setNotice(null) }
}
