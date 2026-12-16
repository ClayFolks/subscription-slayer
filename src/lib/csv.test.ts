/* Copyright (c) 2026 Farbod Yekta */
import { describe, expect, it } from 'vitest'
import { parseCsv } from './csv'
import { parseFlexibleDate } from './dates'
import { parseAmount } from './money'

describe('parseAmount', () => {
  it('reads currency, thousands separators, and accounting negatives', () => {
    expect(parseAmount('$15.99')).toBe(15.99)
    expect(parseAmount('($1,234.50)')).toBe(-1234.5)
    expect(parseAmount('-15.99')).toBe(-15.99)
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('nope')).toBeNull()
  })
})

describe('parseFlexibleDate', () => {
  it('accepts ISO and US dates, and swaps impossible months', () => {
    expect(parseFlexibleDate('2026-03-15')).toBe('2026-03-15')
    expect(parseFlexibleDate('03/15/2026')).toBe('2026-03-15')
    expect(parseFlexibleDate('15/03/2026')).toBe('2026-03-15')
    expect(parseFlexibleDate('03/15/26')).toBe('2026-03-15')
    expect(parseFlexibleDate('2026-02-31')).toBeNull()
    expect(parseFlexibleDate('2026-03-15 14:22:00')).toBe('2026-03-15')
  })
})

describe('parseCsv', () => {
  it('keeps commas that sit inside quotes', () => {
    const parsed = parseCsv('Date,Description,Amount\n2026-01-02,"LATE OWL MARKET, SOUTH",-12.40\n')
    expect(parsed.errors).toEqual([])
    expect(parsed.transactions[0]).toEqual({
      date: '2026-01-02',
      description: 'LATE OWL MARKET, SOUTH',
      amount: -12.4,
    })
  })

  it('reads debit and credit columns', () => {
    const parsed = parseCsv('Posted,Payee,Debit,Credit\n01/15/2026,NEONFLIX,15.99,\n01/31/2026,KINOKO STUDIO PAYROLL,,1840\n')
    expect(parsed.transactions.map((row) => row.amount)).toEqual([-15.99, 1840])
    expect(parsed.transactions[0]?.date).toBe('2026-01-15')
  })

  it('detects semicolons, strips a BOM, and skips blank or zero rows', () => {
    expect(parseCsv('Date;Description;Amount\n2026-02-01;NEONFLIX;-15.99\n').delimiter).toBe(';')
    const parsed = parseCsv('\uFEFFDate,Description,Amount\r\n2026-01-01,NEONFLIX,-1\r\n\r\n2026-01-02,ZERO,0\r\nnot-a-date,X,-2\r\n')
    expect(parsed.transactions).toHaveLength(1)
    expect(parsed.errors).toEqual([{ line: 5, message: 'Could not read the date' }])
  })

  it('reports a missing header or an empty file', () => {
    expect(parseCsv('Hello,World\n1,2\n').errors[0]?.message).toMatch(/Need date/)
    expect(parseCsv('   \n').errors[0]?.message).toMatch(/empty/i)
  })
})
