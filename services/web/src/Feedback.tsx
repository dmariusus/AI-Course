import { useState } from 'react'
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger, Field, Input, Textarea,
} from '@fluentui/react-components'
import { ChatRegular } from '@fluentui/react-icons'
import type { FeedbackApi } from './feedbackApi'

const maxLength = 4000

export function FeedbackButton({ api }: { api: FeedbackApi }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [replyTo, setReplyTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const change = (next: boolean) => {
    setOpen(next)
    if (!next && sent) {
      setMessage('')
      setReplyTo('')
      setSent(false)
    }
    if (!next) setError(null)
  }

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await api.send(message.trim(), replyTo)
      setSent(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your feedback could not be sent.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(_, data) => change(data.open)}>
      <DialogTrigger disableButtonEnhancement>
        <Button appearance="secondary" size="small" icon={<ChatRegular />} aria-label="Send feedback">
          <span className="manage-access-label">Feedback</span>
        </Button>
      </DialogTrigger>
      <DialogSurface>
        <form onSubmit={event => { event.preventDefault(); if (!busy && message.trim()) void submit() }}>
          <DialogBody>
            <DialogTitle>Send feedback</DialogTitle>
            <DialogContent className="feedback-dialog">
              {sent ? (
                <p role="status">Thank you — your feedback was sent.</p>
              ) : (
                <>
                  <p>Your message is emailed privately to the course author, together with an anonymous account reference.</p>
                  <Field label="Message" required hint={`${message.length}/${maxLength}`}>
                    <Textarea value={message} maxLength={maxLength} rows={6} resize="vertical"
                      onChange={(_, data) => setMessage(data.value)} />
                  </Field>
                  <Field label="Reply email (optional)" hint="Included only if you want a reply.">
                    <Input type="email" value={replyTo} maxLength={254} onChange={(_, data) => setReplyTo(data.value)} />
                  </Field>
                  {error && <p role="alert">{error}</p>}
                </>
              )}
            </DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={() => change(false)}>{sent ? 'Close' : 'Cancel'}</Button>
              {!sent && (
                <Button appearance="primary" type="submit" disabled={busy || !message.trim()}>
                  {busy ? 'Sending…' : 'Send'}
                </Button>
              )}
            </DialogActions>
          </DialogBody>
        </form>
      </DialogSurface>
    </Dialog>
  )
}
