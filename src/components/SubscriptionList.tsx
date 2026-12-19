/* Copyright (c) 2026 Farbod Yekta */
import { useMemo, useState } from 'react'
import { CATEGORY_LABEL } from '../lib/categories'
import { sortSubscriptions } from '../lib/calculations'
import { CATEGORIES, type Category, type Subscription } from '../lib/types'
import { SubCard } from './SubCard'
import { ProPill, usePro } from '../pro'

type Status = 'all' | 'paying' | 'trial' | 'slain'

export function SubscriptionList({
  subs,
  category,
  onCategory,
  onAdd,
  onImport,
  onEdit,
  onSlay,
  onRestore,
}: {
  subs: Subscription[]
  category: Category | 'all'
  onCategory: (category: Category | 'all') => void
  onAdd: () => void
  onImport: () => void
  onEdit: (sub: Subscription) => void
  onSlay: (sub: Subscription) => void
  onRestore: (sub: Subscription) => void
}) {
  const pro = usePro()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status>('all')
  const today = useMemo(() => new Date(), [])
  const present = CATEGORIES.filter((item) => subs.some((sub) => sub.category === item))
  const visible = sortSubscriptions(
    subs.filter((sub) => {
      if (query.trim() && !sub.name.toLowerCase().includes(query.trim().toLowerCase())) return false
      if (status === 'paying' && (sub.cancelled || sub.trial)) return false
      if (status === 'trial' && (!sub.trial || sub.cancelled)) return false
      if (status === 'slain' && !sub.cancelled) return false
      if (category !== 'all' && sub.category !== category) return false
      return true
    }),
    today,
  )

  return (
    <div className="stack">
      <header className="page-head">
        <h1 className="page-title">Subscriptions</h1>
        <p className="lede">{subs.length} on this device. Edit the price, the date, or the trial flag.</p>
      </header>
      <div className="toolbar">
        <input
          className="search"
          placeholder="Search"
          aria-label="Search subscriptions"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="actions">
          <button type="button" className="btn" onClick={onImport}>Import CSV {!pro ? <ProPill /> : null}</button>
          <button type="button" className="btn btn-primary" onClick={onAdd}>Add</button>
        </div>
      </div>
      <div className="chip-row" role="toolbar" aria-label="Status">
        {(['all', 'paying', 'trial', 'slain'] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={status === option ? 'chip is-on' : 'chip'}
            aria-pressed={status === option}
            onClick={() => setStatus(option)}
          >
            {option === 'all' ? 'All' : option === 'paying' ? 'Paying' : option === 'trial' ? 'Trials' : 'Slain'}
          </button>
        ))}
      </div>
      <div className="chip-row" role="toolbar" aria-label="Category">
        <button type="button" className={category === 'all' ? 'chip is-on' : 'chip'} aria-pressed={category === 'all'} onClick={() => onCategory('all')}>
          All types
        </button>
        {present.map((item) => (
          <button
            key={item}
            type="button"
            className={category === item ? 'chip is-on' : 'chip'}
            aria-pressed={category === item}
            onClick={() => onCategory(item)}
          >
            {CATEGORY_LABEL[item]}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <div className="empty">
          <p>Nothing matches. Add one, or import a bank CSV.</p>
        </div>
      ) : (
        <div className="sub-grid">
          {visible.map((sub) => (
            <SubCard
              key={sub.id}
              sub={sub}
              today={today}
              onEdit={() => onEdit(sub)}
              onSlay={() => onSlay(sub)}
              onRestore={() => onRestore(sub)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
