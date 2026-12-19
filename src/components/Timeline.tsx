/* Copyright (c) 2026 Farbod Yekta */
import { useState } from 'react'
import { CATEGORY_LABEL, CATEGORY_TINT } from '../lib/categories'
import { upcomingRenewals, type RenewalItem } from '../lib/calculations'
import { CYCLE_SHORT, formatDayHeading } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Subscription } from '../lib/types'
import { ProPill, requirePro, usePro } from '../pro'

export function Timeline({ subs, onExport }: { subs: Subscription[]; onExport: () => void }) {
  const pro = usePro()
  const [days, setDays] = useState<7 | 30>(7)
  const today = new Date()
  const items = upcomingRenewals(subs, today, days)
  const groups = new Map<string, RenewalItem[]>()
  for (const item of items) {
    const list = groups.get(item.due) ?? []
    list.push(item)
    groups.set(item.due, list)
  }

  return (
    <div className="stack">
      <header className="page-head row-between">
        <div>
          <h1 className="page-title">Renewals</h1>
          <p className="lede">Free trials stay highlighted so they do not convert in the background.</p>
        </div>
        <button type="button" className="btn" onClick={onExport} data-testid="export-ics">
          Export .ics {!pro ? <ProPill /> : null}
        </button>
      </header>
      <div className="segment" role="group" aria-label="Window">
        <button type="button" className={days === 7 ? 'is-on' : ''} aria-pressed={days === 7} onClick={() => setDays(7)}>
          7 days
        </button>
        <button type="button" className={days === 30 ? 'is-on' : ''} aria-pressed={days === 30} onClick={() => {
            if (!pro && !requirePro('30-day renewal timeline')) return
            setDays(30)
          }}>
          30 days {!pro ? <ProPill /> : null}
        </button>
      </div>
      {items.length === 0 ? <div className="empty"><p>Nothing renews in the next {days} days.</p></div> : null}
      <div className="timeline">
        {[...groups.entries()].map(([due, rows]) => (
          <section key={due} className="day-group">
            <h2 className="day-label">{rows.some((row) => row.overdue) ? 'Overdue · ' : ''}{formatDayHeading(due)}</h2>
            <ul>
              {rows.map((row) => (
                <li key={row.id} className={`renewal${row.trial ? ' is-trial' : ''}${row.overdue ? ' is-overdue' : ''}`}>
                  <span className="chip" style={{ background: CATEGORY_TINT[row.category] }}>{CATEGORY_LABEL[row.category]}</span>
                  <strong>{row.name}</strong>
                  <span>{formatMoney(row.price)}/{CYCLE_SHORT[row.cycle]}</span>
                  {row.trial ? <span className="trial-pill">{row.overdue ? 'Trial overdue' : 'Free trial'}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
