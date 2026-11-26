import { useId, useState } from 'react'
import { Button } from '@fluentui/react-components'
import { CopyRegular } from '@fluentui/react-icons'

export function AccountIdField({ accountId, label = 'Your account ID' }: { accountId: string; label?: string }) {
  const id = useId()
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(accountId)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }
  return (
    <div className="account-id-field">
      <label htmlFor={id}>{label}</label>
      <div>
        <input id={id} readOnly value={accountId} spellCheck={false} onFocus={event => event.currentTarget.select()} />
        <Button appearance="secondary" size="small" icon={<CopyRegular />} onClick={() => void copy()}>
          {status === 'copied' ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <span role="status">{status === 'failed' ? 'Copying is blocked here. Select the ID and copy it manually.' : ''}</span>
    </div>
  )
}
