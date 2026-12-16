/* Copyright (c) 2026 Farbod Yekta */

import { parseFlexibleDate } from './dates'
import { parseAmount, roundMoney } from './money'
import type { RawTransaction } from './types'

export type ParseIssue = { line: number; message: string }

export type ParseResult = {
  transactions: RawTransaction[]
  errors: ParseIssue[]
  delimiter: ',' | ';'
}

const DATE_HEADERS = new Set(['date', 'posted', 'posted date', 'transaction date', 'trans date', 'posting date'])
const DESCRIPTION_HEADERS = new Set(['description', 'memo', 'name', 'merchant', 'payee', 'details', 'narrative'])
const AMOUNT_HEADERS = new Set(['amount', 'amt', 'value'])
const DEBIT_HEADERS = new Set(['debit', 'withdrawal', 'out'])
const CREDIT_HEADERS = new Set(['credit', 'deposit', 'in'])

export function parseCsv(text: string): ParseResult {
  const cleaned = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  if (cleaned.trim() === '') {
    return { transactions: [], errors: [{ line: 1, message: 'File is empty' }], delimiter: ',' }
  }
  const delimiter = detectDelimiter(cleaned)
  const table = parseTable(cleaned, delimiter)
  if (table.length === 0) {
    return { transactions: [], errors: [{ line: 1, message: 'File is empty' }], delimiter }
  }
  const header = table[0].cells.map((cell) => cell.trim().toLowerCase())
  const dateIndex = header.findIndex((cell) => DATE_HEADERS.has(cell))
  const descriptionIndex = header.findIndex((cell) => DESCRIPTION_HEADERS.has(cell))
  const amountIndex = header.findIndex((cell) => AMOUNT_HEADERS.has(cell))
  const debitIndex = header.findIndex((cell) => DEBIT_HEADERS.has(cell))
  const creditIndex = header.findIndex((cell) => CREDIT_HEADERS.has(cell))
  if (dateIndex < 0 || descriptionIndex < 0 || (amountIndex < 0 && debitIndex < 0 && creditIndex < 0)) {
    return {
      transactions: [],
      errors: [{ line: table[0].line, message: 'Need date, description, and amount columns' }],
      delimiter,
    }
  }

  const transactions: RawTransaction[] = []
  const errors: ParseIssue[] = []
  for (const row of table.slice(1)) {
    if (row.cells.every((cell) => cell.trim() === '')) continue
    const date = parseFlexibleDate(row.cells[dateIndex] ?? '')
    const description = (row.cells[descriptionIndex] ?? '').trim()
    const amount = amountFromRow(row.cells, amountIndex, debitIndex, creditIndex)
    if (!date) {
      errors.push({ line: row.line, message: 'Could not read the date' })
      continue
    }
    if (!description) {
      errors.push({ line: row.line, message: 'Missing description' })
      continue
    }
    if (amount === null) {
      errors.push({ line: row.line, message: 'Could not read the amount' })
      continue
    }
    if (amount === 0) continue
    transactions.push({ date, description, amount })
  }
  return { transactions, errors, delimiter }
}

function detectDelimiter(text: string): ',' | ';' {
  let commas = 0
  let semis = 0
  let quoted = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    else if (!quoted && char === ',') commas += 1
    else if (!quoted && char === ';') semis += 1
    else if (!quoted && (char === '\n' || char === '\r')) break
  }
  return semis > commas ? ';' : ','
}

type CellRow = { line: number; cells: string[] }

function parseTable(text: string, delimiter: ',' | ';'): CellRow[] {
  const rows: CellRow[] = []
  let cells: string[] = []
  let field = ''
  let quoted = false
  let line = 1
  let rowLine = 1

  const pushRow = () => {
    cells.push(field)
    field = ''
    const blank = cells.every((cell) => cell === '')
    if (!blank) rows.push({ line: rowLine, cells })
    cells = []
    rowLine = line + 1
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"'
          index += 1
        } else {
          quoted = false
        }
      } else {
        if (char === '\n') line += 1
        field += char
      }
      continue
    }
    if (char === '"') quoted = true
    else if (char === delimiter) {
      cells.push(field)
      field = ''
    } else if (char === '\n') {
      pushRow()
      line += 1
    } else {
      field += char
    }
  }
  if (field.length > 0 || cells.length > 0) pushRow()
  return rows
}

function amountFromRow(
  cells: string[],
  amountIndex: number,
  debitIndex: number,
  creditIndex: number,
): number | null {
  if (amountIndex >= 0) {
    const raw = (cells[amountIndex] ?? '').trim()
    if (!raw) return null
    return parseAmount(raw)
  }
  const debitRaw = debitIndex >= 0 ? (cells[debitIndex] ?? '').trim() : ''
  const creditRaw = creditIndex >= 0 ? (cells[creditIndex] ?? '').trim() : ''
  if (!debitRaw && !creditRaw) return null
  const debit = debitRaw ? parseAmount(debitRaw) : 0
  const credit = creditRaw ? parseAmount(creditRaw) : 0
  if (debit === null || credit === null) return null
  if (debitRaw && creditRaw) return roundMoney(-Math.abs(debit) + Math.abs(credit))
  if (debitRaw) return -Math.abs(debit)
  return Math.abs(credit)
}
