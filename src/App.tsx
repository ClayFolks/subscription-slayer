/* Copyright (c) 2026 Farbod Yekta */
import { useEffect, useState } from 'react'
import { AboutScreen } from './components/About'
import { ConfirmDialog } from './components/Modal'
import { Dashboard } from './components/Dashboard'
import { ImportDialog } from './components/ImportDialog'
import { Shell, type Tab } from './components/Shell'
import { Simulator } from './components/Simulator'
import { SlayMode } from './components/SlayMode'
import { SubscriptionForm } from './components/SubscriptionForm'
import { SubscriptionList } from './components/SubscriptionList'
import { Timeline } from './components/Timeline'
import { useStore } from './store'
import { FREE_SUB_LIMIT, ProLock, requirePro, usePro } from './pro'
import { exportBackup } from './lib/backup'
import { upcomingRenewals, yearlyCost } from './lib/calculations'
import { downloadText } from './lib/download'
import { buildIcs } from './lib/ics'
import { formatMoney } from './lib/money'
import type { Category, Subscription } from './lib/types'

const TABS: Tab[] = ['home', 'subs', 'renewals', 'slay', 'lab', 'settings']

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void> }

type ConfirmState = {
  title: string
  body: string
  confirmLabel: string
  tone: 'default' | 'slay'
  action: () => void
}

function tabFromHash(): Tab {
  const value = window.location.hash.replace(/^#\/?/, '')
  return TABS.includes(value as Tab) ? (value as Tab) : 'home'
}

function hashFor(tab: Tab): string {
  return tab === 'home' ? '#/' : `#/${tab}`
}

export function App() {
  const store = useStore()
  const [tab, setTabState] = useState<Tab>(() => tabFromHash())
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [form, setForm] = useState<Subscription | 'new' | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const dueSoon = upcomingRenewals(store.subs, new Date(), 7).length
  const pro = usePro()

  function openAdd() {
    if (!pro && store.subs.length >= FREE_SUB_LIMIT && !requirePro('More than 5 subscriptions')) return
    setForm('new')
  }

  function openImport() {
    if (!pro && !requirePro('CSV import')) return
    setImportOpen(true)
  }

  useEffect(() => {
    const titles: Record<Tab, string> = {
      home: 'Home',
      subs: 'Subscriptions',
      renewals: 'Renewals',
      slay: 'Slay',
      lab: 'What if',
      settings: 'Settings',
    }
    document.title = `${titles[tab]} · Subscription Slayer`
  }, [tab])

  useEffect(() => {
    const onHash = () => setTabState(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  function openTab(next: Tab) {
    const hash = hashFor(next)
    if (window.location.hash !== hash) window.location.hash = hash
    setTabState(next)
  }

  function askSlay(sub: Subscription) {
    if (!pro && !requirePro('Slay mode')) return
    const yearly = formatMoney(yearlyCost(sub.price, sub.cycle))
    setConfirm({
      title: `Slay ${sub.name}?`,
      body: sub.trial
        ? 'It has not billed you yet. Slaying keeps it from joining the burn.'
        : `${yearly} a year leaves your burn. You can bring it back later.`,
      confirmLabel: 'Slay it',
      tone: 'slay',
      action: () => store.slaySubscription(sub.id),
    })
  }

  return (
    <Shell
      tab={tab}
      onTab={openTab}
      theme={store.settings.theme}
      dueSoon={dueSoon}
      onToggleTheme={() => store.setSettings({ theme: store.settings.theme === 'dark' ? 'light' : 'dark' })}
    >
      {!store.settings.bannerDismissed ? (
        <div className="banner">
          <p>Demo subscriptions live only in this browser.</p>
          <button type="button" onClick={() => store.setSettings({ bannerDismissed: true })}>Dismiss</button>
        </div>
      ) : null}
      {tab === 'home' ? (
        <Dashboard
          subs={store.subs}
          settings={store.settings}
          onSettings={store.setSettings}
          onAdd={openAdd}
          onImport={openImport}
          onCategory={(next) => {
            setCategory(next)
            openTab('subs')
          }}
          onOpenRenewals={() => openTab('renewals')}
          onOpenSlay={() => openTab('slay')}
        />
      ) : null}
      {tab === 'subs' ? (
        <SubscriptionList
          subs={store.subs}
          category={category}
          onCategory={setCategory}
          onAdd={openAdd}
          onImport={openImport}
          onEdit={setForm}
          onSlay={askSlay}
          onRestore={(sub) => {
            if (!pro && !requirePro('Slay mode')) return
            store.restoreSubscription(sub.id)
          }}
        />
      ) : null}
      {tab === 'renewals' ? (
        <Timeline
          subs={store.subs}
          onExport={() => {
            if (!pro && !requirePro('.ics calendar export')) return
            downloadText('subscription-renewals.ics', buildIcs(store.subs), 'text/calendar')
          }}
        />
      ) : null}
      {tab === 'slay' && !pro ? (
        <ProLock feature="Slay mode" title="Slay mode" text="The cancellation checklist and yearly burn cut are part of Pro. Free still lets you delete any subscription from its edit form." />
      ) : null}
      {tab === 'slay' && pro ? (
        <SlayMode
          subs={store.subs}
          settings={store.settings}
          checklists={store.checklists}
          onSlay={askSlay}
          onRestore={(sub) => store.restoreSubscription(sub.id)}
          onToggle={store.toggleCheck}
        />
      ) : null}
      {tab === 'lab' && !pro ? (
        <ProLock feature="What-if simulator" title="What-if simulator" text="Try cutting subscriptions and see the savings before you cancel. Part of Pro." />
      ) : null}
      {tab === 'lab' && pro ? (
        <Simulator
          subs={store.subs}
          settings={store.settings}
          onSettings={store.setSettings}
          onSlayMany={(ids) => {
            setConfirm({
              title: ids.length === 1 ? 'Slay this subscription?' : `Slay ${ids.length} subscriptions?`,
              body: 'They move into the savings tracker. The service itself is not cancelled until you do that part.',
              confirmLabel: 'Slay them',
              tone: 'slay',
              action: () => store.slayMany(ids),
            })
          }}
        />
      ) : null}
      {tab === 'settings' ? (
        <AboutScreen
          settings={store.settings}
          onSettings={store.setSettings}
          onExport={() => {
            if (!pro && !requirePro('JSON backup and restore')) return
            const file = exportBackup({
              subscriptions: store.subs,
              settings: store.settings,
              checklists: store.checklists,
            })
            downloadText('subscription-slayer-backup.json', JSON.stringify(file, null, 2), 'application/json')
          }}
          onRestore={(file) => {
            if (!pro && !requirePro('JSON backup and restore')) return
            void file.text().then((text) => {
              setConfirm({
                title: 'Replace what is on this device?',
                body: 'The backup overwrites subscriptions, settings, and checklists here.',
                confirmLabel: 'Replace',
                tone: 'default',
                action: () => store.restoreBackup(text),
              })
            })
          }}
          onDemo={() => {
            setConfirm({
              title: 'Load the demo again?',
              body: 'This replaces the subscriptions on this device. Wage, goal, and theme stay.',
              confirmLabel: 'Load demo',
              tone: 'default',
              action: () => store.loadDemo(),
            })
          }}
          onErase={() => {
            setConfirm({
              title: 'Erase everything on this device?',
              body: 'Subscriptions and checklists go away. Export a backup first if you want them back.',
              confirmLabel: 'Erase',
              tone: 'slay',
              action: () => store.eraseAll(),
            })
          }}
          onInstall={installEvent ? () => {
            void installEvent.prompt().then(() => setInstallEvent(null))
          } : undefined}
        />
      ) : null}

      {form ? (
        <SubscriptionForm
          initial={form === 'new' ? undefined : form}
          onClose={() => setForm(null)}
          onSubmit={(input) => {
            if (form === 'new') store.addSubscription(input)
            else store.updateSubscription(form.id, input)
          }}
          onDelete={form === 'new' ? undefined : () => {
            const editing = form
            setConfirm({
              title: `Delete ${editing.name}?`,
              body: 'Deleting drops it from the tracker. Slaying keeps the savings.',
              confirmLabel: 'Delete',
              tone: 'slay',
              action: () => {
                store.deleteSubscription(editing.id)
                setForm(null)
              },
            })
          }}
        />
      ) : null}
      {importOpen ? (
        <ImportDialog subs={store.subs} onClose={() => setImportOpen(false)} onAdd={store.importNew} />
      ) : null}
      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          body={confirm.body}
          confirmLabel={confirm.confirmLabel}
          tone={confirm.tone}
          onClose={() => setConfirm(null)}
          onConfirm={confirm.action}
        />
      ) : null}
      <div className="toasts" aria-live="polite">
        {store.toasts.map((toast) => (
          <button key={toast.id} type="button" className="toast" onClick={() => store.dismissToast(toast.id)}>
            {toast.text}
          </button>
        ))}
      </div>
    </Shell>
  )
}
