/* Copyright (c) 2026 Farbod Yekta */
import { CATEGORY_LABEL, CATEGORY_STROKE } from '../lib/categories'
import { goalRatio, summarize, upcomingRenewals } from '../lib/calculations'
import { CYCLE_SHORT, formatHours, formatRelative } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Category, Settings, Subscription } from '../lib/types'
import { Donut } from './Donut'
import { ProLock, ProPill, usePro } from '../pro'
import { NumberField } from './NumberField'

export function Dashboard({
  subs,
  settings,
  onSettings,
  onAdd,
  onImport,
  onCategory,
  onOpenRenewals,
  onOpenSlay,
}: {
  subs: Subscription[]
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onAdd: () => void
  onImport: () => void
  onCategory: (category: Category) => void
  onOpenRenewals: () => void
  onOpenSlay: () => void
}) {
  const pro = usePro()
  const today = new Date()
  const summary = summarize(subs, today, settings.hourlyWage)
  const soon = upcomingRenewals(subs, today, 7).slice(0, 4)
  const ratio = goalRatio(summary.cancelledYearly, settings.yearlyGoal)
  const chartLabel = summary.byCategory.length
    ? summary.byCategory.map((item) => `${CATEGORY_LABEL[item.category]} ${item.percent} percent`).join(', ')
    : 'No paid subscriptions yet'

  return (
    <div className="stack">
      <section className="hero">
        <p className="eyebrow">Still billing you</p>
        <h1 className="hero-number" data-testid="monthly-total">
          <span className="sr-only">Monthly total </span>
          {formatMoney(summary.monthly)}
        </h1>
        <p className="hero-sub">
          a month · <strong data-testid="yearly-total">{formatMoney(summary.yearly)}</strong> a year
        </p>
        {summary.trialCount > 0 ? (
          <p className="trial-note">
            {summary.trialCount} free {summary.trialCount === 1 ? 'trial' : 'trials'} could add{' '}
            {formatMoney(summary.trialMonthly)}/mo if you let them convert.
          </p>
      ) : null}
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            Add subscription
          </button>
          <button type="button" className="btn" onClick={onImport}>
            Import CSV {!pro ? <ProPill /> : null}
          </button>
        </div>
      </section>

      {!pro ? (
        <div className="grid-2">
          <ProLock feature="Category donut chart" title="By category" text="The category donut chart is part of Pro." />
          <ProLock feature="Hours-of-work view" title="Hours of work" text="See what your subscriptions cost in hours of work. Part of Pro." />
        </div>
      ) : null}
      {pro ? (
      <div className="grid-2">
        <section className="panel">
          <h2>By category</h2>
          <div className="donut-wrap">
            <Donut
              label={chartLabel}
              slices={summary.byCategory.map((item) => ({
                label: CATEGORY_LABEL[item.category],
                value: item.yearly,
                color: CATEGORY_STROKE[item.category],
              }))}
            />
            {summary.byCategory.length === 0 ? <p className="muted">Nothing in the burn yet.</p> : null}
            <div className="legend">
              {summary.byCategory.map((item) => (
                <button key={item.category} type="button" className="legend-btn" onClick={() => onCategory(item.category)}>
                  <span className="swatch" style={{ background: CATEGORY_STROKE[item.category] }} />
                  <span>{CATEGORY_LABEL[item.category]}</span>
                  <span>{formatMoney(item.monthly)}</span>
                  <span>{item.percent}%</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="panel hours">
          <h2>Hours of work</h2>
          <NumberField
            label="Your hourly wage"
            value={settings.hourlyWage}
            max={10000}
            prefix="$"
            testId="wage-input"
            onChange={(hourlyWage) => onSettings({ hourlyWage })}
          />
          {settings.hourlyWage > 0 ? (
            <div className="stat-row">
              <p className="stat">
                <strong data-testid="hours-month">{formatHours(summary.hoursMonth)}</strong>
                <span>hours this month</span>
              </p>
              <p className="stat">
                <strong data-testid="hours-year">{formatHours(summary.hoursYear)}</strong>
                <span>hours this year</span>
              </p>
              <p className="stat">
                <strong>{formatHours(summary.workWeeks)}</strong>
                <span>work weeks</span>
              </p>
            </div>
          ) : (
            <p>Add an hourly wage to see what this stack costs in time.</p>
          )}
        </section>
      </div>
      ) : null}

      <div className="grid-2">
        <section className="panel">
          <div className="row-between">
            <h2>Next 7 days</h2>
            <button type="button" className="text-btn" onClick={onOpenRenewals}>
              All renewals
            </button>
          </div>
          {soon.length === 0 ? <p className="muted">Clear skies. Nothing renews this week.</p> : null}
          <ul className="upcoming-list">
            {soon.map((item) => (
              <li key={item.id} className={item.trial ? 'is-trial' : undefined}>
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.trial ? 'Free trial · ' : ''}{formatRelative(item.due, today)}</small>
                </span>
                <span>{formatMoney(item.price)}/{CYCLE_SHORT[item.cycle]}</span>
              </li>
            ))}
          </ul>
        </section>

        {!pro ? (
          <ProLock feature="Savings goal" title="Savings goal" text="Set a yearly savings goal and track the burn you cut. Part of Pro." />
      ) : null}
        {pro ? (
        <section className="panel goal">
          <div className="row-between">
            <h2>Savings goal</h2>
            <button type="button" className="text-btn" onClick={onOpenSlay}>
              {summary.slainCount} slain
            </button>
          </div>
          <NumberField
            label="Yearly goal"
            value={settings.yearlyGoal}
            max={100000000}
            prefix="$"
            testId="goal-input"
            onChange={(yearlyGoal) => onSettings({ yearlyGoal })}
          />
          <div
            className="meter"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={settings.yearlyGoal || 0}
            aria-valuenow={summary.cancelledYearly}
            aria-label="Yearly burn cut toward the savings goal"
          >
            <div className="meter-fill" style={{ width: `${Math.min(100, Math.max(0, ratio) * 100)}%` }} />
          </div>
          <p className="muted">
            {settings.yearlyGoal > 0
              ? `${formatMoney(summary.cancelledYearly)} of ${formatMoney(settings.yearlyGoal)} cut from your yearly burn.`
              : 'Set a yearly goal and the meter starts moving when you slay something.'}
          </p>
          {summary.realized > 0 ? <p className="muted">{formatMoney(summary.realized)} kept since you hit cancel.</p> : null}
        </section>
        ) : null}
      </div>
    </div>
  )
}
