# Subscription Slayer

A private tracker for the bills that renew when you are not looking. Add a subscription, or drop in a CSV of transactions, and Subscription Slayer picks out the ones that look recurring. The dashboard turns the stack into a monthly burn, a yearly total, and the hours of work it costs. Cancel one and the savings tracker keeps the score.

Created by Farbod Yekta.

**Live demo:** https://clayfolks.github.io/subscription-slayer/

No account, no backend, and no API keys. The list lives in this browser.

## Free vs. Pro

The web app is free for its core features (about 28% of the features). A one-time license key unlocks the rest.

**Free for everyone:**

- Add, edit and delete up to 5 subscriptions manually
- Dashboard with monthly and yearly totals
- Renewals tab: 7-day timeline with free-trial highlights
- Light/dark theme, mobile layout, offline PWA

**Pro unlocks:**

- Unlimited subscriptions (6th and beyond)
- CSV import with recurring-charge detection
- Category donut chart and hours-of-work view
- 30-day renewal timeline
- .ics calendar export of renewals
- Slay mode with cancellation checklist and yearly burn cut
- What-if simulator and savings goal
- JSON backup and restore

- [$4.99 App Pro License](https://payhip.com/b/3I5cf)
- [$19.99 ClayFolks All-Access Pass (All 12 Apps)](https://payhip.com/b/DQT94)

To activate, click **Unlock Pro** in the app and paste the license key from your Payhip download PDF.
The key is checked on your device, and Pro stays unlocked in that browser until you click **Clear / Lock**.

## Features

- Add, edit, and delete subscriptions: name, price, weekly / monthly / quarterly / yearly billing, next renewal, category, and a free-trial flag.
- CSV import that runs entirely in the browser, with recurring-charge detection and a fictional sample file.
- Dashboard with monthly and yearly totals, a category chart, and an hours-of-work view from an hourly wage you set.
- A 7-day and 30-day renewal timeline, free-trial highlights, and an `.ics` export of upcoming renewals.
- Slay mode: mark a subscription cancelled, track the yearly burn you cut, and walk a generic cancellation checklist.
- A what-if simulator and a savings goal. Nothing is cancelled until you say so.
- Light and dark themes, a mobile layout, and an installable PWA that opens offline after the first visit.
- JSON backup and restore, including the creator credit in the file.

## Screenshots

Dashboard, dark theme.

![Dashboard showing a monthly burn of $116.47, a category chart, and hours of work](docs/screenshots/dashboard-dark.png)

The same list on a phone.

![Mobile dashboard with the monthly total, category chart, and bottom navigation](docs/screenshots/dashboard-mobile.png)

Subscriptions, light theme.

![Subscription list with prices, renewal dates, and Slay buttons](docs/screenshots/subscriptions-light.png)

CSV review. Already-tracked charges stay unchecked. New ones, like Byteboard and Ridgeline Club in the sample, come preselected.

![Import dialog reviewing the sample CSV and suggesting Byteboard and Ridgeline Club](docs/screenshots/import-review.png)

Renewals for the next 30 days. Trials stay highlighted.

![Renewal timeline with free-trial rows highlighted](docs/screenshots/renewals.png)

Slay mode, after cancelling one subscription, with the exit checklist.

![Slay mode savings total and a cancellation checklist](docs/screenshots/slay-mode.png)

What-if: Neonflix turned off, bill dropped, nothing cancelled yet.

![What-if simulator with Neonflix unchecked and a lower monthly bill](docs/screenshots/what-if.png)

Settings, including the credit.

![Settings screen with wage, theme, backup, and Made by Farbod Yekta](docs/screenshots/about.png)

## Run it

```bash
npm install
npm test
npm run dev
```

`npm run dev` starts Vite at http://127.0.0.1:5173/. Production:

```bash
npm run build
npm run preview
```

`npm run build` typechecks, then writes a static `dist/` folder. `npm run generate:sample` rewrites the fictional CSV in `public/sample-transactions.csv`.

## GitHub Pages

`.github/workflows/pages.yml` installs, tests, builds, and deploys `dist/` to GitHub Pages. Turn on Pages with **GitHub Actions** as the source. The site uses relative asset paths (`base: './'` in `vite.config.ts`), so the same build works at a project URL such as `/subscription-slayer/` and at the root of any static host.

## How the detector decides

A charge becomes a suggestion when the same merchant shows up at least twice, the amounts stay close, and the gap between charges matches a week (about 7 days), a month (about 30), a quarter (about 91), or a year (about 365). One-off purchases, irregular spending, and payroll deposits are left out. Confidence is labeled High, Medium, or Possible. Suggestions you already track are marked and left unchecked.

Trials are kept out of the current monthly burn. Cancelled trials count as cost you avoided, not as money already saved. Realized savings grow from the day you hit cancel.

## Privacy

Subscriptions, settings, and checklists are stored in `localStorage` on this device. Export a JSON backup from Settings if you want a copy, and restore it later in the same browser. Clearing site data removes the list.

## License

MIT. Copyright (c) 2026 Farbod Yekta.
