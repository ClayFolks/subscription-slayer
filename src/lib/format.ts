/* Copyright (c) 2026 Farbod Yekta */

import { daysBetween, parseISODate, startOfDay } from './dates'
import type { BillingCycle } from './types'

export const CYCLE_SHORT: Record<BillingCycle, string> = {
  weekly: 'wk',
  monthly: 'mo',
  quarterly: 'qtr',
  yearly: 'yr',
}

export const CYCLE_NAME: Record<BillingCycle, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
}

export function formatHours(value: number): string {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)
}

export function formatRelative(iso: string, today: Date): string {
  const days = daysBetween(startOfDay(today), parseISODate(iso))
  if (Number.isNaN(days)) return iso
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  if (days < 0) return `${Math.abs(days)} days ago`
  if (days < 14) return `In ${days} days`
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(parseISODate(iso))
}

export function formatDayHeading(iso: string): string {
  const date = parseISODate(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(date)
}
