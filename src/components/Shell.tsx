/* Copyright (c) 2026 Farbod Yekta */
import type { ReactNode } from 'react'
import { CalendarIcon, HomeIcon, ListIcon, Mark, SlashIcon, SlidersIcon } from './Icons'
import { Footer } from './Footer'

export type Tab = 'home' | 'subs' | 'renewals' | 'slay' | 'lab' | 'settings'

const ITEMS: { id: Exclude<Tab, 'settings'>; label: string; icon: () => ReactNode }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'subs', label: 'Subs', icon: ListIcon },
  { id: 'renewals', label: 'Renewals', icon: CalendarIcon },
  { id: 'slay', label: 'Slay', icon: SlashIcon },
  { id: 'lab', label: 'What-if', icon: SlidersIcon },
]

export function Shell({
  tab,
  onTab,
  theme,
  onToggleTheme,
  dueSoon,
  children,
}: {
  tab: Tab
  onTab: (tab: Tab) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  dueSoon: number
  children: ReactNode
}) {
  const nav = (className: string) => (
    <div className={className}>
      {ITEMS.map((item) => {
        const Icon = item.icon
        return (
        <button
          key={item.id}
          type="button"
          className={tab === item.id ? 'nav-link is-active' : 'nav-link'}
          aria-current={tab === item.id ? 'page' : undefined}
          onClick={() => onTab(item.id)}
        >
          <Icon />
          <span>{item.label}</span>
          {item.id === 'renewals' && dueSoon > 0 ? <span className="badge">{dueSoon}</span> : null}
        </button>
        )
      })}
    </div>
  )

  return (
    <div className="app-frame">
      <a className="skip" href="#main">Skip to content</a>
      <aside className="sidebar">
        <div className="brand">
          <Mark />
          <p className="brand-name">Subscription<br />Slayer</p>
        </div>
        <nav aria-label="Primary">{nav('nav-list')}</nav>
        <Footer />
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-brand">
            <Mark size={28} />
            <span>Slayer</span>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-small"
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={onToggleTheme}
            >
              {theme === 'dark' ? 'Dark' : 'Light'}
            </button>
            <button
              type="button"
              className={tab === 'settings' ? 'btn btn-small is-on' : 'btn btn-small'}
              aria-current={tab === 'settings' ? 'page' : undefined}
              onClick={() => onTab('settings')}
            >
              Settings
            </button>
          </div>
        </header>
        <main id="main" className="content">{children}</main>
      </div>
      <nav className="tabbar" aria-label="Primary mobile">
        <Footer />
        {nav('tabs')}
      </nav>
    </div>
  )
}
