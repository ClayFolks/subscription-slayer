/* Copyright (c) 2026 Farbod Yekta */
import { useMemo, useState } from 'react'
import { goalRatio, simulateBill, simulatedSavings, summarize, yearlyCost } from '../lib/calculations'
import { CYCLE_SHORT, formatHours } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Settings, Subscription } from '../lib/types'
import { NumberField } from './NumberField'

export function Simulator({
  subs,
  settings,
  onSettings,
  onSlayMany,
}: {
  subs: Subscription[]
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onSlayMany: (ids: string[]) => void
}) {
  const paying = subs.filter((sub) => !sub.cancelled && !sub.trial)
  const trials = subs.filter((sub) => !sub.cancelled && sub.trial)
  const [excluded, setExcluded] = useState<Set<string>>(() => new Set())
  const [includedTrials, setIncludedTrials] = useState<Set<string>>(() => new Set())
  const summary = useMemo(() => summarize(subs, new Date(), settings.hourlyWage), [settings.hourlyWage, subs])
  const includeIds = [
    ...paying.filter((sub) => !excluded.has(sub.id)).map((sub) => sub.id),
    ...trials.filter((sub) => includedTrials.has(sub.id)).map((sub) => sub.id),
  ]
  const sim = simulateBill(subs, includeIds, settings.hourlyWage)
  const saved = simulatedSavings(summary.cancelledYearly, sim.currentYearly, sim.simulatedYearly)
  const ratio = goalRatio(Math.max(0, saved), settings.yearlyGoal)
  const slayIds = paying.filter((sub) => excluded.has(sub.id)).map((sub) => sub.id)

  function toggle(set: Set<string>, id: string, update: (next: Set<string>) => void) {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    update(next)
  }

  return (
    <div className="stack">
      <header className="page-head">
        <h1 className="page-title">What if</h1>
        <p className="lede">Flip anything off. Nothing is cancelled until you say so.</p>
      </header>
      <div className="lab-layout">
        <div className="stack">
          <section className="panel">
            <h2>Still paying</h2>
            {paying.length === 0 ? <p className="muted">No paid subscriptions to toggle.</p> : null}
            <ul className="switch-list">
              {paying.map((sub) => {
                const kept = !excluded.has(sub.id)
                return (
                  <li key={sub.id}>
                    <label className="switch-row">
                      <input type="checkbox" checked={kept} onChange={() => toggle(excluded, sub.id, setExcluded)} />
                      <span>
                        <strong>{sub.name}</strong>
                        <small>{formatMoney(yearlyCost(sub.price, sub.cycle))}/yr · {formatMoney(sub.price)}/{CYCLE_SHORT[sub.cycle]}</small>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
          <section className="panel">
            <h2>Trials</h2>
            <p className="muted">These are not in the bill yet. Check one to see what happens if it converts.</p>
            {trials.length === 0 ? <p className="muted">No open trials.</p> : null}
            <ul className="switch-list">
              {trials.map((sub) => (
                <li key={sub.id}>
                  <label className="switch-row">
                    <input
                      type="checkbox"
                      checked={includedTrials.has(sub.id)}
                      onChange={() => toggle(includedTrials, sub.id, setIncludedTrials)}
                    />
                    <span>
                      <strong>{sub.name}</strong>
                      <small>Would add {formatMoney(yearlyCost(sub.price, sub.cycle))}/yr</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="panel lab-summary" data-testid="sim-summary">
          <h2>The new bill</h2>
          <p className="sim-now">Now {formatMoney(sim.currentMonthly)}/mo</p>
          <p className="sim-next">{formatMoney(sim.simulatedMonthly)}<span>/mo</span></p>
          <p>
            {sim.deltaYearly > 0
              ? `You would keep ${formatMoney(sim.deltaYearly)} a year.`
              : sim.deltaYearly < 0
                ? `This plan costs ${formatMoney(Math.abs(sim.deltaYearly))} more a year.`
                : 'Same burn as today.'}
          </p>
          {settings.hourlyWage > 0 ? (
            <p className="muted">
              From {formatHours(sim.hoursNow)} hours a year to {formatHours(sim.hoursNext)}.
            </p>
          ) : null}
          <NumberField
            label="Yearly goal"
            value={settings.yearlyGoal}
            max={100000000}
            prefix="$"
            onChange={(yearlyGoal) => onSettings({ yearlyGoal })}
          />
          <div className="meter" aria-hidden="true">
            <div className="meter-fill" style={{ width: `${Math.min(100, Math.max(0, ratio) * 100)}%` }} />
          </div>
          <p className="muted">
            {settings.yearlyGoal > 0
              ? saved > settings.yearlyGoal
                ? `${formatMoney(saved)} is past the ${formatMoney(settings.yearlyGoal)} goal.`
                : `${formatMoney(Math.max(0, saved))} toward ${formatMoney(settings.yearlyGoal)} if you do this.`
              : 'Set a goal to see the meter.'}
          </p>
          <button type="button" className="btn btn-slay" disabled={slayIds.length === 0} onClick={() => onSlayMany(slayIds)}>
            Slay the ones I turned off
          </button>
        </aside>
      </div>
    </div>
  )
}
