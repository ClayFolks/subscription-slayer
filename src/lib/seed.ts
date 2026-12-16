/* Copyright (c) 2026 Farbod Yekta */

import { formatISODate, startOfDay } from './dates'
import type { Subscription } from './types'

function isoOffset(days: number, today: Date): string {
  const date = startOfDay(today)
  date.setDate(date.getDate() + days)
  return formatISODate(date)
}

export function seedSubscriptions(today = new Date()): Subscription[] {
  const createdAt = new Date(today).toISOString()
  const base = { trial: false, cancelled: false, createdAt }
  return [
    { ...base, id: 'seed-neonflix', name: 'Neonflix', price: 15.99, cycle: 'monthly', category: 'streaming', nextRenewal: isoOffset(3, today) },
    { ...base, id: 'seed-rep-room', name: 'Rep Room Gym', price: 32, cycle: 'monthly', category: 'fitness', nextRenewal: isoOffset(1, today) },
    { ...base, id: 'seed-snackloop', name: 'Snackloop Snacks', price: 7.5, cycle: 'weekly', category: 'food', nextRenewal: isoOffset(2, today) },
    { ...base, id: 'seed-waveform', name: 'Waveform Music', price: 10.99, cycle: 'monthly', category: 'music', nextRenewal: isoOffset(13, today) },
    { ...base, id: 'seed-northstar', name: 'Northstar Cloud', price: 4.99, cycle: 'monthly', category: 'cloud', nextRenewal: isoOffset(7, today) },
    { ...base, id: 'seed-sock', name: 'Sock Society', price: 14, cycle: 'monthly', category: 'shopping', nextRenewal: isoOffset(25, today) },
    { ...base, id: 'seed-orbit', name: 'Orbit Reader', price: 18, cycle: 'quarterly', category: 'news', nextRenewal: isoOffset(18, today) },
    { ...base, id: 'seed-pixel', name: 'Pixel Pass', price: 9.99, cycle: 'monthly', category: 'gaming', trial: true, nextRenewal: isoOffset(5, today) },
    { ...base, id: 'seed-flashpile', name: 'Flashpile', price: 4.99, cycle: 'monthly', category: 'education', trial: true, nextRenewal: isoOffset(4, today) },
    {
      ...base,
      id: 'seed-arcade',
      name: 'Arcade Alley',
      price: 7.99,
      cycle: 'monthly',
      category: 'gaming',
      cancelled: true,
      cancelledAt: isoOffset(-40, today),
      nextRenewal: isoOffset(-10, today),
    },
    {
      ...base,
      id: 'seed-vinyl',
      name: 'Vinyl Club',
      price: 12,
      cycle: 'monthly',
      category: 'music',
      cancelled: true,
      cancelledAt: isoOffset(-20, today),
      nextRenewal: isoOffset(-5, today),
    },
  ]
}
