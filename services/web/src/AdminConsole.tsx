import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Button } from '@fluentui/react-components'
import { ArrowSyncRegular, DismissRegular } from '@fluentui/react-icons'
import {
  billingIntervals,
  formatPrice,
  isAccountId,
  isMembershipActive,
  parseMemberGrant,
  parsePricingSettings,
  supportedCurrencies,
  toMajorUnits,
  toUnitAmount,
  type AccessMode,
  type BillingInterval,
  type AppStore,
  type CheckoutProvider,
  type CurrencyCode,
  type Membership,
  type MembershipSource,
  type ParseResult,
  type PricingAdminView,
  type PricingSettings,
} from '../../api/src/billing/pricing'
import type { CourseAccess } from '../../api/src/course/access'
import type { Course } from '../../api/src/course/course'
import type { AdminApi } from './billingApi'
import { AccountIdField } from './AccountIdField'

type Draft = Omit<PricingSettings, 'unitAmount'> & { price: string }
type Feedback = { ok: boolean; text: string } | null

const intervalLabels: Record<BillingInterval, string> = {
  'one-time': 'One-time payment (lifetime access)',
  month: 'Monthly subscription',
  year: 'Yearly subscription',
}

const providerNames: Record<CheckoutProvider, string> = {
  stripe: 'Stripe (cards)',
  coinbase: 'Coinbase (USDC)',
}

const sourceTitles: Record<MembershipSource, string> = {
  admin: 'Admin grant',
  stripe: 'Stripe checkout',
  coinbase: 'Crypto checkout',
  'google-play': 'Google Play purchase',
  apple: 'App Store purchase',
}

const sourceDescriptions: Record<MembershipSource, string> = {
  admin: 'Granted by an admin',
  stripe: 'Paid via Stripe',
  coinbase: 'Paid with crypto via Coinbase',
  'google-play': 'Bought in the Android app through Google Play',
  apple: 'Bought in the iPhone or iPad app through the App Store',
}

const appStoreNames: Record<AppStore, string> = {
  'google-play': 'Google Play',
  apple: 'App Store',
}

const currencyCodes = Object.keys(supportedCurrencies) as CurrencyCode[]

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function toDraft(settings: PricingSettings): Draft {
  return {
    productName: settings.productName,
    price: toMajorUnits(settings.unitAmount, settings.currency).toFixed(supportedCurrencies[settings.currency].digits),
    currency: settings.currency,
    interval: settings.interval,
    accessMode: settings.accessMode,
    freeTrackIds: [...settings.freeTrackIds],
  }
}

function parseDraft(draft: Draft, knownTrackIds: ReadonlySet<string>): ParseResult<PricingSettings> {
  const digits = supportedCurrencies[draft.currency].digits
  const text = draft.price.trim().replace(',', '.')
  const pattern = digits === 0 ? /^\d+$/ : new RegExp(`^\\d+(\\.\\d{1,${digits}})?$`)
  if (!pattern.test(text)) {
    return { ok: false, error: digits === 0 ? 'Enter a whole-number price, for example 5000.' : 'Enter a price such as 49 or 49.99.' }
  }
  return parsePricingSettings({ ...draft, unitAmount: toUnitAmount(Number(text), draft.currency) }, knownTrackIds)
}

function sameSettings(a: PricingSettings, b: PricingSettings): boolean {
  return a.productName === b.productName && a.unitAmount === b.unitAmount && a.currency === b.currency &&
    a.interval === b.interval && a.accessMode === b.accessMode &&
    [...a.freeTrackIds].sort().join() === [...b.freeTrackIds].sort().join()
}

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : ''
}

function memberState(member: Membership): { label: string; tone: string } {
  if (isMembershipActive(member)) return { label: 'Active', tone: 'active' }
  if (member.status === 'active') return { label: 'Expired', tone: 'expired' }
  if (member.status === 'revoked') return { label: 'Revoked', tone: 'revoked' }
  return { label: 'Ended', tone: 'ended' }
}

const shortId = (accountId: string) => `${accountId.slice(0, 10)}…${accountId.slice(-6)}`

type AdminConsoleProps = {
  api: AdminApi
  access: CourseAccess
  course: Course
  onClose: () => void
  onAccessChanged?: () => void
}

export function AdminConsole({ api, access, course, onClose, onAccessChanged }: AdminConsoleProps) {
  const { learningTracks, lessons } = course
  const knownTrackIds = useMemo(() => new Set<string>(learningTracks.map(track => track.id)), [learningTracks])
  const [reload, setReload] = useState(0)
  const [view, setView] = useState<PricingAdminView | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState<Feedback>(null)
  const [members, setMembers] = useState<Membership[] | null>(null)
  const [membersError, setMembersError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [grantForm, setGrantForm] = useState({ accountId: '', note: '', expiresOn: '' })
  const [granting, setGranting] = useState(false)
  const [grantFeedback, setGrantFeedback] = useState<Feedback>(null)
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null)
  const [rowBusy, setRowBusy] = useState<string | null>(null)
  const [rowError, setRowError] = useState<string | null>(null)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))

  useEffect(() => {
    let active = true
    api.getPricing().then(
      result => {
        if (!active) return
        setView(result)
        setDraft(toDraft(result.settings))
      },
      (error: unknown) => { if (active) setLoadError(errorText(error, 'Pricing could not be loaded.')) },
    )
    api.listMembers().then(
      result => { if (active) setMembers(result) },
      (error: unknown) => { if (active) setMembersError(errorText(error, 'Members could not be loaded.')) },
    )
    return () => { active = false }
  }, [api, reload])

  const reloadAll = () => {
    setLoadError(null)
    setMembersError(null)
    setRowError(null)
    setReload(count => count + 1)
  }

  const parsed = draft ? parseDraft(draft, knownTrackIds) : null
  const dirty = Boolean(draft && view && (!parsed?.ok || !sameSettings(parsed.value, view.settings)))
  const freeLessonCount = draft
    ? learningTracks.filter(track => draft.freeTrackIds.includes(track.id)).reduce((total, track) => total + track.lessonIds.length, 0)
    : 0
  const updateDraft = (change: Partial<Draft>) => {
    setDraft(current => current && { ...current, ...change })
    setSaveFeedback(null)
  }
  const toggleFreeTrack = (trackId: string, checked: boolean) => {
    if (!draft) return
    const next = new Set(draft.freeTrackIds)
    if (checked) next.add(trackId)
    else next.delete(trackId)
    updateDraft({ freeTrackIds: learningTracks.map(track => track.id).filter(id => next.has(id)) })
  }

  const savePricing = async (event: FormEvent) => {
    event.preventDefault()
    if (!parsed?.ok || saving) return
    setSaving(true)
    setSaveFeedback(null)
    try {
      const result = await api.savePricing(parsed.value)
      setView(result)
      setDraft(toDraft(result.settings))
      setSaveFeedback({ ok: true, text: 'Saved. Every learner sees the new settings within a minute.' })
      onAccessChanged?.()
    } catch (error) {
      setSaveFeedback({ ok: false, text: errorText(error, 'Pricing could not be saved.') })
    } finally {
      setSaving(false)
    }
  }

  const upsertMember = (member: Membership) => {
    setMembers(current => [member, ...(current ?? []).filter(item => item.accountId !== member.accountId)])
    if (member.accountId === access.accountId) onAccessChanged?.()
  }

  const grantAccountId = grantForm.accountId.trim().toLowerCase()
  const grantMember = async (event: FormEvent) => {
    event.preventDefault()
    if (granting) return
    if (!isAccountId(grantAccountId)) {
      setGrantFeedback({ ok: false, text: 'Paste the 64-character account ID the learner sees on their free-plan banner or a locked lesson.' })
      return
    }
    const grant = parseMemberGrant({ note: grantForm.note, expiresAt: grantForm.expiresOn || null })
    if (!grant.ok) {
      setGrantFeedback({ ok: false, text: grant.error })
      return
    }
    setGranting(true)
    setGrantFeedback(null)
    try {
      const member = await api.grantMember(grantAccountId, grant.value)
      upsertMember(member)
      setGrantForm({ accountId: '', note: '', expiresOn: '' })
      setGrantFeedback({
        ok: true,
        text: member.expiresAt ? `Full access granted through ${formatDate(member.expiresAt)}.` : 'Full access granted with no end date.',
      })
    } catch (error) {
      setGrantFeedback({ ok: false, text: errorText(error, 'Access could not be granted.') })
    } finally {
      setGranting(false)
    }
  }

  const runRowAction = async (member: Membership, action: 'revoke' | 'restore') => {
    setRowBusy(member.accountId)
    setRowError(null)
    try {
      const expiresAt = member.expiresAt && Date.parse(member.expiresAt) > Date.now() ? member.expiresAt : null
      upsertMember(action === 'revoke'
        ? await api.revokeMember(member.accountId)
        : await api.grantMember(member.accountId, { note: member.note, expiresAt }))
      setConfirmRevoke(null)
    } catch (error) {
      setRowError(errorText(error, 'The membership could not be updated.'))
    } finally {
      setRowBusy(null)
    }
  }

  const query = filter.trim().toLowerCase()
  const visibleMembers = (members ?? []).filter(member =>
    !query || member.accountId.includes(query) || member.note.toLowerCase().includes(query))
  const activeMembers = (members ?? []).filter(member => isMembershipActive(member)).length
  const saved = view?.settings

  return (
    <section className="admin-console content-width" aria-labelledby="admin-heading">
      <div className="admin-heading">
        <div>
          <span className="eyebrow">Course administration</span>
          <h1 id="admin-heading">Pricing and paid access</h1>
          <p>Set what the full course costs, choose which paths stay free, and give people full access.</p>
        </div>
        <div className="admin-heading-actions">
          <Button appearance="subtle" icon={<ArrowSyncRegular />} onClick={reloadAll}>Refresh</Button>
          <Button appearance="secondary" icon={<DismissRegular />} onClick={onClose}>Close</Button>
        </div>
      </div>

      <dl className="admin-summary" aria-label="Current access settings">
        <div>
          <dt>Access</dt>
          <dd>{saved ? saved.accessMode === 'paid' ? 'Paid plan active' : 'Open to everyone' : '…'}</dd>
          <small>{saved ? saved.accessMode === 'paid' ? 'Free paths plus paid full course' : 'Every signed-in learner reads every lesson' : 'Loading'}</small>
        </div>
        <div>
          <dt>Price</dt>
          <dd>{saved ? formatPrice(saved.unitAmount, saved.currency, saved.interval) : '…'}</dd>
          <small>{saved?.productName ?? 'Loading'}</small>
        </div>
        <div>
          <dt>Paid members</dt>
          <dd>{members ? activeMembers : '…'}</dd>
          <small>{members ? `${members.length} total records` : 'Loading'}</small>
        </div>
        <div>
          <dt>Online checkout</dt>
          <dd>{view ? view.checkoutProviders.length > 0 ? 'Connected' : 'Not configured' : '…'}</dd>
          <small>{view ? view.checkoutProviders.length > 0 ? view.checkoutProviders.map(provider => providerNames[provider]).join(' + ') : 'Manual grants only' : 'Loading'}</small>
          {view && view.appStores.length > 0 && <small>In-app: {view.appStores.map(store => appStoreNames[store]).join(' + ')}</small>}
        </div>
      </dl>

      {loadError && (
        <div className="admin-alert" role="alert">
          <span>{loadError}</span>
          <Button appearance="secondary" size="small" onClick={reloadAll}>Try again</Button>
        </div>
      )}

      <div className="admin-grid">
        <form className="admin-card pricing-form" onSubmit={event => void savePricing(event)} aria-labelledby="pricing-heading">
          <span className="section-kicker">Step 1</span>
          <h2 id="pricing-heading">Price and access</h2>
          {!draft ? <p role="status">{loadError ? 'Pricing is unavailable.' : 'Loading pricing…'}</p> : (
            <>
              <fieldset className="access-mode-options">
                <legend>Who can read the full course?</legend>
                {(['open', 'paid'] as AccessMode[]).map(mode => (
                  <label key={mode} className={draft.accessMode === mode ? 'selected' : ''}>
                    <input type="radio" name="access-mode" value={mode} checked={draft.accessMode === mode}
                      onChange={() => updateDraft({ accessMode: mode })} />
                    <span>
                      <strong>{mode === 'open' ? 'Open course' : 'Paid course'}</strong>
                      <small>{mode === 'open'
                        ? 'Every signed-in learner can read every lesson. No paywall.'
                        : 'Free paths stay open. Everything else needs full access.'}</small>
                    </span>
                  </label>
                ))}
              </fieldset>

              <label className="admin-field">
                <span>Product name</span>
                <input value={draft.productName} maxLength={80} onChange={event => updateDraft({ productName: event.target.value })} />
                <small>Shown to learners, on the checkout page, and on receipts.</small>
              </label>

              <div className="price-row">
                <label className="admin-field">
                  <span>Price</span>
                  <input value={draft.price} inputMode="decimal" autoComplete="off"
                    onChange={event => updateDraft({ price: event.target.value })} />
                </label>
                <label className="admin-field">
                  <span>Currency</span>
                  <select value={draft.currency} onChange={event => updateDraft({ currency: event.target.value as CurrencyCode })}>
                    {currencyCodes.map(code => <option key={code} value={code}>{code.toUpperCase()}</option>)}
                  </select>
                </label>
                <label className="admin-field">
                  <span>Billing</span>
                  <select value={draft.interval} onChange={event => updateDraft({ interval: event.target.value as BillingInterval })}>
                    {billingIntervals.map(interval => <option key={interval} value={interval}>{intervalLabels[interval]}</option>)}
                  </select>
                </label>
              </div>

              <fieldset className="free-track-options">
                <legend>Free learning paths</legend>
                <p>{freeLessonCount} of {lessons.length} lessons stay free when the course is paid.</p>
                {learningTracks.map(track => (
                  <label key={track.id}>
                    <input type="checkbox" checked={draft.freeTrackIds.includes(track.id)}
                      onChange={event => toggleFreeTrack(track.id, event.target.checked)} />
                    <span>{track.title}</span>
                    <small>{track.lessonIds.length} {track.lessonIds.length === 1 ? 'lesson' : 'lessons'}</small>
                  </label>
                ))}
              </fieldset>

              <div className={`price-preview ${parsed?.ok ? '' : 'invalid'}`} aria-live="polite">
                <span>Learners will see</span>
                {parsed?.ok
                  ? <strong>{formatPrice(parsed.value.unitAmount, parsed.value.currency, parsed.value.interval)}</strong>
                  : <strong role="alert">{parsed?.error}</strong>}
                {parsed?.ok && parsed.value.accessMode === 'open' && <small>The price is saved but not charged while the course is open.</small>}
              </div>

              <div className="admin-form-footer">
                <Button appearance="primary" type="submit" disabled={!dirty || !parsed?.ok || saving}>
                  {saving ? 'Saving…' : 'Save pricing'}
                </Button>
                {dirty && saved && <Button appearance="subtle" onClick={() => { setDraft(toDraft(saved)); setSaveFeedback(null) }}>Discard changes</Button>}
                <span className={`admin-feedback ${saveFeedback?.ok === false ? 'error' : ''}`} role="status">
                  {saveFeedback?.text ?? (saved?.updatedAt ? `Last saved ${formatDate(saved.updatedAt)}` : 'Using the default settings')}
                </span>
              </div>
              {view && view.checkoutProviders.length === 0 && (
                <p className="admin-hint">
                  Online checkout is off. Learners on the free plan are asked to send you their account ID. To accept card payments,
                  add <code>STRIPE_SECRET_KEY</code>, <code>STRIPE_WEBHOOK_SECRET</code>, and <code>WEB_ORIGIN</code> to the API settings.
                  To accept crypto (USDC) through Coinbase Business, add <code>COINBASE_API_KEY_ID</code>, <code>COINBASE_API_KEY_SECRET</code>,
                  {' '}<code>COINBASE_WEBHOOK_SECRET</code>, and <code>WEB_ORIGIN</code>. Either one works on its own.
                </p>
              )}
            </>
          )}
        </form>

        <div className="admin-card members-panel" aria-labelledby="members-heading">
          <span className="section-kicker">Step 2</span>
          <h2 id="members-heading">Paid members</h2>
          <p>Checkout purchases appear here automatically. Grant access by hand for invoices, teams, scholarships, or complimentary seats.</p>

          <form className="grant-form" onSubmit={event => void grantMember(event)}>
            <label className="admin-field">
              <span>Learner account ID</span>
              <input value={grantForm.accountId} spellCheck={false} autoComplete="off" placeholder="64-character ID"
                onChange={event => { setGrantForm(form => ({ ...form, accountId: event.target.value })); setGrantFeedback(null) }} />
            </label>
            <div className="grant-row">
              <label className="admin-field">
                <span>Note <small>(optional)</small></span>
                <input value={grantForm.note} maxLength={120} placeholder="Invoice 1042 · Acme team"
                  onChange={event => setGrantForm(form => ({ ...form, note: event.target.value }))} />
              </label>
              <label className="admin-field">
                <span>Access ends <small>(optional)</small></span>
                <input type="date" min={today} value={grantForm.expiresOn}
                  onChange={event => setGrantForm(form => ({ ...form, expiresOn: event.target.value }))} />
              </label>
            </div>
            <div className="admin-form-footer">
              <Button appearance="primary" type="submit" disabled={granting || !grantAccountId}>
                {granting ? 'Granting…' : 'Grant full access'}
              </Button>
              <span className={`admin-feedback ${grantFeedback?.ok === false ? 'error' : ''}`} role="status">
                {grantFeedback?.text ?? 'Leave the end date empty for ongoing access. Access ends at 23:59 UTC on the chosen day.'}
              </span>
            </div>
          </form>

          <div className="member-tools">
            <label className="admin-field">
              <span className="visually-hidden">Filter members</span>
              <input type="search" value={filter} placeholder="Filter by account ID or note" onChange={event => setFilter(event.target.value)} />
            </label>
          </div>
          {membersError && <p className="admin-feedback error" role="alert">{membersError}</p>}
          {rowError && <p className="admin-feedback error" role="alert">{rowError}</p>}
          {!members ? (!membersError && <p role="status">Loading members…</p>) : visibleMembers.length === 0 ? (
            <p className="member-empty">{members.length === 0 ? 'No paid members yet.' : 'No members match that filter.'}</p>
          ) : (
            <ul className="member-list">
              {visibleMembers.map(member => {
                const state = memberState(member)
                const active = state.tone === 'active'
                const busy = rowBusy === member.accountId
                return (
                  <li key={member.accountId} className="member-row">
                    <div className="member-main">
                      <div className="member-title">
                        <span className={`member-status ${state.tone}`}>{state.label}</span>
                        <strong>{member.note || sourceTitles[member.source]}</strong>
                        {member.accountId === access.accountId && <span className="member-you">You</span>}
                      </div>
                      <code title={member.accountId}>{shortId(member.accountId)}</code>
                      <small>
                        {sourceDescriptions[member.source]} · since {formatDate(member.grantedAt)} ·{' '}
                        {member.expiresAt ? `${active ? 'ends' : 'ended'} ${formatDate(member.expiresAt)}` : 'no end date'}
                      </small>
                    </div>
                    <div className="member-actions">
                      {active && confirmRevoke === member.accountId ? (
                        <>
                          <Button appearance="primary" size="small" disabled={busy} onClick={() => void runRowAction(member, 'revoke')}>
                            {busy ? 'Revoking…' : 'Confirm revoke'}
                          </Button>
                          <Button appearance="subtle" size="small" disabled={busy} onClick={() => setConfirmRevoke(null)}>Cancel</Button>
                        </>
                      ) : active ? (
                        <Button appearance="secondary" size="small" onClick={() => setConfirmRevoke(member.accountId)}>Revoke</Button>
                      ) : (
                        <Button appearance="secondary" size="small" disabled={busy} onClick={() => void runRowAction(member, 'restore')}>
                          {busy ? 'Restoring…' : 'Restore access'}
                        </Button>
                      )}
                    </div>
                    {active && confirmRevoke === member.accountId && member.source === 'stripe' && (
                      <p className="member-hint">Also cancel the subscription in Stripe; otherwise a renewal can restore access.</p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="admin-card admin-self">
        <div>
          <span className="section-kicker">Your administrator account</span>
          <p>Administrators always see every lesson. Add more administrators with the <code>Course.Admin</code> app role, or list their account IDs in <code>COURSE_ADMIN_ACCOUNT_IDS</code>.</p>
        </div>
        <AccountIdField accountId={access.accountId} label="Your account ID" />
      </div>
    </section>
  )
}
