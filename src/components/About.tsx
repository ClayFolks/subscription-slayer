/* Copyright (c) 2026 Farbod Yekta */
import { NumberField } from './NumberField'
import type { Settings } from '../lib/types'
import { ProPill, requirePro, usePro } from '../pro'

export function AboutScreen({
  settings,
  onSettings,
  onExport,
  onRestore,
  onDemo,
  onErase,
  onInstall,
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onExport: () => void
  onRestore: (file: File) => void
  onDemo: () => void
  onErase: () => void
  onInstall?: () => void
}) {
  const pro = usePro()

  return (
    <div className="stack">
      <header className="page-head">
        <h1 className="page-title">Settings</h1>
        <p className="lede">Wage, goal, theme, and the copy of your list.</p>
      </header>

      <section className="panel">
        <h2>Money</h2>
        <div className="split">
          <NumberField
            label="Hourly wage"
            value={settings.hourlyWage}
            max={10000}
            prefix="$"
            testId="settings-wage"
            onChange={(hourlyWage) => onSettings({ hourlyWage })}
          />
          <NumberField
            label="Yearly savings goal"
            value={settings.yearlyGoal}
            max={100000000}
            prefix="$"
            testId="settings-goal"
            onChange={(yearlyGoal) => onSettings({ yearlyGoal })}
          />
        </div>
      </section>

      <section className="panel">
        <h2>Appearance</h2>
        <div className="segment" role="group" aria-label="Theme">
          <button
            type="button"
            className={settings.theme === 'light' ? 'is-on' : ''}
            aria-pressed={settings.theme === 'light'}
            onClick={() => onSettings({ theme: 'light' })}
          >
            Light
          </button>
          <button
            type="button"
            className={settings.theme === 'dark' ? 'is-on' : ''}
            aria-pressed={settings.theme === 'dark'}
            onClick={() => onSettings({ theme: 'dark' })}
          >
            Dark
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>Your data</h2>
        <p className="muted">JSON stays on this device until you download it. Restoring replaces what is here.</p>
        <div className="actions wrap">
          <button type="button" className="btn btn-primary" onClick={onExport}>
            Export backup {!pro ? <ProPill /> : null}
          </button>
          <label
            className="btn"
            onClick={(event) => {
              if (!pro && !requirePro('JSON backup and restore')) event.preventDefault()
            }}
          >
            Restore backup {!pro ? <ProPill /> : null}
            <input
              className="sr-only"
              type="file"
              accept="application/json,.json"
              disabled={!pro}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) onRestore(file)
                event.target.value = ''
              }}
            />
          </label>
          <button type="button" className="btn btn-ghost" onClick={onDemo}>
            Load demo
          </button>
          <button type="button" className="btn btn-slay" onClick={onErase}>
            Erase all
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>Install</h2>
        <p className="muted">
          Add Subscription Slayer to your home screen from the browser menu. After the first visit it opens offline.
        </p>
        {onInstall ? (
          <button type="button" className="btn btn-primary" onClick={onInstall}>
            Install app
          </button>
        ) : null}
      </section>

      <section className="panel about-block" aria-label="About">
        <h2>About</h2>
        <p>
          Subscription Slayer is a private tracker for bills that renew when you are not looking. It runs in this
          browser and keeps the list on this device.
        </p>
        <p className="credit" data-testid="about-credit">Made by Farbod Yekta</p>
      </section>
    </div>
  )
}
