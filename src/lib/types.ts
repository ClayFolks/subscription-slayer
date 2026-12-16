/* Copyright (c) 2026 Farbod Yekta */

export const CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'] as const
export type BillingCycle = (typeof CYCLES)[number]

export const CATEGORIES = [
  'streaming',
  'music',
  'gaming',
  'software',
  'cloud',
  'fitness',
  'food',
  'news',
  'shopping',
  'finance',
  'education',
  'other',
] as const
export type Category = (typeof CATEGORIES)[number]

export type Subscription = {
  id: string
  name: string
  price: number
  cycle: BillingCycle
  nextRenewal: string
  category: Category
  trial: boolean
  cancelled: boolean
  cancelledAt?: string
  createdAt: string
}

export type SubscriptionInput = {
  name: string
  price: number
  cycle: BillingCycle
  nextRenewal: string
  category: Category
  trial: boolean
}

export type Settings = {
  hourlyWage: number
  yearlyGoal: number
  theme: 'light' | 'dark'
  bannerDismissed: boolean
}

export type RawTransaction = {
  date: string
  description: string
  amount: number
}
