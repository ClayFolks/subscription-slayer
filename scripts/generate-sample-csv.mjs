/* Copyright (c) 2026 Farbod Yekta */
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function addDays(iso, days) {
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function monthDate(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function field(value) {
  const text = String(value)
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

function amount(value) {
  return `${value < 0 ? '-' : ''}${Math.abs(value).toFixed(2)}`
}

const rows = []

function add(date, description, value) {
  rows.push({ date, description, value })
}

const neonflixDescriptions = ['NEONFLIX.COM*NY 8005550142', 'NEONFLIX.COM 8005550142', 'NEONFLIX *RECURRING']
const waveformDescriptions = ['WAVEFORM MUSIC 8775550199 CA', 'WAVEFORM MUSIC*RECURRING', 'WAVEFORM MUSIC 8775550199']

for (let month = 1; month <= 12; month += 1) {
  add(monthDate(2026, month, 3), neonflixDescriptions[(month - 1) % neonflixDescriptions.length], -15.99)
  add(monthDate(2026, month, 11), waveformDescriptions[(month - 1) % waveformDescriptions.length], -10.99)
  add(monthDate(2026, month, 8), 'NORTHSTAR CLOUD*44821', -4.99)
  const byteboard = month >= 11 ? -12 : -8
  add(monthDate(2026, month, 7), 'BYTEBOARD*8841', byteboard)
  if (month <= 11) add(monthDate(2026, month, 16), 'REP ROOM GYM 1044', -32)
}

for (const date of ['2026-03-01', '2026-06-01', '2026-09-01', '2026-12-01']) {
  add(date, 'ORBIT READER 8005550166', -18)
}

add('2025-12-10', 'RIDGELINE CLUB 559', -59)
add('2026-12-10', 'RIDGELINE CLUB 559', -59)

for (let date = '2026-10-15'; date <= '2026-12-10'; date = addDays(date, 7)) {
  add(date, 'SNACKLOOP SNACKS', -7.5)
}

for (let date = '2026-08-04'; date <= '2026-12-08'; date = addDays(date, 14)) {
  add(date, 'CRATE & ROOT', -18)
}

const coffee = [
  ['2026-01-04', 3.15],
  ['2026-01-19', 8.4],
  ['2026-02-06', 12.25],
  ['2026-02-27', 5.7],
  ['2026-03-11', 16.8],
  ['2026-04-02', 21.4],
  ['2026-04-29', 6.95],
  ['2026-05-18', 27.1],
  ['2026-06-09', 9.3],
  ['2026-07-14', 14.6],
  ['2026-08-22', 4.85],
  ['2026-09-17', 19.75],
  ['2026-10-28', 11.05],
  ['2026-11-20', 23.4],
  ['2026-12-07', 7.2],
]
for (const [date, value] of coffee) add(date, 'MOTHLIGHT COFFEE 1042', -value)

const groceries = [
  ['2026-01-12', 23.18],
  ['2026-02-03', 61.4],
  ['2026-03-09', 14.07],
  ['2026-04-21', 44.22],
  ['2026-05-16', 9.84],
  ['2026-07-02', 72.15],
  ['2026-08-19', 18.4],
  ['2026-09-28', 53.06],
  ['2026-11-06', 31.77],
  ['2026-12-12', 27.33],
]
for (const [date, value] of groceries) add(date, 'LATE OWL MARKET, SOUTH', -value)

add('2026-08-19', 'ROVE BAZAAR', -27)
add('2026-10-04', 'ROVE BAZAAR', -27)
add('2026-05-02', 'LOWPASS HEADPHONES', -79)

for (const date of [
  '2026-01-30',
  '2026-02-27',
  '2026-03-31',
  '2026-04-30',
  '2026-05-29',
  '2026-06-30',
  '2026-07-31',
  '2026-08-31',
  '2026-09-30',
  '2026-10-30',
  '2026-11-30',
]) {
  add(date, 'KINOKO STUDIO PAYROLL', 1840)
}

rows.sort((a, b) => a.date.localeCompare(b.date) || a.description.localeCompare(b.description))

const lines = ['Date,Description,Amount', ...rows.map((row) => [row.date, field(row.description), amount(row.value)].join(','))]
const destination = resolve(root, 'public/sample-transactions.csv')
writeFileSync(destination, `\uFEFF${lines.join('\n')}\n`)
console.log(`Wrote ${rows.length} rows to ${destination}`)
