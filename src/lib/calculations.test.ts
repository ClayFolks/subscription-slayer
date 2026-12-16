/* Copyright (c) 2026 Farbod Yekta */
import { describe, expect, it } from 'vitest'
import {
  goalRatio,
  monthlyCost,
  percentShares,
  prepareSubscriptions,
  simulateBill,
  simulatedSavings,
  sortSubscriptions,
  summarize,
  upcomingRenewals,
  yearlyCost,
} from './calculations'
import { addMonths, daysBetween, formatISODate, parseISODate } from './dates'
import { roundMoney } from './money'
import { seedSubscriptions } from './seed'
import type { Subscription } from './types'

const today = parseISODate('2026-12-15')

function make(overrides: Partial<Subscription> & Pick<Subscription, 'name' | 'price' | 'cycle'>): Subscription {
  return {
    id: overrides.id ?? overrides.name,
    nextRenewal: '2026-12-20',
    category: 'other',
    trial: false,
    cancelled: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('cycle math', () => {
  it('converts each billing cycle to a yearly and monthly cost', () => {
    expect(yearlyCost(10, 'weekly')).toBe(520)
    expect(monthlyCost(10, 'weekly')).toBe(43.33)
    expect(yearlyCost(15.99, 'monthly')).toBe(191.88)
    expect(monthlyCost(15.99, 'monthly')).toBe(15.99)
    expect(yearlyCost(18, 'quarterly')).toBe(72)
    expect(monthlyCost(18, 'quarterly')).toBe(6)
    expect(yearlyCost(48, 'yearly')).toBe(48)
    expect(monthlyCost(48, 'yearly')).toBe(4)
    expect(yearlyCost(-5, 'monthly')).toBe(0)
  })

  it('clamps month ends and ignores daylight saving', () => {
    expect(formatISODate(addMonths(parseISODate('2026-01-31'), 1))).toBe('2026-02-28')
    expect(formatISODate(addMonths(parseISODate('2024-01-31'), 1))).toBe('2024-02-29')
    expect(daysBetween(parseISODate('2026-03-07'), parseISODate('2026-03-09'))).toBe(2)
  })
})

describe('summarize', () => {
  it('totals the demo stack without trials or cancelled subscriptions', () => {
    const subs = seedSubscriptions(today)
    const summary = summarize(subs, today, 18)
    expect(summary.yearly).toBe(1397.64)
    expect(summary.monthly).toBe(116.47)
    expect(summary.trialYearly).toBe(179.76)
    expect(summary.trialMonthly).toBe(14.98)
    expect(summary.cancelledYearly).toBe(239.88)
    expect(summary.cancelledMonthly).toBe(19.99)
    expect(summary.realized).toBe(18.4)
    expect(summary.avoidedTrialYearly).toBe(0)
    expect(summary.payingCount).toBe(7)
    expect(summary.trialCount).toBe(2)
    expect(summary.slainCount).toBe(2)
    expect(summary.hoursYear).toBeCloseTo(1397.64 / 18, 5)
    expect(summary.hoursMonth).toBeCloseTo(116.47 / 18, 5)
    expect(summary.workWeeks).toBeCloseTo(summary.hoursYear / 40, 5)
    expect(summary.byCategory[0]?.category).toBe('food')
    expect(summary.byCategory.reduce((sum, item) => sum + item.percent, 0)).toBe(100)
    expect(roundMoney(summary.byCategory.reduce((sum, item) => sum + item.yearly, 0))).toBe(summary.yearly)
  })

  it('returns zero hours when the wage is missing', () => {
    expect(summarize(seedSubscriptions(today), today, 0).hoursYear).toBe(0)
    expect(summarize(seedSubscriptions(today), today, -10).hoursMonth).toBe(0)
  })

  it('keeps slain trials out of realized savings', () => {
    const summary = summarize(
      [make({ name: 'Flashpile', price: 5, cycle: 'monthly', trial: true, cancelled: true, cancelledAt: '2026-12-01' })],
      today,
      18,
    )
    expect(summary.cancelledYearly).toBe(0)
    expect(summary.avoidedTrialYearly).toBe(60)
    expect(summary.realized).toBe(0)
    expect(summary.monthly).toBe(0)
  })

  it('does not mutate the input list', () => {
    const subs = seedSubscriptions(today)
    const snapshot = JSON.stringify(subs)
    summarize(subs, today, 18)
    upcomingRenewals(subs, today, 30)
    expect(JSON.stringify(subs)).toBe(snapshot)
  })
})

describe('renewals', () => {
  it('lists the next 7 and 30 days, including trials', () => {
    const week = upcomingRenewals(seedSubscriptions(today), today, 7).map((item) => item.name)
    expect(week).toEqual(['Rep Room Gym', 'Snackloop Snacks', 'Neonflix', 'Flashpile', 'Pixel Pass', 'Northstar Cloud'])
    const month = upcomingRenewals(seedSubscriptions(today), today, 30)
    expect(month).toHaveLength(9)
    expect(month.map((item) => item.name)).toContain('Orbit Reader')
    expect(month.map((item) => item.name)).toContain('Waveform Music')
    expect(week).not.toContain('Sock Society')
  })

  it('projects past renewals forward and flags overdue trials', () => {
    const rolled = prepareSubscriptions(
      [make({ name: 'Neonflix', price: 10, cycle: 'monthly', nextRenewal: '2026-10-15' })],
      today,
    )
    expect(rolled[0]?.nextRenewal).toBe('2026-12-15')
    const overdue = upcomingRenewals(
      [make({ name: 'Pixel Pass', price: 9, cycle: 'monthly', trial: true, nextRenewal: '2026-12-01' })],
      today,
      7,
    )
    expect(overdue[0]?.overdue).toBe(true)
    const ancient = upcomingRenewals(
      [make({ name: 'Old Trial', price: 9, cycle: 'monthly', trial: true, nextRenewal: '2026-01-01' })],
      today,
      30,
    )
    expect(ancient).toEqual([])
  })

  it('sorts paying, trials, then recent cancellations', () => {
    const sorted = sortSubscriptions(
      [
        make({ name: 'Vinyl', price: 1, cycle: 'monthly', cancelled: true, cancelledAt: '2026-10-01' }),
        make({ name: 'Trial', price: 1, cycle: 'monthly', trial: true, nextRenewal: '2026-12-01' }),
        make({ name: 'Later', price: 1, cycle: 'monthly', nextRenewal: '2026-12-28' }),
        make({ name: 'Soon', price: 1, cycle: 'monthly', nextRenewal: '2026-12-16' }),
      ],
      today,
    ).map((sub) => sub.name)
    expect(sorted).toEqual(['Soon', 'Later', 'Trial', 'Vinyl'])
  })
})

describe('what-if', () => {
  const subs = [
    make({ id: 'a', name: 'A', price: 10, cycle: 'monthly' }),
    make({ id: 'b', name: 'B', price: 5, cycle: 'monthly', trial: true }),
  ]

  it('previews cancellations and trials that convert', () => {
    expect(simulateBill(subs, ['a'], 20).deltaYearly).toBe(0)
    expect(simulateBill(subs, [], 20)).toMatchObject({ currentYearly: 120, simulatedYearly: 0, deltaYearly: 120 })
    expect(simulateBill(subs, ['a', 'b'], 20)).toMatchObject({ simulatedYearly: 180, deltaYearly: -60 })
    expect(simulatedSavings(100, 200, 150)).toBe(150)
    expect(simulatedSavings(100, 200, 260)).toBe(40)
    expect(goalRatio(150, 300)).toBe(0.5)
    expect(goalRatio(150, 0)).toBe(0)
  })
})

describe('percent shares', () => {
  it('sums to 100', () => {
    expect(percentShares([50, 50])).toEqual([50, 50])
    expect(percentShares([1, 1, 1]).reduce((sum, value) => sum + value, 0)).toBe(100)
    expect(percentShares([0, 0])).toEqual([0, 0])
  })
})
