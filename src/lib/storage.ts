/* Copyright (c) 2026 Farbod Yekta */

import type { Settings, Subscription } from './types'
import { sanitizeChecklists, sanitizeSettings, sanitizeSubscription } from './validate'

export const STORAGE_KEYS = {
  subscriptions: 'slayer.subscriptions.v1',
  settings: 'slayer.settings.v1',
  checklists: 'slayer.checklists.v1',
} as const

export function defaultSettings(theme: 'light' | 'dark' = 'light'): Settings {
  return { hourlyWage: 18, yearlyGoal: 500, theme, bannerDismissed: false }
}

export function preferredTheme(): 'light' | 'dark' {
  try {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'
  } catch {
    return 'light'
  }
  return 'light'
}

function browserStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage
  } catch {
    return null
  }
}

function safeGet(key: string): string | null {
  try {
    return browserStorage()?.getItem(key) ?? null
  } catch {
    return null
  }
}

export function safeSet(key: string, value: string): boolean {
  try {
    const store = browserStorage()
    if (!store) return false
    store.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function loadSubscriptions(): Subscription[] | null {
  const raw = safeGet(STORAGE_KEYS.subscriptions)
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const sub = sanitizeSubscription(item)
      return sub ? [sub] : []
    })
  } catch {
    return []
  }
}

export function saveSubscriptions(subs: Subscription[]): boolean {
  return safeSet(STORAGE_KEYS.subscriptions, JSON.stringify(subs))
}

export function loadSettings(): Settings {
  const fallback = defaultSettings(preferredTheme())
  const raw = safeGet(STORAGE_KEYS.settings)
  if (!raw) return fallback
  try {
    return sanitizeSettings(JSON.parse(raw) as unknown, fallback)
  } catch {
    return fallback
  }
}

export function saveSettings(settings: Settings): boolean {
  return safeSet(STORAGE_KEYS.settings, JSON.stringify(settings))
}

export function loadChecklists(): Record<string, boolean[]> {
  const raw = safeGet(STORAGE_KEYS.checklists)
  if (!raw) return {}
  try {
    return sanitizeChecklists(JSON.parse(raw) as unknown)
  } catch {
    return {}
  }
}

export function saveChecklists(checklists: Record<string, boolean[]>): boolean {
  return safeSet(STORAGE_KEYS.checklists, JSON.stringify(checklists))
}
