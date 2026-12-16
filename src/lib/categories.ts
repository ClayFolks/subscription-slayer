/* Copyright (c) 2026 Farbod Yekta */

import type { Category } from './types'

export const CATEGORY_LABEL: Record<Category, string> = {
  streaming: 'Streaming',
  music: 'Music',
  gaming: 'Gaming',
  software: 'Software',
  cloud: 'Cloud',
  fitness: 'Fitness',
  food: 'Food',
  news: 'News',
  shopping: 'Shopping',
  finance: 'Finance',
  education: 'Learning',
  other: 'Other',
}

export const CATEGORY_TINT: Record<Category, string> = {
  streaming: '#cbb6ff',
  music: '#ffb3d1',
  gaming: '#a9e4ff',
  software: '#d5d5ff',
  cloud: '#b8f3f0',
  fitness: '#ffc7a8',
  food: '#ffe08a',
  news: '#d5e2c8',
  shopping: '#ffc2b3',
  finance: '#b8efc9',
  education: '#c5d7ff',
  other: '#e6dccf',
}

export const CATEGORY_STROKE: Record<Category, string> = {
  streaming: '#7c5cfc',
  music: '#e23b7a',
  gaming: '#1a9ad4',
  software: '#6a6ae0',
  cloud: '#1499a3',
  fitness: '#e25b1a',
  food: '#d39a12',
  news: '#5e7d55',
  shopping: '#e25b45',
  finance: '#1f9d57',
  education: '#3d6fd8',
  other: '#8a7564',
}

const RULES: { pattern: RegExp; category: Category }[] = [
  { pattern: /\b(NEONFLIX|NETFLIX|HULU|DISNEY|HBO|PARAMOUNT|PEACOCK|CRUNCHYROLL|YOUTUBE|STREAM)\b/, category: 'streaming' },
  { pattern: /\b(WAVEFORM|VINYL|SPOTIFY|TIDAL|SOUNDCLOUD|DEEZER|MUSIC)\b/, category: 'music' },
  { pattern: /\b(PIXEL PASS|ARCADE|XBOX|PLAYSTATION|NINTENDO|STEAM|TWITCH|GAMING)\b/, category: 'gaming' },
  { pattern: /\b(BYTEBOARD|ADOBE|FIGMA|NOTION|GITHUB|JETBRAINS|CANVA|SLACK|ZOOM|CHATGPT|OPENAI|SOFTWARE)\b/, category: 'software' },
  { pattern: /\b(NORTHSTAR|DROPBOX|ICLOUD|ONEDRIVE|GOOGLE ONE|CLOUD)\b/, category: 'cloud' },
  { pattern: /\b(REP ROOM|GYM|FITNESS|PELOTON|CLASSPASS|STRAVA)\b/, category: 'fitness' },
  { pattern: /\b(SNACKLOOP|SNACK|DOORDASH|GRUBHUB|HELLOFRESH|MEAL)\b/, category: 'food' },
  { pattern: /\b(ORBIT|NYTIMES|SUBSTACK|NEWS)\b/, category: 'news' },
  { pattern: /\b(SOCK SOCIETY|SHOP)\b/, category: 'shopping' },
  { pattern: /\b(YNAB)\b/, category: 'finance' },
  { pattern: /\b(FLASHPILE|COURSERA|SKILLSHARE|UDEMY)\b/, category: 'education' },
]

export function guessCategory(normalizedName: string): Category {
  const name = normalizedName.toUpperCase()
  for (const rule of RULES) {
    if (rule.pattern.test(name)) return rule.category
  }
  return 'other'
}
