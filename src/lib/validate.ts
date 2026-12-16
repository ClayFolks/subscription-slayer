/* Copyright (c) 2026 Farbod Yekta */

import { normalizeChecks } from './checklist'
import { parseFlexibleDate } from './dates'
import type { BillingCycle, Category, Settings, Subscription } from './types'
import { CATEGORIES, CYCLES } from './types'

function isCycle(value: unknown): value is BillingCycle {
  return typeof value === 'string' && (CYCLES as readonly string[]).includes(value)
}

function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value)
}

function isExactIso(value: unknown): value is string {
  return typeof value === 'string' && parseFlexibleDate(value) === value
}

export function sanitizeSubscription(value: unknown): Subscription | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (typeof record.id !== 'string' || record.id.trim() === '' || record.id.length > 80) return null
  if (typeof record.name !== 'string') return null
  const name = record.name.trim()
  if (name === '' || name.length > 80) return null
  if (typeof record.price !== 'number' || !Number.isFinite(record.price) || record.price < 0 || record.price > 1_000_000) {
    return null
  }
  if (!isCycle(record.cycle) || !isExactIso(record.nextRenewal) || !isCategory(record.category)) return null
  if (typeof record.trial !== 'boolean' || typeof record.cancelled !== 'boolean') return null
  if (record.cancelledAt !== undefined && !isExactIso(record.cancelledAt)) return null
  const createdAt = typeof record.createdAt === 'string' && record.createdAt.length < 40
    ? record.createdAt
    : new Date(0).toISOString()
  return {
    id: record.id.trim(),
    name,
    price: Math.round(record.price * 100) / 100,
    cycle: record.cycle,
    nextRenewal: record.nextRenewal,
    category: record.category,
    trial: record.trial,
    cancelled: record.cancelled,
    cancelledAt: record.cancelled && typeof record.cancelledAt === 'string' ? record.cancelledAt : undefined,
    createdAt,
  }
}

export function sanitizeSettings(value: unknown, fallback: Settings): Settings {
  if (!value || typeof value !== 'object') return fallback
  const record = value as Record<string, unknown>
  const theme = record.theme === 'dark' || record.theme === 'light' ? record.theme : fallback.theme
  const hourlyWage =
    typeof record.hourlyWage === 'number' && record.hourlyWage >= 0 && record.hourlyWage <= 10_000
      ? record.hourlyWage
      : fallback.hourlyWage
  const yearlyGoal =
    typeof record.yearlyGoal === 'number' && record.yearlyGoal >= 0 && record.yearlyGoal <= 100_000_000
      ? record.yearlyGoal
      : fallback.yearlyGoal
  return {
    hourlyWage,
    yearlyGoal,
    theme,
    bannerDismissed: record.bannerDismissed === true,
  }
}

export function sanitizeChecklists(value: unknown): Record<string, boolean[]> {
  if (!value || typeof value !== 'object') return {}
  const result: Record<string, boolean[]> = {}
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!key || key.length > 80) continue
    result[key] = normalizeChecks(entry)
  }
  return result
}
