/* Copyright (c) 2026 Farbod Yekta */
import { CATEGORY_LABEL, CATEGORY_TINT } from '../lib/categories'
import { monthlyCost } from '../lib/calculations'
import { CYCLE_SHORT, formatRelative } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Subscription } from '../lib/types'

export function SubCard({
  sub,
  today,
  onEdit,
  onSlay,
  onRestore,
}: {
  sub: Subscription
  today: Date
  onEdit: () => void
  onSlay: () => void
  onRestore: () => void
}) {
  const monthly = monthlyCost(sub.price, sub.cycle)
  return (
    <article className={`sub-card${sub.cancelled ? ' is-slain' : ''}${sub.trial && !sub.cancelled ? ' is-trial' : ''}`}>
      <header>
        <h3>{sub.name}</h3>
        <span className="chip" style={{ background: CATEGORY_TINT[sub.category] }}>{CATEGORY_LABEL[sub.category]}</span>
      </header>
      <p className="price">
        {formatMoney(sub.price)}
        <span>/{CYCLE_SHORT[sub.cycle]}</span>
      </p>
      <p className="muted">
        {sub.cycle === 'monthly' ? null : `${formatMoney(monthly)}/mo · `}
        {sub.cancelled
          ? `Slain ${sub.cancelledAt ? formatRelative(sub.cancelledAt, today).toLowerCase() : ''}`.trim()
          : formatRelative(sub.trial ? sub.nextRenewal : sub.nextRenewal, today)}
        {sub.trial && !sub.cancelled ? ' · free trial' : ''}
      </p>
      {sub.cancelled ? <span className="stamp">Slain</span> : null}
      {sub.trial && !sub.cancelled ? <span className="trial-pill">Free trial</span> : null}
      <div className="card-actions">
        <button type="button" className="btn btn-small" onClick={onEdit}>Edit</button>
        {sub.cancelled ? (
          <button type="button" className="btn btn-small" onClick={onRestore}>Restore</button>
        ) : (
          <button type="button" className="btn btn-small btn-slay" onClick={onSlay}>Slay</button>
        )}
      </div>
    </article>
  )
}
