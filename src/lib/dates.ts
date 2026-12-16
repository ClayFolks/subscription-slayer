/* Copyright (c) 2026 Farbod Yekta */

import type { BillingCycle } from './types'

/** Noon local time keeps day math off daylight-saving edges. */
export function parseISODate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return new Date(NaN)
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0)
}

export function formatISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0)
}

export function daysBetween(start: Date, end: Date): number {
  const ms = startOfDay(end).getTime() - startOfDay(start).getTime()
  return Math.round(ms / 86_400_000)
}

export function addDays(date: Date, days: number): Date {
  const next = startOfDay(date)
  next.setDate(next.getDate() + days)
  return next
}

export function addMonths(date: Date, months: number): Date {
  const day = date.getDate()
  const next = new Date(date.getFullYear(), date.getMonth() + months, 1, 12, 0, 0, 0)
  const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
  next.setDate(Math.min(day, last))
  return next
}

export function addCycle(date: Date, cycle: BillingCycle): Date {
  if (cycle === 'weekly') return addDays(date, 7)
  if (cycle === 'monthly') return addMonths(date, 1)
  if (cycle === 'quarterly') return addMonths(date, 3)
  return addMonths(date, 12)
}

export function projectRenewal(iso: string, cycle: BillingCycle, today: Date): string {
  let cursor = parseISODate(iso)
  if (Number.isNaN(cursor.getTime())) return iso
  const start = startOfDay(today)
  let guard = 0
  while (cursor < start && guard < 600) {
    cursor = addCycle(cursor, cycle)
    guard += 1
  }
  return formatISODate(cursor)
}

export function parseFlexibleDate(raw: string): string | null {
  const value = raw.trim().split(/[ T]/)[0] ?? ''
  if (!value) return null
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value)
  if (iso) return validIso(iso[1], iso[2], iso[3])
  const ymd = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(value)
  if (ymd) return validIso(ymd[1], ymd[2], ymd[3])
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(value)
  if (!slash) return null
  let year = Number(slash[3])
  if (year < 100) year += year >= 70 ? 1900 : 2000
  let month = Number(slash[1])
  let day = Number(slash[2])
  if (month > 12 && day <= 12) {
    const swap = month
    month = day
    day = swap
  }
  return validIso(String(year), String(month), String(day))
}

function validIso(year: string, month: string, day: string): string | null {
  const y = Number(year)
  const m = Number(month)
  const d = Number(day)
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null
  if (m < 1 || m > 12 || d < 1 || d > 31) return null
  const date = new Date(y, m - 1, d, 12, 0, 0, 0)
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null
  return formatISODate(date)
}
