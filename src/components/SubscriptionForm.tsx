/* Copyright (c) 2026 Farbod Yekta */
import { useEffect, useRef, useState } from 'react'
import { CATEGORY_LABEL } from '../lib/categories'
import { addDays, formatISODate } from '../lib/dates'
import { CYCLE_NAME } from '../lib/format'
import { parseAmount, roundMoney } from '../lib/money'
import { CATEGORIES, CYCLES, type Subscription, type SubscriptionInput } from '../lib/types'
import { Modal } from './Modal'

export function SubscriptionForm({
  initial,
  onSubmit,
  onDelete,
  onClose,
}: {
  initial?: Subscription
  onSubmit: (input: SubscriptionInput) => void
  onDelete?: () => void
  onClose: () => void
}) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(initial?.name ?? '')
  const [price, setPrice] = useState(initial ? String(initial.price) : '')
  const [cycle, setCycle] = useState(initial?.cycle ?? 'monthly')
  const [nextRenewal, setNextRenewal] = useState(initial?.nextRenewal ?? formatISODate(addDays(new Date(), 7)))
  const [category, setCategory] = useState(initial?.category ?? 'streaming')
  const [trial, setTrial] = useState(initial?.trial ?? false)
  const [error, setError] = useState('')

  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  return (
    <Modal title={initial ? 'Edit subscription' : 'Add subscription'} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault()
          const trimmed = name.trim()
          const parsed = parseAmount(price)
          if (!trimmed) {
            setError('Give it a name.')
            return
          }
          if (parsed === null || parsed <= 0) {
            setError('Enter a price greater than zero.')
            return
          }
          if (!nextRenewal) {
            setError('Pick the next renewal date.')
            return
          }
          onSubmit({
            name: trimmed,
            price: roundMoney(parsed),
            cycle,
            nextRenewal,
            category,
            trial,
          })
          onClose()
        }}
      >
        <label className="field">
          <span>Name</span>
          <input ref={nameRef} value={name} maxLength={80} onChange={(event) => setName(event.target.value)} required />
        </label>
        <div className="split">
          <label className="field">
            <span>Price</span>
            <input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} required />
          </label>
          <label className="field">
            <span>Next renewal</span>
            <input type="date" value={nextRenewal} onChange={(event) => setNextRenewal(event.target.value)} required />
          </label>
        </div>
        <div className="field">
          <span id="cycle-label">Billing cycle</span>
          <div className="segment" role="radiogroup" aria-labelledby="cycle-label">
            {CYCLES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={cycle === option}
                className={cycle === option ? 'is-on' : ''}
                onClick={() => setCycle(option)}
              >
                {CYCLE_NAME[option]}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value as SubscriptionInput['category'])}>
            {CATEGORIES.map((option) => (
              <option key={option} value={option}>{CATEGORY_LABEL[option]}</option>
            ))}
          </select>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={trial} onChange={(event) => setTrial(event.target.checked)} />
          <span>Free trial — I am not paying yet. It stays out of the monthly burn.</span>
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <div className="actions">
          {onDelete ? (
            <button type="button" className="btn btn-ghost" onClick={onDelete}>
              Delete
            </button>
          ) : <span />}
          <button type="submit" className="btn btn-primary">{initial ? 'Save' : 'Add'}</button>
        </div>
      </form>
    </Modal>
  )
}
