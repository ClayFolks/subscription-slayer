/* Copyright (c) 2026 Farbod Yekta */

import { APP_NAME, COPYRIGHT_LINE, CREATOR_NAME } from '../credits'
import type { Settings, Subscription } from './types'
import { defaultSettings } from './storage'
import { sanitizeChecklists, sanitizeSettings, sanitizeSubscription } from './validate'

export type BackupFile = {
  app: typeof APP_NAME
  creator: typeof CREATOR_NAME
  copyright: typeof COPYRIGHT_LINE
  version: 1
  exportedAt: string
  subscriptions: Subscription[]
  settings: Settings
  checklists: Record<string, boolean[]>
}

export function exportBackup(input: {
  subscriptions: Subscription[]
  settings: Settings
  checklists: Record<string, boolean[]>
  exportedAt?: string
}): BackupFile {
  return {
    app: APP_NAME,
    creator: CREATOR_NAME,
    copyright: COPYRIGHT_LINE,
    version: 1,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    subscriptions: input.subscriptions,
    settings: input.settings,
    checklists: input.checklists,
  }
}

export function parseBackup(
  raw: string,
): { ok: true; backup: Pick<BackupFile, 'subscriptions' | 'settings' | 'checklists'> } | { ok: false; error: string } {
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' }
  }
  if (!json || typeof json !== 'object') return { ok: false, error: 'Backup file is empty.' }
  const record = json as Record<string, unknown>
  if (record.version !== 1) return { ok: false, error: 'This backup version is not supported.' }
  if (!Array.isArray(record.subscriptions)) return { ok: false, error: 'Backup is missing subscriptions.' }
  const subscriptions: Subscription[] = []
  for (const item of record.subscriptions) {
    const sub = sanitizeSubscription(item)
    if (!sub) return { ok: false, error: 'Backup has a subscription this app cannot read.' }
    subscriptions.push(sub)
  }
  return {
    ok: true,
    backup: {
      subscriptions,
      settings: sanitizeSettings(record.settings, defaultSettings('light')),
      checklists: sanitizeChecklists(record.checklists),
    },
  }
}
