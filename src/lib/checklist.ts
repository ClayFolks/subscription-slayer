/* Copyright (c) 2026 Farbod Yekta */

export const CHECKLIST: { title: string; detail: string }[] = [
  {
    title: 'Match the charge',
    detail: 'Find the email, app, or card nickname that lines up with this name.',
  },
  {
    title: 'Use a browser',
    detail: 'Cancel links are often missing inside the mobile app. Open the site.',
  },
  {
    title: 'Open billing',
    detail: 'Look for Settings, then Billing, Plan, or Membership.',
  },
  {
    title: 'Stop auto-renew',
    detail: 'If that switch is separate from cancel, turn it off first.',
  },
  {
    title: 'Confirm the end date',
    detail: 'Note the last day you still have access before you hit cancel.',
  },
  {
    title: 'Save the receipt',
    detail: 'Keep the confirmation email or a screenshot.',
  },
  {
    title: 'Watch the next date',
    detail: 'When the renewal day passes, check that the charge stayed quiet.',
  },
  {
    title: 'Beat the trial',
    detail: 'If it is a free trial, do this before the end date so it does not convert.',
  },
]

export function normalizeChecks(value: unknown): boolean[] {
  const list = Array.isArray(value) ? value : []
  return CHECKLIST.map((_, index) => list[index] === true)
}

export function checksFor(map: Record<string, boolean[]>, id: string): boolean[] {
  return normalizeChecks(map[id])
}
