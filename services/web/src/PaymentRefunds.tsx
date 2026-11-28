import { useEffect, useState } from 'react'
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle } from '@fluentui/react-components'
import type { RefundApi, RefundPayment } from './billingApi'

function providerName(provider: RefundPayment['provider']): string {
  return provider === 'stripe' ? 'Card payment' : 'USDC payment'
}

function statusText(payment: RefundPayment): string {
  if (!payment.paidAt) return 'Waiting for payment confirmation'
  if (payment.disputeStatus === 'open') return 'Payment dispute in progress'
  if (payment.disputeStatus === 'lost') return 'Payment dispute was lost'
  if (payment.status === 'pending') return 'Refund request pending'
  if (payment.status === 'succeeded') return 'Refund completed'
  if (payment.status === 'failed') return 'Refund failed — contact the course administrator'
  return payment.eligible ? 'Refund request available for 24 hours after payment' : '24-hour refund window has passed'
}

export function PaymentRefunds({ api }: { api?: RefundApi }) {
  const [payments, setPayments] = useState<RefundPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<RefundPayment | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refresh = async () => {
    if (!api) return
    setLoading(true)
    setError(null)
    try {
      setPayments(await api.listPayments())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Payment history could not be loaded.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!api) return
    let active = true
    const loadPayments = async () => {
      try {
        const result = await api.listPayments()
        if (active) setPayments(result)
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Payment history could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadPayments()
    return () => { active = false }
  }, [api])

  if (!api || (payments.length === 0 && !loading && !error)) return null

  const request = async (payment: RefundPayment) => {
    setBusyId(payment.checkoutId)
    setConfirming(null)
    setNotice(null)
    setError(null)
    try {
      const status = await api.requestRefund(payment)
      setNotice(status === 'succeeded' ? 'Your refund is complete.'
        : status === 'failed' ? 'The payment provider reported that the refund failed. Contact the course administrator.'
          : 'The refund is pending with the payment provider. You can check its status here.')
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The refund request could not be completed.')
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="payment-refunds content-width" aria-labelledby="payment-refunds-title">
      <h2 id="payment-refunds-title">Payments and refunds</h2>
      <p>Request a refund within 24 hours of payment. Refunds are processed by your payment provider; legal or provider rules may require exceptions.</p>
      {loading && payments.length === 0 && <p role="status">Loading payment history…</p>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {payments.length > 0 && (
        <ul>
          {payments.map(payment => (
            <li key={`${payment.provider}:${payment.checkoutId}`}>
              <span>
                <strong>{providerName(payment.provider)}</strong>
                {payment.paidAt && <small> · Paid {new Date(payment.paidAt).toLocaleString()}</small>}
                <small className="payment-refund-status">{statusText(payment)}</small>
              </span>
              {(payment.eligible || payment.status === 'pending') && (
                <Button appearance="secondary" size="small"
                  disabled={busyId !== null}
                  onClick={() => payment.status === 'pending' ? void request(payment) : setConfirming(payment)}>
                  {busyId === payment.checkoutId ? 'Checking…' : payment.status === 'pending' ? 'Check refund status' : 'Request refund'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Dialog open={confirming !== null} onOpenChange={(_, data) => { if (!data.open) setConfirming(null) }}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Confirm refund request</DialogTitle>
            <DialogContent>
              Request a refund for this {confirming ? providerName(confirming.provider).toLowerCase() : 'payment'}?
              If completed, access backed only by this payment will be removed. This request cannot be cancelled.
            </DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={() => setConfirming(null)}>Keep payment</Button>
              <Button appearance="primary" onClick={() => confirming && void request(confirming)}>Request refund</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </section>
  )
}
