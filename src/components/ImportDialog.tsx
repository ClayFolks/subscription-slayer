/* Copyright (c) 2026 Farbod Yekta */
import { useState } from 'react'
import { CATEGORY_LABEL } from '../lib/categories'
import { parseCsv } from '../lib/csv'
import { confidenceLabel, detectRecurring, isTrackedName, type RecurringSuggestion } from '../lib/detect'
import { CYCLE_SHORT } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Subscription, SubscriptionInput } from '../lib/types'
import { publicUrl } from '../lib/url'
import { Modal } from './Modal'

type Reviewed = RecurringSuggestion & { selected: boolean; duplicate: boolean }

export function ImportDialog({
  subs,
  onAdd,
  onClose,
}: {
  subs: Subscription[]
  onAdd: (items: SubscriptionInput[]) => void
  onClose: () => void
}) {
  const [filename, setFilename] = useState('')
  const [rowCount, setRowCount] = useState(0)
  const [errors, setErrors] = useState(0)
  const [suggestions, setSuggestions] = useState<Reviewed[] | null>(null)
  const [message, setMessage] = useState('')

  async function readText(text: string, name: string) {
    const parsed = parseCsv(text)
    const reviewed = detectRecurring(parsed.transactions).map((item) => {
      const duplicate = isTrackedName(item.name, subs)
      return { ...item, duplicate, selected: !duplicate && item.confidence >= 0.65 }
    })
    reviewed.sort((a, b) => Number(a.duplicate) - Number(b.duplicate) || b.confidence - a.confidence)
    setFilename(name)
    setRowCount(parsed.transactions.length)
    setErrors(parsed.errors.length)
    setSuggestions(reviewed)
    setMessage(parsed.transactions.length === 0 ? 'No transactions found in that file.' : '')
  }

  async function readFile(file: File) {
    await readText(await file.text(), file.name)
  }

  return (
    <Modal title="Import a CSV" onClose={onClose}>
      <p className="muted">
        Parsing happens in the browser. Repeating charges with a steady gap get suggested. The sample file is fictional.
      </p>
      <div
        className="drop"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          const file = event.dataTransfer.files[0]
          if (file) void readFile(file)
        }}
      >
        <div className="actions wrap">
          <label className="btn btn-primary">
            Choose CSV
            <input
              className="sr-only"
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void readFile(file)
                event.target.value = ''
              }}
            />
          </label>
          <button
            type="button"
            className="btn"
            data-testid="load-sample"
            onClick={() => {
              void fetch(publicUrl('sample-transactions.csv'))
                .then((response) => response.text())
                .then((text) => readText(text, 'sample-transactions.csv'))
                .catch(() => setMessage('Could not load the sample file.'))
            }}
          >
            Load sample
          </button>
          <a className="text-btn" href={publicUrl('sample-transactions.csv')} download>
            Download sample
          </a>
        </div>
      </div>
      {message ? <p className="form-error">{message}</p> : null}
      {suggestions ? (
        <div className="stack" data-testid="suggestion-list">
          <p>
            <strong>{filename}</strong> · {rowCount} transactions · {suggestions.length} look like subscriptions
            {errors > 0 ? ` · ${errors} rows skipped` : ''}
          </p>
          {suggestions.length === 0 ? (
            <p className="muted">No repeating charges. Subscriptions usually show up at least twice with a steady gap.</p>
          ) : (
            <ul className="suggest-list">
              {suggestions.map((item) => (
                <li key={item.normalizedKey} className={item.duplicate ? 'suggest is-known' : 'suggest'}>
                  <label>
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={() => {
                        setSuggestions((current) => current?.map((row) => (
                          row.normalizedKey === item.normalizedKey ? { ...row, selected: !row.selected } : row
                        )) ?? null)
                      }}
                    />
                    <span>
                      <strong>{item.name}</strong>
                      <small>
                        {formatMoney(item.price)}/{CYCLE_SHORT[item.cycle]} · {CATEGORY_LABEL[item.category]} · {item.occurrences} charges · {confidenceLabel(item.confidence)}
                        {item.duplicate ? ' · already tracked' : ''}
                      </small>
                    </span>
                  </label>
                  <span className="bar" aria-hidden="true"><span style={{ width: `${Math.round(item.confidence * 100)}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
          <div className="actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!suggestions.some((item) => item.selected)}
              onClick={() => {
                const items = suggestions.filter((item) => item.selected).map((item) => ({
                  name: item.name,
                  price: item.price,
                  cycle: item.cycle,
                  nextRenewal: item.nextRenewal,
                  category: item.category,
                  trial: false,
                }))
                onAdd(items)
                onClose()
              }}
            >
              Add selected
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
