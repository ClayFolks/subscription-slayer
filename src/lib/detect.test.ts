/* Copyright (c) 2026 Farbod Yekta */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseCsv } from './csv'
import { addDays, formatISODate, parseISODate } from './dates'
import { amountsClose, confidenceLabel, detectRecurring, isTrackedName, normalizeMerchant } from './detect'
import type { RawTransaction, Subscription } from './types'

const today = parseISODate('2026-12-15')

function charge(date: string, description: string, amount: number): RawTransaction {
  return { date, description, amount }
}

function series(start: string, step: number, count: number, description: string, amount: number): RawTransaction[] {
  const rows: RawTransaction[] = []
  let cursor = parseISODate(start)
  for (let index = 0; index < count; index += 1) {
    rows.push({ date: formatISODate(cursor), description, amount })
    cursor = addDays(cursor, step)
  }
  return rows
}

describe('normalizeMerchant', () => {
  it('strips processor noise, ids, and a trailing state', () => {
    expect(normalizeMerchant('NEONFLIX.COM*NY 8005550142')).toBe('NEONFLIX')
    expect(normalizeMerchant('WAVEFORM MUSIC 8775550199 CA')).toBe('WAVEFORM MUSIC')
    expect(normalizeMerchant('SQ *MOTHLIGHT COFFEE AUSTIN TX')).toBe('MOTHLIGHT COFFEE AUSTIN')
    expect(normalizeMerchant('REP ROOM GYM 1044')).toBe('REP ROOM GYM')
    expect(normalizeMerchant('CRATE & ROOT')).toBe('CRATE AND ROOT')
  })
})

describe('detectRecurring', () => {
  it('scores a clean monthly series', () => {
    const found = detectRecurring(series('2026-01-01', 30, 3, 'NEONFLIX.COM', -10), parseISODate('2026-04-15'))
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({
      name: 'Neonflix',
      price: 10,
      cycle: 'monthly',
      confidence: 0.88,
      occurrences: 3,
      category: 'streaming',
    })
    expect(confidenceLabel(0.88)).toBe('High')
  })

  it('reaches full confidence at six identical charges', () => {
    const found = detectRecurring(series('2026-01-01', 30, 6, 'NEONFLIX', -10), parseISODate('2026-08-01'))
    expect(found[0]?.confidence).toBe(1)
  })

  it('classifies weekly, quarterly, and yearly gaps', () => {
    expect(detectRecurring(series('2026-01-01', 7, 8, 'SNACKLOOP SNACKS', -7.5), parseISODate('2026-03-01'))[0]).toMatchObject({
      cycle: 'weekly',
      price: 7.5,
      category: 'food',
    })
    expect(detectRecurring(series('2026-01-01', 91, 4, 'ORBIT READER', -18), parseISODate('2026-12-01'))[0]?.cycle).toBe('quarterly')
    expect(detectRecurring(series('2024-12-10', 365, 2, 'RIDGELINE CLUB', -59), today)[0]).toMatchObject({
      cycle: 'yearly',
      confidence: 0.67,
      category: 'other',
    })
  })

  it('ignores biweekly crates, one-offs, irregular totals, and payroll', () => {
    expect(detectRecurring(series('2026-01-01', 14, 8, 'CRATE AND ROOT', -18), parseISODate('2026-06-01'))).toEqual([])
    expect(detectRecurring([charge('2026-05-02', 'LOWPASS HEADPHONES', -79)], today)).toEqual([])
    expect(
      detectRecurring(
        [
          charge('2026-01-01', 'LATE OWL MARKET', -4),
          charge('2026-01-31', 'LATE OWL MARKET', -40),
          charge('2026-03-02', 'LATE OWL MARKET', -9),
          charge('2026-04-01', 'LATE OWL MARKET', -70),
        ],
        parseISODate('2026-05-01'),
      ),
    ).toEqual([])
    const mixed = detectRecurring(
      [
        ...series('2026-01-03', 30, 4, 'NEONFLIX', -15.99),
        charge('2026-01-31', 'KINOKO STUDIO PAYROLL', 1840),
        charge('2026-03-02', 'KINOKO STUDIO PAYROLL', 1840),
      ],
      parseISODate('2026-06-01'),
    ).map((item) => item.name)
    expect(mixed).toContain('Neonflix')
    expect(mixed.join(' ')).not.toMatch(/Payroll|Kinoko/i)
  })

  it('treats an all-positive file as expenses and still drops payroll', () => {
    const names = detectRecurring(
      [...series('2026-01-03', 30, 4, 'NEONFLIX', 15.99), ...series('2026-01-31', 30, 4, 'KINOKO STUDIO PAYROLL', 1840)],
      parseISODate('2026-06-01'),
    ).map((item) => item.name)
    expect(names).toContain('Neonflix')
    expect(names.join(' ')).not.toMatch(/Payroll|Kinoko/i)
  })

  it('uses the latest price after a plan change', () => {
    const found = detectRecurring(
      [
        charge('2026-08-07', 'BYTEBOARD', -8),
        charge('2026-09-07', 'BYTEBOARD', -8),
        charge('2026-10-07', 'BYTEBOARD', -8),
        charge('2026-11-07', 'BYTEBOARD', -12),
        charge('2026-12-07', 'BYTEBOARD', -12),
      ],
      today,
    )
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ price: 12, occurrences: 2, cycle: 'monthly', nextRenewal: '2027-01-07', category: 'software' })
  })

  it('collapses a retry posted the next day and still sees a skipped month', () => {
    const retry = detectRecurring(
      [
        charge('2026-01-01', 'NEONFLIX', -10),
        charge('2026-01-02', 'NEONFLIX', -10),
        charge('2026-02-01', 'NEONFLIX', -10),
        charge('2026-03-01', 'NEONFLIX', -10),
      ],
      parseISODate('2026-03-15'),
    )
    expect(retry[0]).toMatchObject({ occurrences: 3, cycle: 'monthly' })
    const skipped = detectRecurring(
      [
        charge('2026-01-01', 'NEONFLIX', -10),
        charge('2026-01-31', 'NEONFLIX', -10),
        charge('2026-03-02', 'NEONFLIX', -10),
        charge('2026-05-01', 'NEONFLIX', -10),
        charge('2026-05-31', 'NEONFLIX', -10),
      ],
      parseISODate('2026-06-15'),
    )
    expect(skipped[0]?.cycle).toBe('monthly')
    expect(amountsClose(15.99, 16.2)).toBe(true)
    expect(amountsClose(8, 12)).toBe(false)
  })

  it('does not treat a cancelled subscription as already tracked', () => {
    const subs: Subscription[] = [
      {
        id: '1',
        name: 'Neonflix',
        price: 15.99,
        cycle: 'monthly',
        nextRenewal: '2026-12-18',
        category: 'streaming',
        trial: false,
        cancelled: true,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]
    expect(isTrackedName('NEONFLIX.COM', subs)).toBe(false)
    subs[0].cancelled = false
    expect(isTrackedName('NEONFLIX.COM', subs)).toBe(true)
  })
})

describe('sample csv', () => {
  it('finds the fictional subscriptions and skips the noise', () => {
    const csv = readFileSync(fileURLToPath(new URL('../../public/sample-transactions.csv', import.meta.url)), 'utf8')
    const parsed = parseCsv(csv)
    expect(parsed.errors).toEqual([])
    expect(parsed.transactions.length).toBeGreaterThan(80)
    expect(parsed.transactions.some((row) => row.description === 'LATE OWL MARKET, SOUTH')).toBe(true)
    const found = detectRecurring(parsed.transactions, today)
    const byName = new Map(found.map((item) => [item.name, item]))
    expect(byName.get('Neonflix')).toMatchObject({ cycle: 'monthly', price: 15.99, category: 'streaming' })
    expect(byName.get('Waveform Music')).toMatchObject({ price: 10.99, category: 'music' })
    expect(byName.get('Rep Room Gym')).toMatchObject({ price: 32, nextRenewal: '2026-12-16', category: 'fitness' })
    expect(byName.get('Northstar Cloud')).toMatchObject({ price: 4.99, category: 'cloud' })
    expect(byName.get('Orbit Reader')).toMatchObject({ cycle: 'quarterly', price: 18, category: 'news' })
    expect(byName.get('Ridgeline Club')).toMatchObject({ cycle: 'yearly', price: 59, category: 'other' })
    expect(byName.get('Snackloop Snacks')).toMatchObject({ cycle: 'weekly', price: 7.5, category: 'food' })
    expect(byName.get('Byteboard')).toMatchObject({ price: 12, cycle: 'monthly', nextRenewal: '2027-01-07' })
    const keys = found.map((item) => item.normalizedKey).join(' | ')
    expect(keys).not.toMatch(/MOTHLIGHT|LATE OWL|LOWPASS|ROVE|KINOKO|PAYROLL|CRATE/)
  })
})
