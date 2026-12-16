/* Copyright (c) 2026 Farbod Yekta */

import { daysBetween, parseISODate, projectRenewal, startOfDay } from './dates'
import { roundMoney } from './money'
import type { BillingCycle, Category, Subscription } from './types'

const MULTIPLIER: Record<BillingCycle, number> = {
  weekly: 52,
  monthly: 12,
  quarterly: 4,
  yearly: 1,
}

export function yearlyCents(price: number, cycle: BillingCycle): number {
  const cents = Math.max(0, Math.round(price * 100))
  return cents * MULTIPLIER[cycle]
}

export function yearlyCost(price: number, cycle: BillingCycle): number {
  return yearlyCents(price, cycle) / 100
}

export function monthlyFromYearlyCents(cents: number): number {
  return Math.round(cents / 12) / 100
}

export function monthlyCost(price: number, cycle: BillingCycle): number {
  return monthlyFromYearlyCents(yearlyCents(price, cycle))
}

export function percentShares(values: number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (total <= 0) return values.map(() => 0)
  const raw = values.map((value) => (value / total) * 100)
  const floored = raw.map((value) => Math.floor(value))
  let left = 100 - floored.reduce((sum, value) => sum + value, 0)
  const order = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index)
  for (const item of order) {
    if (left <= 0) break
    floored[item.index] += 1
    left -= 1
  }
  return floored
}

export type CategoryTotal = {
  category: Category
  yearly: number
  monthly: number
  count: number
  percent: number
}

export type Summary = {
  monthly: number
  yearly: number
  trialMonthly: number
  trialYearly: number
  cancelledMonthly: number
  cancelledYearly: number
  avoidedTrialYearly: number
  realized: number
  byCategory: CategoryTotal[]
  hoursYear: number
  hoursMonth: number
  workWeeks: number
  payingCount: number
  trialCount: number
  slainCount: number
}

function sumYearlyCents(subs: Subscription[]): number {
  return subs.reduce((sum, sub) => sum + yearlyCents(sub.price, sub.cycle), 0)
}

function hoursForDollars(dollars: number, wage: number): number {
  if (!(wage > 0) || !Number.isFinite(dollars)) return 0
  return dollars / wage
}

export function realizedCents(sub: Subscription, today: Date): number {
  if (!sub.cancelled || sub.trial || !sub.cancelledAt) return 0
  const days = daysBetween(parseISODate(sub.cancelledAt), startOfDay(today))
  if (!Number.isFinite(days) || days <= 0) return 0
  return Math.round((yearlyCents(sub.price, sub.cycle) * days) / 365)
}

export function summarize(subs: Subscription[], today: Date, hourlyWage: number): Summary {
  const paying = subs.filter((sub) => !sub.cancelled && !sub.trial)
  const trials = subs.filter((sub) => !sub.cancelled && sub.trial)
  const slain = subs.filter((sub) => sub.cancelled && !sub.trial)
  const slainTrials = subs.filter((sub) => sub.cancelled && sub.trial)
  const yearlyTotal = sumYearlyCents(paying)
  const trialTotal = sumYearlyCents(trials)
  const slainTotal = sumYearlyCents(slain)
  const avoidedTotal = sumYearlyCents(slainTrials)
  const yearly = yearlyTotal / 100
  const monthly = monthlyFromYearlyCents(yearlyTotal)
  const grouped = new Map<Category, { cents: number; count: number }>()
  for (const sub of paying) {
    const current = grouped.get(sub.category) ?? { cents: 0, count: 0 }
    current.cents += yearlyCents(sub.price, sub.cycle)
    current.count += 1
    grouped.set(sub.category, current)
  }
  const entries = [...grouped.entries()].sort((a, b) => b[1].cents - a[1].cents || a[0].localeCompare(b[0]))
  const percents = percentShares(entries.map((entry) => entry[1].cents))
  return {
    monthly,
    yearly,
    trialMonthly: monthlyFromYearlyCents(trialTotal),
    trialYearly: trialTotal / 100,
    cancelledMonthly: monthlyFromYearlyCents(slainTotal),
    cancelledYearly: slainTotal / 100,
    avoidedTrialYearly: avoidedTotal / 100,
    realized: subs.reduce((sum, sub) => sum + realizedCents(sub, today), 0) / 100,
    byCategory: entries.map(([category, info], index) => ({
      category,
      yearly: info.cents / 100,
      monthly: monthlyFromYearlyCents(info.cents),
      count: info.count,
      percent: percents[index] ?? 0,
    })),
    hoursYear: hoursForDollars(yearly, hourlyWage),
    hoursMonth: hoursForDollars(monthly, hourlyWage),
    workWeeks: hoursForDollars(yearly, hourlyWage) / 40,
    payingCount: paying.length,
    trialCount: trials.length,
    slainCount: subs.filter((sub) => sub.cancelled).length,
  }
}

export type RenewalItem = {
  id: string
  name: string
  price: number
  cycle: BillingCycle
  category: Category
  trial: boolean
  due: string
  daysUntil: number
  overdue: boolean
}

export function upcomingRenewals(subs: Subscription[], today: Date, withinDays: number): RenewalItem[] {
  const start = startOfDay(today)
  const items: RenewalItem[] = []
  for (const sub of subs) {
    if (sub.cancelled) continue
    if (sub.trial) {
      const daysUntil = daysBetween(start, parseISODate(sub.nextRenewal))
      if (daysUntil <= withinDays && daysUntil >= -60) {
        items.push({
          id: sub.id,
          name: sub.name,
          price: sub.price,
          cycle: sub.cycle,
          category: sub.category,
          trial: true,
          due: sub.nextRenewal,
          daysUntil,
          overdue: daysUntil < 0,
        })
      }
      continue
    }
    const due = projectRenewal(sub.nextRenewal, sub.cycle, today)
    const daysUntil = daysBetween(start, parseISODate(due))
    if (daysUntil >= 0 && daysUntil <= withinDays) {
      items.push({
        id: sub.id,
        name: sub.name,
        price: sub.price,
        cycle: sub.cycle,
        category: sub.category,
        trial: false,
        due,
        daysUntil,
        overdue: false,
      })
    }
  }
  return items.sort(
    (a, b) => Number(b.overdue) - Number(a.overdue) || a.daysUntil - b.daysUntil || a.name.localeCompare(b.name),
  )
}

export function prepareSubscriptions(subs: Subscription[], today = new Date()): Subscription[] {
  let changed = false
  const next = subs.map((sub) => {
    if (sub.cancelled || sub.trial) return sub
    const due = projectRenewal(sub.nextRenewal, sub.cycle, today)
    if (due === sub.nextRenewal) return sub
    changed = true
    return { ...sub, nextRenewal: due }
  })
  return changed ? next : subs
}

export function sortSubscriptions(subs: Subscription[], today: Date): Subscription[] {
  const rank = (sub: Subscription) => (sub.cancelled ? 2 : sub.trial ? 1 : 0)
  return [...subs].sort((a, b) => {
    const byRank = rank(a) - rank(b)
    if (byRank !== 0) return byRank
    if (a.cancelled && b.cancelled) {
      return (b.cancelledAt ?? '').localeCompare(a.cancelledAt ?? '') || a.name.localeCompare(b.name)
    }
    const aDue = a.trial ? a.nextRenewal : projectRenewal(a.nextRenewal, a.cycle, today)
    const bDue = b.trial ? b.nextRenewal : projectRenewal(b.nextRenewal, b.cycle, today)
    return aDue.localeCompare(bDue) || a.name.localeCompare(b.name)
  })
}

export type Simulation = {
  currentMonthly: number
  currentYearly: number
  simulatedMonthly: number
  simulatedYearly: number
  deltaMonthly: number
  deltaYearly: number
  hoursNow: number
  hoursNext: number
}

export function simulateBill(subs: Subscription[], includeIds: readonly string[], hourlyWage: number): Simulation {
  const include = new Set(includeIds)
  const paying = subs.filter((sub) => !sub.cancelled && !sub.trial)
  const simulated = subs.filter((sub) => !sub.cancelled && include.has(sub.id))
  const currentCents = sumYearlyCents(paying)
  const nextCents = sumYearlyCents(simulated)
  const currentYearly = currentCents / 100
  const simulatedYearly = nextCents / 100
  const currentMonthly = monthlyFromYearlyCents(currentCents)
  const simulatedMonthly = monthlyFromYearlyCents(nextCents)
  return {
    currentMonthly,
    currentYearly,
    simulatedMonthly,
    simulatedYearly,
    deltaMonthly: roundMoney(currentMonthly - simulatedMonthly),
    deltaYearly: roundMoney(currentYearly - simulatedYearly),
    hoursNow: hoursForDollars(currentYearly, hourlyWage),
    hoursNext: hoursForDollars(simulatedYearly, hourlyWage),
  }
}

export function simulatedSavings(cancelledYearly: number, currentYearly: number, nextYearly: number): number {
  return roundMoney(cancelledYearly + (currentYearly - nextYearly))
}

export function goalRatio(saved: number, goal: number): number {
  if (!(goal > 0) || !Number.isFinite(saved)) return 0
  return saved / goal
}
