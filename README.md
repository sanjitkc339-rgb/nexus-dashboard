# Nexus Dashboard

A SaaS analytics dashboard built with plain HTML, CSS and JavaScript, plus a small zero-dependency Node.js backend. No frameworks, no bundler, no build step and no npm dependencies.

**Live demo (static frontend on GitHub Pages):** https://sanjitkc339-rgb.github.io/nexus-dashboard/

![Nexus Dashboard overview in dark mode](docs/screenshots/overview-dark.png)

## What this is

Nexus is a fictional analytics workspace for a made-up company called Sanjit & Prasansa. It's the kind of place a product or growth team would live in all day: revenue and traffic on the overview, a deeper analytics page, a searchable customer directory, exportable reports, project tracking, and settings that actually do something.

I built it from scratch as a portfolio project to show what a modern dashboard feels like without reaching for a component library: a real design-token system, hand-drawn SVG charts, working keyboard navigation, form validation, and a layout that holds up from a 320px phone to a wide desktop.

The app has two modes:

- **Full stack (local or your own Node host):** `node server/index.mjs` serves the dashboard and a JSON API from one process. Profile settings, appearance preferences and notification read state are validated and saved on the server, and an optional AI key lets the backend write the workspace briefing.
- **Static frontend (GitHub Pages or any static host):** the same frontend runs without the API, saves state in `localStorage`, and computes the briefing with built-in rules. No account, no tracking and no external requests in this mode.

The sample data lives in `js/data.js`. It is shared by the frontend and the backend, so the numbers agree everywhere.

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

The overview screenshots show the rule-based briefing you get on the static demo. With an AI key configured on the backend, the same card looks like this:

![Workspace insights card with an AI-written briefing](docs/screenshots/insights-ai-dark.png)

## What's inside

### Overview

- Four KPI cards (revenue, active users, conversion rate, total orders) with period-over-period change and small trend sparklines.
- A **workspace briefing** card that turns the data into a plain-language summary and four highlights (revenue, conversion, channels, delivery), with a refresh button. The backend writes it with AI when `LLM_API_KEY` is configured, and uses built-in rules otherwise or when the AI call fails. Without a backend, the card computes the rule-based version in the browser.
- An interactive revenue chart drawn in SVG. Switch between 7D, 30D, 90D and 12M ranges (the choice is remembered for the session) and hover or focus the chart for exact values against the previous period.
- Traffic sources with a donut breakdown and a sortable channel list for the last 30 days.
- A recent transactions table with search, sortable columns, pagination and CSV export of the rows you're looking at.
- Project progress, an activity feed and summaries of key customer accounts, each linking through to the relevant place in the workspace.
- "Export snapshot" turns the four headline metrics into a CSV.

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
- With the backend connected, saved settings and notification read state are mirrored to the server (see [API](#api) and [Data and storage](#data-and-storage)).

### Workspace-wide

- **Global search:** `Ctrl/Cmd + K` opens a command-style palette that searches pages, section anchors, customers, transactions and projects. Arrow keys move, `Enter` opens the highlighted result and takes you to the right page, prefilled filter or dialog. There's a proper empty state when nothing matches.
- **Notification centre:** unread indicator, grouped list, mark one or all as read, persisted across reloads, and clicking a notification takes you to the related record.
- **Keyboard shortcuts:** `?` shows the shortcut sheet, `T` toggles the theme, `[` collapses the sidebar, `Esc` closes dialogs, menus and panels.
- **Profile menu:** identity header, theme toggle, links into settings, and a reset option that clears stored workspace state (browser and backend) after confirmation.
- **Themes:** dark and light palettes driven by CSS custom properties, four accent ramps (Iris, Teal, Blue, Rose) and a system option that follows the OS live. The first visit follows your OS preference without storing anything; the correct theme, accent and motion setting are applied before first paint so there's no flash.
- **Accessibility:** semantic landmarks and headings, a skip link, visible focus rings on every control, real `<dialog>` elements with focus management, `aria-current`, `aria-invalid`/`aria-describedby` on form fields, live regions for filters and saves, and a reduced-motion mode that honours both the OS setting and the in-app switch.
- **Responsive:** the sidebar collapses to a rail on desktop and becomes an off-canvas drawer under 1024px. Everything else is checked from 1440px down to 320px — no horizontal page scroll, charts redraw on resize and tables reflow or scroll inside their own card.

## Tech

- **HTML5**, semantic and written by hand. One `index.html` with an inline SVG icon sprite.
- **CSS3** custom properties, grid, flexbox, media queries, `:focus-visible`, `:has()` for the custom radio/switch focus rings, and a small set of keyframes. No preprocessor and no utility framework.
- **JavaScript (ES2022 modules)** split into small files, no bundler, no runtime dependencies, no CDN requests.
- **Node.js backend** (version 20 or newer, ES modules, zero npm dependencies). It serves the frontend, exposes a JSON API, keeps workspace state in a JSON file and optionally calls an OpenAI-compatible chat completions API for the workspace briefing.
- **SVG** for every chart (area/line, bars, donut, sparklines) and every icon. Charts are generated in `js/charts.js` from plain data arrays.
- **Inter** (variable, latin + latin-ext subsets) is bundled locally under the SIL Open Font License — see `assets/fonts/OFL.txt`. Nothing on the page loads from a third-party domain.
- **Storage:** `localStorage` via a thin namespaced wrapper (`js/storage.js`, keys prefixed `nexus.v1.`) plus the backend's `server/storage/workspace.json` when the API is connected.

## Project structure

```
nexus-dashboard/
├── index.html                 # Shell, icon sprite, pre-paint theme boot, file:// notice
├── server/                    # Zero-dependency Node.js backend
│   ├── index.mjs              # Entry: static frontend + API on one port
│   ├── api.mjs                # JSON API routes, body limits, rate limiting, errors
│   ├── ai.mjs                 # Optional AI briefing call, validation and rule fallback
│   ├── validate.mjs           # Server-side settings and notification-id validation
│   ├── store.mjs              # Atomic JSON-file store for workspace state
│   ├── static.mjs             # Public-file allowlist and static serving
│   ├── config.mjs             # Environment config, optional AI settings
│   └── env.mjs                # Tiny .env loader
├── api/health                 # Static probe so the Pages demo quietly stays frontend-only
├── package.json               # Scripts only — no dependencies
├── start.bat                  # Windows one-click local start
├── .env.example               # Documented environment variables (no secrets)
├── .gitignore                 # Ignores .env, keys and backend runtime storage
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
│   ├── dashboard.css          # Overview cards, workspace briefing and charts
│   ├── pages.css              # Analytics, customers, reports, projects, settings
│   └── responsive.css         # Breakpoints for every page (1180 → 359px)
├── js/
│   ├── app.js                 # Boot sequence, API probe, page registration, footer status
│   ├── api.js                 # Fetch wrapper, health probe, state and insights calls
│   ├── sync.js                # Hydrates saved state from the API and mirrors changes
│   ├── insights.js            # Shared rule-based briefing (browser + server) and facts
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
│       ├── overview/          # Metric, insights, revenue, traffic, transactions, projects, activity, customers cards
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

You need **Node.js 20 or newer**. There is nothing to install and no build step.

```bash
npm start
# or: node server/index.mjs
```

Then open `http://localhost:4173`. On Windows you can also double-click `start.bat`, which starts the server and opens the browser for you. If port 4173 is busy, the server picks the next free port and prints the address. `npm start` does not need `npm install` because `package.json` has no dependencies.

Copy `.env.example` to `.env` if you want to change the port or configure optional AI summaries. `.env` is gitignored and only read by the server at startup — nothing in it is sent to the browser. Real environment variables win over values in `.env`, which is handy on hosting platforms.

Opening `index.html` directly from disk won't work, because browsers block ES modules and fonts on `file://` pages. The page detects that and shows these instructions instead. The frontend can also be hosted on its own without the backend (GitHub Pages does this): it keeps working with browser storage and local rule-based briefings when no API is reachable.

### Configuration

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `4173` | Port for the Node server. A `--port` flag overrides it. |
| `HOST` | `127.0.0.1` locally, `0.0.0.0` when `NODE_ENV=production` | Network interface to listen on. A `--host` flag overrides it. |
| `DATA_FILE` | `server/storage/workspace.json` | Where saved workspace state is kept. The folder is gitignored. |
| `NODE_ENV` | unset | Set to `production` on a cloud host to listen on all interfaces by default. |
| `LLM_API_KEY` | unset | Optional server-only key for AI-written workspace briefings. Without it, `/api/insights` uses built-in rules. |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | Base URL of an OpenAI-compatible API. Must be `http` or `https`. |
| `LLM_MODEL` | `gpt-4o-mini` | Model name sent to the completions endpoint. |

`PORT` and `DATA_FILE` are read once at startup. AI settings only take effect when the server restarts.

### API

All endpoints return JSON. Unknown endpoints return `404`; unsupported methods return `405` with an `Allow` header. Error responses look like `{ "error": { "code": "...", "message": "...", "fields": { ... } } }` and never include stack traces or provider details.

| Method | Endpoint | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Server status, version, uptime and whether an AI key is configured (a boolean — never the key, base URL or model) |
| `GET` | `/api/bootstrap` | Workspace metadata and the full demo dataset as JSON |
| `GET` | `/api/state` | Saved workspace settings and notification read receipts, plus `updatedAt` |
| `PUT` | `/api/state/settings` | Validates and saves `{ "settings": { profile, appearance, notifications } }` |
| `PUT` | `/api/state/notifications` | Saves `{ "read": ["n-01", ...] }`, checked against the seeded notification ids |
| `DELETE` | `/api/state` | Clears saved workspace state (used by "Reset workspace data") |
| `POST` | `/api/insights` | Returns a 30-day workspace briefing. With `LLM_API_KEY` set, asks the configured model and validates the reply; without a key, or on any provider failure, returns the rule-based briefing with a generic `notice` instead. |

Write endpoints accept JSON up to 16 KB (`Content-Type: application/json` required), validate every field and share a limit of 120 requests per 5 minutes per client address (`429` with `Retry-After` beyond that). A settings save with invalid fields returns `422` with per-field messages.

`/api/insights` returns `{ "insight": { "source": "ai" | "rules", "generatedAt", "asOf", "headline", "summary", "highlights": [{ "title", "detail", "tone", "icon" }] } }`. AI replies are checked for the expected shape, text lengths, allowed tones and a fixed icon list before being used; anything unexpected falls back to the deterministic rules.

### Security and secrets

- **Keys stay on the server.** `LLM_API_KEY` is read from the server environment (or `.env`, which is gitignored) and is only ever sent to the configured `LLM_BASE_URL` in an `Authorization` header. It is never placed in HTML, JavaScript, JSON API responses, browser storage or logs. `/api/health` only reports `ai.configured: true/false`.
- **`/api/insights` uses provider data only when AI is enabled.** In that case the server sends the same demo facts the page shows (aggregate metrics, channel shares, project status, account status) to the provider. It does not send saved profile settings, notification state, files or anything else. Without a key, no external request is made.
- **Generic failures.** If the AI provider errors, times out (8 seconds), returns invalid JSON or the wrong shape, the endpoint still returns `200` with the rule-based briefing and a fixed notice. Provider error text, URLs and keys are never forwarded to the browser; the server log records only the failure class.
- **Small public surface.** The static allowlist serves only `index.html`, `README.md`, `LICENSE`, `assets/`, `css/`, `js/` and `docs/`. Server code, `.env`, `.git`, `package.json`, `start.bat` and `server/storage/` all return `404`. The API ignores request bodies for `/api/insights`, so the prompt is always built from the server's own dataset.
- **State is validated twice.** The browser validates settings and notification ids, and the server validates them again before writing. State is written atomically (temp file + rename). A damaged state file is ignored with a generic warning and repaired by the next write.
- **No secrets in git.** `.env`, `.env.*` and `server/storage/` are gitignored, while `.env.example` contains only placeholders. Never put a real key in a tracked file. If a key is ever committed or exposed, rotate it with the provider — deleting the line later does not remove it from git history.

### Deployment

**Node host (full stack).** Any host that runs Node 20+ works, for example a small VPS, Render, Railway, Fly.io or a container. There is no build command. Set the start command to `npm start` and configure environment variables in the host's dashboard — do not upload a `.env` file. Set `NODE_ENV=production` (or `HOST=0.0.0.0`) so the server listens publicly, and put HTTPS in front of it. To keep settings across redeploys, mount a persistent disk and point `DATA_FILE` at it. Optionally add `LLM_API_KEY` (and `LLM_BASE_URL` / `LLM_MODEL` for another OpenAI-compatible provider) to turn on AI briefings. The server has no authentication, so treat the workspace state as a single shared demo workspace and add auth or keep it behind a private network before exposing real data.

**Static host (frontend only).** Publish the repository root on GitHub Pages, Netlify, Cloudflare Pages or any static host. `api/health` contains a tiny static stub so the app's startup probe sees a non-live API and silently switches to frontend-only mode instead of logging network errors. The static build has no server sync and no AI briefings; settings, read receipts and briefings stay in the browser.

## Routes

| Route | Page |
| --- | --- |
| `#/overview` | Overview (default) |
| `#/analytics` | Analytics |
| `#/customers` | Customers |
| `#/reports` | Reports |
| `#/projects` | Projects |
| `#/settings` | Settings |

Optional query parameters power deep links: `?section=` jumps to and highlights a section on any page (for example `#/overview?section=insights`), `?focus=` opens a customer or project directly, `?report=` opens a specific report preview, and `?q=` prefills the transactions search (that's how global search jumps straight to a transaction). Unknown routes show a friendly 404 view inside the shell.

## Data and storage

All numbers are made up but internally consistent — the customer list, transactions, projects, notifications and reports are generated from the same sample dataset so figures agree across pages. The demo is "as of" December 29, 2026.

**With the backend connected**, the footer reads "All systems operational · Server sync on". On boot the frontend asks `/api/health`, then `GET /api/state`, and applies any saved settings and read receipts before the UI renders. If the server has never been written to, preferences already in this browser's `localStorage` are uploaded so existing local state carries over. After that, saving settings, marking notifications read and resetting workspace data are mirrored to `server/storage/workspace.json`. If the API cannot be reached, the footer switches to "Frontend-only mode · Saved on this device" and the app keeps working locally.

**Frontend-only**, state lives in `localStorage` under these keys:

| Key | What it holds |
| --- | --- |
| `nexus.v1.theme` | `light`, `dark` or `system` |
| `nexus.v1.settings` | Profile, appearance (accent, reduced motion) and notification preferences |
| `nexus.v1.read-notifications` | Which notifications have been read |
| `nexus.v1.sidebar-collapsed` | Desktop sidebar state |

`localStorage` also acts as a local cache when the backend is connected. Clearing browser storage or choosing **Reset workspace data** in the profile menu returns everything to a first-run state; with the backend connected that also clears the server state file.

The server's `server/storage/workspace.json` is created on first write, kept out of git and designed for this demo's single workspace. It is not a multi-user database.

## Testing

I tested the app in real Chromium-based browsers (Microsoft Edge via Playwright) with scripted runs at 1440, 1280, 1024, 768, 600, 390, 360 and 320 pixels in both light and dark themes. The checks cover navigation between every page, charts, search, the theme and settings lifecycle, notifications, table sort/filter/paginate, dialogs, CSV downloads, keyboard navigation, console errors and broken assets, plus a horizontal-overflow and clipped-text check for every breakpoint.

The backend was tested through its HTTP API and in the browser: health and bootstrap shape, settings and notification validation, payload and content-type limits, rate limiting, persistence across restarts, recovery from a damaged state file, `.env` parsing, port fallback, frontend/backend sync in fresh browser profiles, first-connect migration, workspace resets and graceful offline fallback. The insights feature was tested without a key, with a local mock OpenAI-compatible provider (valid replies, fenced JSON, HTTP errors, malformed replies, invalid shapes and timeouts), and on a static host. Those checks also confirmed the configured key never appears in API responses, page content or server logs, and that the frontend falls back cleanly on static hosting.

The QA scripts live outside this repository in a scratch folder; the app itself has no test dependencies.

## Known limitations

- It's a single-user demo with no authentication, accounts, multi-tenancy or real-time data. When the backend is used, all visitors share one demo workspace, and the JSON state file is not a production database. Put auth or a private network in front of it before storing anything real.
- Theme and sidebar state stay in the browser even when the backend is connected; profile, appearance preferences and notification read state are the parts that sync.
- The static GitHub Pages demo cannot run the Node backend, so it has no server sync and no AI briefings — it uses `localStorage` and the rule-based briefing instead.
- AI briefings are optional and depend on an external provider. Without `LLM_API_KEY` (or if the provider fails) the briefing is deterministic and rule-based; the card labels its source so the two are never confused.
- CSV exports are generated in the browser and contain the sample data currently shown. Reports are previews plus CSV, not PDF exports.
- The dataset is fixed and small (six projects, twelve customers, fifteen transactions), so edge cases like thousands of rows aren't exercised. Searching and sorting happen client-side, which is fine at this size but wouldn't be the approach for a real production dataset.
- The color palette, chart tooltips and custom controls rely on modern CSS (`:has()`, custom properties, `<dialog>`, `dvh`). Current Chrome, Edge, Firefox and Safari support them, but older browsers won't render it perfectly. I verified behavior in Chromium only; I haven't done a manual pass in Safari or Firefox.

## License

[MIT](LICENSE) for the code. Inter is licensed separately under the SIL Open Font License (`assets/fonts/OFL.txt`).
