/* Copyright (c) 2026 Farbod Yekta */

import { guessCategory } from './categories'
import { addCycle, daysBetween, formatISODate, parseISODate, startOfDay } from './dates'
import { roundMoney } from './money'
import type { BillingCycle, Category, RawTransaction, Subscription } from './types'

export const MIN_CONFIDENCE = 0.5

const CYCLE_BANDS: { cycle: BillingCycle; days: number; tolerance: number; slack: number }[] = [
  { cycle: 'weekly', days: 7, tolerance: 2, slack: 3 },
  { cycle: 'monthly', days: 30, tolerance: 4, slack: 6 },
  { cycle: 'quarterly', days: 91, tolerance: 10, slack: 15 },
  { cycle: 'yearly', days: 365, tolerance: 20, slack: 25 },
]

const NOISE = new Set([
  'POS', 'DEBIT', 'CREDIT', 'VISA', 'MASTERCARD', 'AMEX', 'ACH', 'WEB', 'PURCHASE', 'PYMT',
  'PAYMENT', 'RECURRING', 'CHECKCARD', 'CARD', 'SQ', 'TST', 'HTTP', 'HTTPS', 'COM', 'WWW',
  'INC', 'LLC', 'CO', 'APP', 'SUBSCRIPTION', 'MEMBERSHIP', 'ONLINE', 'ANNUAL',
])

const STATES = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DC', 'DE', 'FL', 'GA', 'HI', 'IA', 'ID', 'IL', 'IN',
  'KS', 'KY', 'LA', 'MA', 'MD', 'ME', 'MI', 'MN', 'MO', 'MS', 'MT', 'NC', 'ND', 'NE', 'NH', 'NJ',
  'NM', 'NV', 'NY', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VA', 'VT', 'WA',
  'WI', 'WV', 'WY',
])

const DENY = new Set(['PAYROLL', 'ATM', 'INTEREST', 'TRANSFER'])

export type RecurringSuggestion = {
  name: string
  normalizedKey: string
  price: number
  cycle: BillingCycle
  confidence: number
  occurrences: number
  lastCharge: string
  nextRenewal: string
  category: Category
  intervalDays: number
}

type Charge = { iso: string; description: string; amount: number }

export function normalizeMerchant(raw: string): string {
  const tokens = raw
    .toUpperCase()
    .replace(/&/g, ' AND ')
    .split(/[^A-Z0-9]+/)
    .filter(Boolean)
    .filter((token) => !NOISE.has(token) && !/^\d+$/.test(token) && token.length > 1)
  while (tokens.length > 1 && STATES.has(tokens[tokens.length - 1] ?? '')) tokens.pop()
  return tokens.join(' ')
}

export function titleCaseMerchant(normalized: string): string {
  return normalized.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
}

export function amountsClose(left: number, right: number): boolean {
  const tolerance = Math.max(0.5, Math.abs(right) * 0.08)
  return Math.abs(left - right) <= tolerance
}

export function confidenceLabel(confidence: number): 'High' | 'Medium' | 'Possible' {
  if (confidence >= 0.85) return 'High'
  if (confidence >= 0.65) return 'Medium'
  return 'Possible'
}

export function isTrackedName(name: string, subs: Subscription[]): boolean {
  const key = normalizeMerchant(name)
  if (!key) return false
  return subs.some((sub) => !sub.cancelled && normalizeMerchant(sub.name) === key)
}

function isDenied(normalized: string): boolean {
  const tokens = new Set(normalized.split(' '))
  if ([...tokens].some((token) => DENY.has(token))) return true
  return tokens.has('DIRECT') && tokens.has('DEP')
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

function toCharges(rows: RawTransaction[]): Charge[] {
  const finite = rows.filter((row) => Number.isFinite(row.amount) && row.amount !== 0 && !Number.isNaN(parseISODate(row.date).getTime()))
  const hasNegative = finite.some((row) => row.amount < 0)
  const expenses = hasNegative ? finite.filter((row) => row.amount < 0) : finite.filter((row) => row.amount > 0)
  return expenses.map((row) => ({
    iso: row.date,
    description: row.description,
    amount: roundMoney(Math.abs(row.amount)),
  }))
}

function collapseBursts(charges: Charge[]): Charge[] {
  const sorted = [...charges].sort((a, b) => a.iso.localeCompare(b.iso))
  const collapsed: Charge[] = []
  for (const charge of sorted) {
    const previous = collapsed[collapsed.length - 1]
    if (previous && daysBetween(parseISODate(previous.iso), parseISODate(charge.iso)) < 4) {
      collapsed[collapsed.length - 1] = charge
    } else {
      collapsed.push(charge)
    }
  }
  return collapsed
}

function selectCluster(charges: Charge[]): Charge[] {
  const sorted = [...charges].sort((a, b) => a.iso.localeCompare(b.iso))
  const last = sorted[sorted.length - 1]?.amount
  if (last === undefined) return []
  const recent = sorted.filter((charge) => amountsClose(charge.amount, last))
  if (recent.length >= 2) return recent
  let best: Charge[] = []
  for (const candidate of sorted) {
    const group = sorted.filter((charge) => amountsClose(charge.amount, candidate.amount))
    if (group.length > best.length) best = group
  }
  return best.length >= 2 ? best : []
}

function matchCycle(gaps: number[]): { cycle: BillingCycle; target: number } | null {
  if (gaps.length === 0) return null
  const middle = median(gaps)
  let best: { cycle: BillingCycle; target: number; slack: number; delta: number } | null = null
  for (const band of CYCLE_BANDS) {
    const delta = Math.abs(middle - band.days)
    if (delta <= band.tolerance && (!best || delta < best.delta)) {
      best = { cycle: band.cycle, target: band.days, slack: band.slack, delta }
    }
  }
  if (!best) return null
  const matched = best
  const good = gaps.filter((gap) => Math.abs(gap - matched.target) <= matched.slack).length
  if (good / gaps.length < 0.6) return null
  return { cycle: matched.cycle, target: matched.target }
}

function scoreConfidence(gaps: number[], target: number, occurrences: number, amounts: number[]): number {
  const gapScore =
    gaps.reduce((sum, gap) => sum + (1 - Math.min(1, Math.abs(gap - target) / target)), 0) / gaps.length
  const countScore = Math.min(1, occurrences / 6)
  const mean = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length
  const variance = amounts.reduce((sum, amount) => sum + (amount - mean) ** 2, 0) / amounts.length
  const spread = mean === 0 ? 1 : Math.sqrt(variance) / mean
  const amountScore = Math.max(0, 1 - spread * 5)
  let score = 0.55 * gapScore + 0.25 * countScore + 0.2 * amountScore
  if (gaps.length === 1) score *= 0.8
  return Math.round(score * 100) / 100
}

function yearlyMultiplier(cycle: BillingCycle): number {
  if (cycle === 'weekly') return 52
  if (cycle === 'monthly') return 12
  if (cycle === 'quarterly') return 4
  return 1
}

export function detectRecurring(rows: RawTransaction[], today = new Date()): RecurringSuggestion[] {
  const groups = new Map<string, Charge[]>()
  for (const charge of toCharges(rows)) {
    const key = normalizeMerchant(charge.description)
    if (key.replace(/ /g, '').length < 4 || isDenied(key)) continue
    const list = groups.get(key)
    if (list) list.push(charge)
    else groups.set(key, [charge])
  }

  const suggestions: RecurringSuggestion[] = []
  const start = startOfDay(today)
  for (const [key, charges] of groups) {
    const cluster = collapseBursts(selectCluster(charges))
    if (cluster.length < 2) continue
    const gaps: number[] = []
    for (let index = 1; index < cluster.length; index += 1) {
      gaps.push(daysBetween(parseISODate(cluster[index - 1].iso), parseISODate(cluster[index].iso)))
    }
    const matched = matchCycle(gaps)
    if (!matched) continue
    const amounts = cluster.map((charge) => charge.amount)
    const confidence = scoreConfidence(gaps, matched.target, cluster.length, amounts)
    if (confidence < MIN_CONFIDENCE) continue
    const last = cluster[cluster.length - 1]
    if (!last) continue
    let next = addCycle(parseISODate(last.iso), matched.cycle)
    let guard = 0
    while (next < start && guard < 500) {
      next = addCycle(next, matched.cycle)
      guard += 1
    }
    suggestions.push({
      name: titleCaseMerchant(key),
      normalizedKey: key,
      price: roundMoney(median(amounts)),
      cycle: matched.cycle,
      confidence,
      occurrences: cluster.length,
      lastCharge: last.iso,
      nextRenewal: formatISODate(next),
      category: guessCategory(key),
      intervalDays: Math.round(median(gaps)),
    })
  }

  return suggestions.sort(
    (a, b) =>
      b.confidence - a.confidence ||
      b.price * yearlyMultiplier(b.cycle) - a.price * yearlyMultiplier(a.cycle) ||
      a.name.localeCompare(b.name),
  )
}
