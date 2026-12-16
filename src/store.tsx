/* Copyright (c) 2026 Farbod Yekta */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { parseBackup } from './lib/backup'
import { prepareSubscriptions, yearlyCost } from './lib/calculations'
import { formatISODate } from './lib/dates'
import { formatMoney } from './lib/money'
import { createId } from './lib/id'
import { projectRenewal } from './lib/dates'
import { seedSubscriptions } from './lib/seed'
import {
  loadChecklists,
  loadSettings,
  loadSubscriptions,
  saveChecklists,
  saveSettings,
  saveSubscriptions,
} from './lib/storage'
import type { Settings, Subscription, SubscriptionInput } from './lib/types'

type Toast = { id: string; text: string }

type Store = {
  subs: Subscription[]
  settings: Settings
  checklists: Record<string, boolean[]>
  toasts: Toast[]
  dismissToast: (id: string) => void
  addSubscription: (input: SubscriptionInput) => void
  updateSubscription: (id: string, input: SubscriptionInput) => void
  deleteSubscription: (id: string) => void
  slaySubscription: (id: string) => void
  slayMany: (ids: string[]) => void
  restoreSubscription: (id: string) => void
  setSettings: (patch: Partial<Settings>) => void
  toggleCheck: (id: string, index: number) => void
  importNew: (items: SubscriptionInput[]) => number
  restoreBackup: (raw: string) => void
  loadDemo: () => void
  eraseAll: () => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [subs, setSubs] = useState<Subscription[]>(() => {
    const stored = loadSubscriptions()
    return prepareSubscriptions(stored === null ? seedSubscriptions() : stored)
  })
  const [settings, setSettingsState] = useState<Settings>(() => loadSettings())
  const [checklists, setChecklists] = useState<Record<string, boolean[]>>(() => loadChecklists())
  const [toasts, setToasts] = useState<Toast[]>([])
  const timeouts = useRef<number[]>([])
  const warned = useRef(false)
  const toastSeq = useRef(1)

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback((text: string) => {
    const id = `toast-${toastSeq.current}`
    toastSeq.current += 1
    setToasts((current) => [...current.slice(-2), { id, text }])
    const handle = window.setTimeout(() => dismissToast(id), 3400)
    timeouts.current.push(handle)
  }, [dismissToast])

  useEffect(() => {
    return () => {
      for (const handle of timeouts.current) window.clearTimeout(handle)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'dark' ? '#12100e' : '#f3ecdf')
  }, [settings.theme])

  useEffect(() => {
    const saved = saveSubscriptions(subs) && saveSettings(settings) && saveChecklists(checklists)
    if (!saved && !warned.current) {
      warned.current = true
      pushToast('This browser blocked saving, so changes stay in this tab only.')
    }
  }, [subs, settings, checklists, pushToast])

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setSettingsState((current) => ({ ...current, ...patch }))
  }, [])

  const addSubscription = useCallback((input: SubscriptionInput) => {
    const name = input.name.trim()
    setSubs((current) => [
      ...current,
      { ...input, name, id: createId(), cancelled: false, createdAt: new Date().toISOString() },
    ])
    pushToast(`Added ${name}.`)
  }, [pushToast])

  const updateSubscription = useCallback((id: string, input: SubscriptionInput) => {
    const name = input.name.trim()
    setSubs((current) => current.map((sub) => (sub.id === id ? { ...sub, ...input, name } : sub)))
    pushToast(`Updated ${name}.`)
  }, [pushToast])

  const deleteSubscription = useCallback((id: string) => {
    const name = subs.find((sub) => sub.id === id)?.name ?? 'Subscription'
    setSubs((current) => current.filter((sub) => sub.id !== id))
    setChecklists((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
    pushToast(`Deleted ${name}.`)
  }, [pushToast, subs])

  const slayMany = useCallback((ids: string[]) => {
    const chosen = new Set(ids)
    const count = subs.filter((sub) => chosen.has(sub.id) && !sub.cancelled).length
    if (count === 0) return
    const todayIso = formatISODate(new Date())
    setSubs((current) => current.map((sub) => (
      chosen.has(sub.id) && !sub.cancelled ? { ...sub, cancelled: true, cancelledAt: todayIso } : sub
    )))
    pushToast(count === 1 ? 'Slain. The yearly burn just got lighter.' : `${count} slain. The yearly burn just got lighter.`)
  }, [pushToast, subs])

  const slaySubscription = useCallback((id: string) => {
    const sub = subs.find((item) => item.id === id && !item.cancelled)
    if (!sub) return
    const todayIso = formatISODate(new Date())
    setSubs((current) => current.map((item) => (
      item.id === id ? { ...item, cancelled: true, cancelledAt: todayIso } : item
    )))
    const yearly = formatMoney(yearlyCost(sub.price, sub.cycle))
    pushToast(sub.trial ? `${sub.name} slain before it could bill.` : `${sub.name} slain. ${yearly}/yr stays with you.`)
  }, [pushToast, subs])

  const restoreSubscription = useCallback((id: string) => {
    const sub = subs.find((item) => item.id === id)
    if (!sub) return
    setSubs((current) => current.map((item) => {
      if (item.id !== id) return item
      const nextRenewal = item.trial ? item.nextRenewal : projectRenewal(item.nextRenewal, item.cycle, new Date())
      return { ...item, cancelled: false, cancelledAt: undefined, nextRenewal }
    }))
    pushToast(`${sub.name} is back.`)
  }, [pushToast, subs])

  const toggleCheck = useCallback((id: string, index: number) => {
    setChecklists((current) => {
      const list = current[id] ? [...current[id]] : []
      while (list.length <= index) list.push(false)
      list[index] = !list[index]
      return { ...current, [id]: list }
    })
  }, [])

  const importNew = useCallback((items: SubscriptionInput[]) => {
    const created = items
      .map((input) => ({ ...input, name: input.name.trim() }))
      .filter((input) => input.name)
      .map((input) => ({
        ...input,
        id: createId(),
        cancelled: false,
        createdAt: new Date().toISOString(),
      }))
    if (created.length === 0) return 0
    setSubs((current) => [...current, ...created])
    pushToast(created.length === 1 ? 'Added 1 subscription.' : `Added ${created.length} subscriptions.`)
    return created.length
  }, [pushToast])

  const restoreBackup = useCallback((raw: string) => {
    const parsed = parseBackup(raw)
    if (!parsed.ok) {
      pushToast(parsed.error)
      return
    }
    setSubs(prepareSubscriptions(parsed.backup.subscriptions))
    setSettingsState(parsed.backup.settings)
    setChecklists(parsed.backup.checklists)
    pushToast('Backup restored on this device.')
  }, [pushToast])

  const loadDemo = useCallback(() => {
    setSubs(seedSubscriptions())
    setChecklists({})
    setSettingsState((current) => ({ ...current, bannerDismissed: false }))
    pushToast('Demo subscriptions loaded.')
  }, [pushToast])

  const eraseAll = useCallback(() => {
    setSubs([])
    setChecklists({})
    setSettingsState((current) => ({ ...current, bannerDismissed: true }))
    pushToast('Everything on this device was erased.')
  }, [pushToast])

  const value = useMemo<Store>(() => ({
    subs,
    settings,
    checklists,
    toasts,
    dismissToast,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    slaySubscription,
    slayMany,
    restoreSubscription,
    setSettings,
    toggleCheck,
    importNew,
    restoreBackup,
    loadDemo,
    eraseAll,
  }), [
    subs,
    settings,
    checklists,
    toasts,
    dismissToast,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    slaySubscription,
    slayMany,
    restoreSubscription,
    setSettings,
    toggleCheck,
    importNew,
    restoreBackup,
    loadDemo,
    eraseAll,
  ])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}
