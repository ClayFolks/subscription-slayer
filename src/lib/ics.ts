/* Copyright (c) 2026 Farbod Yekta */

import { ICS_PRODID } from '../credits'
import { addDays, formatISODate, parseISODate, projectRenewal } from './dates'
import { formatMoney } from './money'
import type { BillingCycle, Subscription } from './types'

const RRULE: Record<BillingCycle, string> = {
  weekly: 'FREQ=WEEKLY',
  monthly: 'FREQ=MONTHLY',
  quarterly: 'FREQ=MONTHLY;INTERVAL=3',
  yearly: 'FREQ=YEARLY',
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function stamp(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  const hours = String(date.getUTCHours()).padStart(2, '0')
  const minutes = String(date.getUTCMinutes()).padStart(2, '0')
  const seconds = String(date.getUTCSeconds()).padStart(2, '0')
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`
}

function icsDate(iso: string): string {
  return iso.replace(/-/g, '')
}

export function buildIcs(subs: Subscription[], today = new Date(), now = new Date()): string {
  const events = subs
    .filter((sub) => !sub.cancelled)
    .map((sub) => {
      const due = sub.trial ? sub.nextRenewal : projectRenewal(sub.nextRenewal, sub.cycle, today)
      const summary = sub.trial
        ? `Trial ends: ${sub.name} (${formatMoney(sub.price)})`
        : `${sub.name} renews (${formatMoney(sub.price)})`
      return [
        'BEGIN:VEVENT',
        `UID:${escapeIcs(sub.id)}@subscription-slayer`,
        `DTSTAMP:${stamp(now)}`,
        `DTSTART;VALUE=DATE:${icsDate(due)}`,
        `DTEND;VALUE=DATE:${icsDate(formatISODate(addDays(parseISODate(due), 1)))}`,
        `SUMMARY:${escapeIcs(summary)}`,
        `RRULE:${RRULE[sub.cycle]}`,
        'END:VEVENT',
      ].join('\r\n')
    })
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${ICS_PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Subscription Slayer',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
