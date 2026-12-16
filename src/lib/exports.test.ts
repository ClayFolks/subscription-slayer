/* Copyright (c) 2026 Farbod Yekta */
import { describe, expect, it } from 'vitest'
import { exportBackup, parseBackup } from './backup'
import { parseISODate } from './dates'
import { buildIcs } from './ics'
import { defaultSettings } from './storage'
import type { Subscription } from './types'

function make(overrides: Partial<Subscription> & Pick<Subscription, 'id' | 'name'>): Subscription {
  return {
    price: 15.99,
    cycle: 'monthly',
    nextRenewal: '2026-12-18',
    category: 'streaming',
    trial: false,
    cancelled: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('calendar export', () => {
  it('credits Farbod Yekta and skips cancelled subscriptions', () => {
    const ics = buildIcs(
      [
        make({ id: 'a', name: 'Neonflix' }),
        make({ id: 'b', name: 'Gone', cancelled: true, nextRenewal: '2026-12-01' }),
        make({ id: 'c', name: 'Pixel Pass', trial: true, price: 9.99, nextRenewal: '2026-12-20', category: 'gaming' }),
        make({ id: 'd', name: 'Foo, Bar', price: 4, category: 'other' }),
      ],
      parseISODate('2026-12-15'),
      new Date('2026-12-15T00:00:00Z'),
    )
    expect(ics).toContain('PRODID:-//Farbod Yekta//Subscription Slayer//EN')
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('SUMMARY:Neonflix renews')
    expect(ics).toContain('RRULE:FREQ=MONTHLY')
    expect(ics).toContain('DTSTART;VALUE=DATE:20261218')
    expect(ics).toContain('Trial ends: Pixel Pass')
    expect(ics).toContain('Foo\\, Bar')
    expect(ics).not.toContain('Gone')
  })
})

describe('json backup', () => {
  it('round-trips data and keeps the creator metadata', () => {
    const sub = make({ id: 'a', name: 'Neonflix' })
    const file = exportBackup({
      subscriptions: [sub],
      settings: defaultSettings('dark'),
      checklists: { a: [true] },
      exportedAt: '2026-12-15T00:00:00.000Z',
    })
    expect(file.creator).toBe('Farbod Yekta')
    expect(file.copyright).toBe('Copyright (c) 2026 Farbod Yekta')
    expect(file.app).toBe('Subscription Slayer')
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.backup.subscriptions).toEqual([sub])
      expect(parsed.backup.settings.theme).toBe('dark')
      expect(parsed.backup.checklists.a?.[0]).toBe(true)
    }
    expect(parseBackup('nope').ok).toBe(false)
    expect(parseBackup(JSON.stringify({ version: 2, subscriptions: [] })).ok).toBe(false)
    expect(parseBackup(JSON.stringify({ version: 1, subscriptions: [{ nope: true }] })).ok).toBe(false)
  })
})
