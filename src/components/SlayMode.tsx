/* Copyright (c) 2026 Farbod Yekta */
import { CHECKLIST, checksFor } from '../lib/checklist'
import { goalRatio, summarize, yearlyCost } from '../lib/calculations'
import { CYCLE_SHORT } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Settings, Subscription } from '../lib/types'

export function SlayMode({
  subs,
  settings,
  checklists,
  onSlay,
  onRestore,
  onToggle,
}: {
  subs: Subscription[]
  settings: Settings
  checklists: Record<string, boolean[]>
  onSlay: (sub: Subscription) => void
  onRestore: (sub: Subscription) => void
  onToggle: (id: string, index: number) => void
}) {
  const today = new Date()
  const summary = summarize(subs, today, settings.hourlyWage)
  const alive = subs.filter((sub) => !sub.cancelled)
  const slain = subs.filter((sub) => sub.cancelled).sort((a, b) => (b.cancelledAt ?? '').localeCompare(a.cancelledAt ?? ''))
  const ratio = goalRatio(summary.cancelledYearly, settings.yearlyGoal)

  return (
    <div className="stack">
      <header className="page-head">
        <h1 className="page-title">Slay mode</h1>
        <p className="lede">Mark one cancelled. The tracker counts the burn you cut, not a refund.</p>
      </header>
      <section className="hero slay-hero">
        <p className="eyebrow">Yearly burn you cut</p>
        <p className="hero-number" data-testid="saved-yearly">{formatMoney(summary.cancelledYearly)}</p>
        <p className="hero-sub">{formatMoney(summary.cancelledMonthly)} a month stops leaving.</p>
        {summary.realized > 0 ? <p>{formatMoney(summary.realized)} kept since you hit cancel.</p> : null}
        {summary.avoidedTrialYearly > 0 ? (
          <p>Plus {formatMoney(summary.avoidedTrialYearly)}/yr in trials you ended before they billed.</p>
        ) : null}
        {settings.yearlyGoal > 0 ? (
          <>
            <div className="meter" aria-hidden="true">
              <div className="meter-fill" style={{ width: `${Math.min(100, Math.max(0, ratio) * 100)}%` }} />
            </div>
            <p className="muted">
              {summary.cancelledYearly > settings.yearlyGoal
                ? `${formatMoney(summary.cancelledYearly)} is past the ${formatMoney(settings.yearlyGoal)} goal.`
                : `${formatMoney(summary.cancelledYearly)} of ${formatMoney(settings.yearlyGoal)} goal.`}
            </p>
          </>
        ) : null}
      </section>

      <section className="panel">
        <h2>Still breathing</h2>
        {alive.length === 0 ? <p className="muted">You cancelled the whole list. Unreal.</p> : null}
        <ul className="slay-list">
          {alive.map((sub) => (
            <li key={sub.id} className={sub.trial ? 'is-trial' : undefined}>
              <div>
                <strong>{sub.name}</strong>
                <small>
                  {formatMoney(sub.price)}/{CYCLE_SHORT[sub.cycle]} · {formatMoney(yearlyCost(sub.price, sub.cycle))}/yr
                  {sub.trial ? ' · free trial' : ''}
                </small>
              </div>
              <button type="button" className="btn btn-slay" onClick={() => onSlay(sub)}>Slay</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>The usual exit</h2>
        <p className="muted">A generic checklist. The real cancel button lives on the service, not here.</p>
        {slain.length === 0 ? <p className="muted">Nothing slain yet. The tracker fills in when you cancel one.</p> : null}
        {slain.map((sub, index) => {
          const checks = checksFor(checklists, sub.id)
          const done = checks.filter(Boolean).length
          return (
            <details key={sub.id} className="slain-block" open={index === 0}>
              <summary>
                <span>{sub.name}</span>
                <span>{formatMoney(yearlyCost(sub.price, sub.cycle))}/yr · {done}/{CHECKLIST.length}</span>
              </summary>
              <ol className="check-list">
                {CHECKLIST.map((step, stepIndex) => (
                  <li key={step.title}>
                    <label className={checks[stepIndex] ? 'check-item is-done' : 'check-item'}>
                      <input
                        type="checkbox"
                        checked={checks[stepIndex] ?? false}
                        onChange={() => onToggle(sub.id, stepIndex)}
                      />
                      <span>
                        <strong>{step.title}</strong>
                        <small>{step.detail}</small>
                      </span>
                    </label>
                  </li>
                ))}
              </ol>
              <button type="button" className="btn btn-small" onClick={() => onRestore(sub)}>Bring it back</button>
            </details>
          )
        })}
      </section>
    </div>
  )
}
