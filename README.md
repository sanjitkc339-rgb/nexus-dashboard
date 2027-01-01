# Nexus Dashboard

A SaaS analytics dashboard built with plain HTML, CSS and JavaScript. No frameworks, no build step, nothing to install — it's a folder of static files you can open on any static host.

**Live demo:** https://sanjitkc339-rgb.github.io/nexus-dashboard/

![Nexus Dashboard overview in dark mode](docs/screenshots/overview-dark.png)

## What this is

Nexus is a fictional analytics workspace for a made-up company called Northstar Labs. It's the kind of place a product or growth team would live in all day: revenue and traffic on the overview, a deeper analytics page, a searchable customer directory, exportable reports, project tracking, and settings that actually do something.

I built it from scratch as a portfolio project to show what a modern dashboard feels like without reaching for a component library: a real design-token system, hand-drawn SVG charts, working keyboard navigation, form validation, and a layout that holds up from a 320px phone to a wide desktop.

Everything runs in the browser. The sample data lives in `js/data.js`, and anything you change (theme, profile, preferences, read notifications) is saved to `localStorage`. There is no backend, no account and no tracking.

## Screenshots

| Overview (light) | Analytics |
| --- | --- |
| ![Overview in light mode](docs/screenshots/overview-light.png) | ![Analytics page](docs/screenshots/analytics-dark.png) |

| Customers | Reports |
| --- | --- |
| ![Customers directory](docs/screenshots/customers-dark.png) | ![Reports page](docs/screenshots/reports-dark.png) |

| Projects | Project details |
| --- | --- |
| ![Projects board](docs/screenshots/projects-dark.png) | ![Project detail dialog](docs/screenshots/projects-dialog-dark.png) |

| Settings (dark) | Settings (light) |
| --- | --- |
| ![Settings page](docs/screenshots/settings-dark.png) | ![Settings page in light mode](docs/screenshots/settings-light.png) |

| Search | Notifications |
| --- | --- |
| ![Global search](docs/screenshots/search-dark.png) | ![Notification panel](docs/screenshots/notifications-dark.png) |

| Mobile overview | Mobile navigation |
| --- | --- |
| ![Overview on a phone](docs/screenshots/mobile-overview-dark.png) | ![Sidebar drawer on a phone](docs/screenshots/mobile-menu-dark.png) |

## What's inside

### Overview

- Four KPI cards (revenue, active users, conversion rate, total orders) with period-over-period change and small trend sparklines.
- An interactive revenue chart drawn in SVG. Switch between 7D, 30D, 90D and 12M ranges (the choice is remembered for the session) and hover or focus the chart for exact values against the previous period.
- Traffic sources with a donut breakdown and a sortable channel list for the last 30 days.
- A recent transactions table with search, sortable columns, pagination and CSV export of the rows you're looking at.
- Project progress, an activity feed and summaries of key customer accounts, each linking through to the relevant place in the workspace.
- "Export snapshot" turns the four headline metrics into a CSV.
- A **workspace briefing** card turns the same data into a plain-language summary with four highlights (revenue, conversion, channels, delivery) and a refresh button. It works out of the box with built-in rules; when the backend has an optional AI key configured, the server can write the briefing instead. Without a backend, the card computes the rule-based version in the browser.

### Analytics

- Weekly sessions, a device breakdown, a conversion funnel and a geography card, all computed from the sample dataset and drawn as SVG charts.
- A top-pages table with search and sorting, plus deep links to each section (`#/analytics?section=funnel`, and so on).

### Customers

- Summary tiles, a searchable and sortable directory with plan and status filters, and a paginated table.
- A detail dialog for each account with contact info, plan, MRR, seats, health score and recent activity.
- CSV export that respects the current search and filters.

### Reports

- A catalog of nine ready-made reports covering revenue, transactions, customers, projects, traffic, top pages, the funnel, devices and countries.
- Picking a report shows a live preview with summary figures and a table; "Export CSV" downloads exactly what the preview shows.

### Projects

- A board of six projects with status filter chips, progress bars, milestones, owners and team avatars.
- A detail dialog with dates, task counts, the full team and the milestone checklist; risky projects show a clear risk note.
- CSV export of the currently filtered set.

### Settings

- **Profile:** full name, email, role and timezone, validated inline with a live preview. Saving updates the avatar, header name and role, and the profile menu everywhere.
- **Appearance:** light, dark or system theme, four accent colours and a reduced-motion switch. Changes preview instantly, but only stick once you press **Save changes**.
- **Notifications:** six switches for digests and alerts.
- One save bar for the whole page. It only appears when something is unsaved and offers **Discard** or **Save changes**. **Reset to defaults** asks for confirmation first and leaves your workspace data alone.
- Nothing is stored until you save, and an unsaved theme or accent preview is rolled back when you leave the page.

### Workspace-wide

- **Global search:** `Ctrl/Cmd + K` opens a command-style palette that searches pages, section anchors, customers, transactions and projects. Arrow keys move, `Enter` opens the highlighted result and takes you to the right page, prefilled filter or dialog. There's a proper empty state when nothing matches.
- **Notification centre:** unread indicator, grouped list, mark one or all as read, persisted across reloads, and clicking a notification takes you to the related record.
- **Keyboard shortcuts:** `?` shows the shortcut sheet, `T` toggles the theme, `[` collapses the sidebar, `Esc` closes dialogs, menus and panels.
- **Profile menu:** identity header, theme toggle, links into settings, and a reset option that clears all locally stored workspace state after confirmation.
- **Themes:** dark and light palettes driven by CSS custom properties, four accent ramps (Iris, Teal, Blue, Rose) and a system option that follows the OS live. The first visit follows your OS preference without storing anything; the correct theme, accent and motion setting are applied before first paint so there's no flash.
- **Accessibility:** semantic landmarks and headings, a skip link, visible focus rings on every control, real `<dialog>` elements with focus management, `aria-current`, `aria-invalid`/`aria-describedby` on form fields, live regions for filters and saves, and a reduced-motion mode that honours both the OS setting and the in-app switch.
- **Responsive:** the sidebar collapses to a rail on desktop and becomes an off-canvas drawer under 1024px. Everything else is checked from 1440px down to 320px — no horizontal page scroll, charts redraw on resize and tables reflow or scroll inside their own card.

## Tech

- **HTML5**, semantic and written by hand. One `index.html` with an inline SVG icon sprite.
- **CSS3** custom properties, grid, flexbox, media queries, `:focus-visible`, `:has()` for the custom radio/switch focus rings, and a small set of keyframes. No preprocessor and no utility framework.
- **JavaScript (ES2022 modules)** split into small files, no bundler, no runtime dependencies, no CDN requests.
- **SVG** for every chart (area/line, bars, donut, sparklines) and every icon. Charts are generated in `js/charts.js` from plain data arrays.
- **Inter** (variable, latin + latin-ext subsets) is bundled locally under the SIL Open Font License — see `assets/fonts/OFL.txt`. Nothing on the page loads from a third-party domain.
- **LocalStorage** via a thin namespaced wrapper (`js/storage.js`, keys prefixed `nexus.v1.`).

## Project structure

```
nexus-dashboard/
├── index.html                 # Shell, icon sprite, pre-paint theme boot
├── server/                    # Zero-dependency Node.js backend
│   ├── index.mjs              # Entry: static frontend + API on one port
│   ├── api.mjs                # JSON API routes, error handling
│   ├── static.mjs             # Public-file allowlist and static serving
│   ├── config.mjs             # Environment config, optional AI settings
│   └── env.mjs                # Tiny .env loader
├── package.json               # Scripts only — no dependencies
├── start.bat                  # Windows one-click local start
├── .env.example               # Documented environment variables (no secrets)
├── assets/
│   ├── fonts/                 # Inter variable font + license
│   └── icons/                 # favicon and logo SVGs
├── css/
│   ├── variables.css          # Design tokens, accent ramps, light-theme overrides
│   ├── base.css               # Reset, typography, focus styles, motion preferences
│   ├── layout.css             # App shell, sidebar, header, page container, footer
│   ├── components.css         # Buttons, panels, badges, chips, form controls
│   ├── overlays.css           # Dialogs, menus, toasts, search and command palette
│   ├── table.css              # Data table, toolbar, pagination, empty state
│   ├── charts.css             # SVG chart styling (axes, grid, tooltips)
│   ├── dashboard.css          # Overview cards and charts
│   ├── pages.css              # Analytics, customers, reports, projects, settings
│   └── responsive.css         # Breakpoints for every page (1180 → 359px)
├── js/
│   ├── app.js                 # Boot sequence and page registration
│   ├── navigation.js          # Hash router, sidebar, mobile drawer, deep links
│   ├── theme.js               # Theme preference, system tracking, toggle
│   ├── settings.js            # Settings store, normalization, appearance apply
│   ├── storage.js             # Namespaced localStorage wrapper
│   ├── data.js                # Sample workspace dataset + defaults
│   ├── reports-catalog.js     # Report definitions and CSV shaping
│   ├── charts.js              # SVG line/area, bar, donut and sparkline charts
│   ├── table.js               # Reusable sortable, searchable, paginated table
│   ├── search.js              # Global search index + palette
│   ├── notifications.js       # Notification panel and persisted read state
│   ├── shortcuts.js           # Keyboard shortcut sheet and bindings
│   ├── profile-menu.js        # Profile menu, identity sync, reset workspace
│   ├── confirm.js             # Promise-based confirmation dialog
│   ├── ui.js / utils.js       # Shared UI primitives, formatting, CSV, toasts
│   ├── icons.js               # Icon helper around the SVG sprite
│   └── pages/
│       ├── overview.js        # Overview page shell
│       ├── overview/          # Metric, revenue, traffic, transactions, projects, activity, customers cards
│       ├── analytics.js
│       ├── customers.js
│       ├── reports.js
│       ├── projects.js
│       └── settings.js
├── docs/screenshots/          # Images used in this README
├── LICENSE
└── README.md
```

## Run it locally

There's nothing to build. The project is a static frontend plus a small Node.js backend with no dependencies. The backend serves the frontend and the API from one process.

```bash
npm start
# or: node server/index.mjs
```

Then open `http://localhost:4173`. On Windows you can also double-click `start.bat`, which starts the server and opens the browser for you. If port 4173 is busy, the server picks the next free port and prints the address.

Copy `.env.example` to `.env` if you want to change the port or configure optional AI summaries. `.env` is gitignored and only read by the server at startup — nothing in it is ever sent to the browser.

Opening `index.html` directly from disk won't work, because browsers block ES modules on `file://` pages. The page detects that and shows these instructions instead. The frontend can also be hosted on its own without the backend (GitHub Pages does this): it keeps working with browser storage and local summaries when no API is reachable.

### API

| Method | Endpoint | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Server status, version and whether an AI key is configured (never the key itself) |
| `GET` | `/api/bootstrap` | Workspace metadata and the full demo dataset as JSON |
| `GET` | `/api/state` | Saved workspace preferences and notification read receipts |
| `PUT` | `/api/state/settings` | Validates and saves profile, appearance and notification settings |
| `PUT` | `/api/state/notifications` | Saves the ids of notifications marked as read |
| `DELETE` | `/api/state` | Clears saved workspace state (used by "Reset workspace data") |
| `POST` | `/api/insights` | Returns a 30-day workspace briefing — AI-written when `LLM_API_KEY` is set on the server, rule-based otherwise (including automatic fallback if the AI call fails) |

Static files are served from `index.html`, `assets/`, `css/`, `js/` and `docs/` only. Server code, dotfiles and `.env` always return `404`.

When the backend is running, profile settings, accent/preferences and notification read state are also saved to `server/storage/workspace.json` (gitignored) so they carry across browsers. Writes are validated on the server, capped at 16 KB and rate limited. If the API is unreachable — for example on GitHub Pages — the frontend quietly falls back to `localStorage`.

## Routes

| Route | Page |
| --- | --- |
| `#/overview` | Overview (default) |
| `#/analytics` | Analytics |
| `#/customers` | Customers |
| `#/reports` | Reports |
| `#/projects` | Projects |
| `#/settings` | Settings |

Optional query parameters power deep links: `?section=` jumps to and highlights a section on any page, `?focus=` opens a customer or project directly, `?report=` opens a specific report preview, and `?q=` prefills the transactions search (that's how global search jumps straight to a transaction). Unknown routes show a friendly 404 view inside the shell.

## Data and local storage

All numbers are made up but internally consistent — the customer list, transactions, projects, notifications and reports are generated from the same sample dataset so figures agree across pages. The demo is "as of" December 29, 2026.

State is stored in `localStorage` under these keys:

| Key | What it holds |
| --- | --- |
| `nexus.v1.theme` | `light`, `dark` or `system` |
| `nexus.v1.settings` | Profile, appearance (accent, reduced motion) and notification preferences |
| `nexus.v1.read-notifications` | Which notifications have been read |
| `nexus.v1.sidebar-collapsed` | Desktop sidebar state |

Clearing your browser storage (or using **Reset workspace** in the profile menu) returns everything to a first-run state.

## Testing

I tested it in real Chromium-based browsers (Microsoft Edge via Playwright) with scripted runs at 1440, 1280, 1024, 768, 600, 390, 360 and 320 pixels in both light and dark themes. The checks cover navigation between every page, charts, search, the theme and settings lifecycle, notifications, table sort/filter/paginate, dialogs, CSV downloads, keyboard navigation, console errors and broken assets, plus a horizontal-overflow and clipped-text check for every breakpoint. Those scripts live outside the repository in a scratch folder; they aren't part of the app.

## Known limitations

- It's a single-user demo: there's no backend, auth, multi-tenancy or real-time data, and "saving" means writing to this browser's local storage.
- CSV exports are generated in the browser and contain the sample data currently shown. Reports are previews plus CSV, not PDF exports.
- The dataset is fixed and small (six projects, twelve customers, fifteen transactions), so edge cases like thousands of rows aren't exercised.
- Searching and sorting happen client-side; that's fine at this size but wouldn't be the approach for a real production dataset.
- The color palette, chart tooltips and custom controls rely on modern CSS (`:has()`, custom properties, `<dialog>`, `dvh`). Current Chrome, Edge, Firefox and Safari all support them, but older browsers won't render it perfectly.
- I verified behaviour in Chromium only; I haven't done a manual pass in Safari or Firefox.

## License

[MIT](LICENSE) for the code. Inter is licensed separately under the SIL Open Font License (`assets/fonts/OFL.txt`).
