# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Client (run from `client/`)
```
npm run dev       # Dev server on port 5173
npm run build     # tsc -b && vite build
npm run lint      # ESLint flat config
npm run preview   # Preview production build
npm test          # Vitest (single run); npm run test:watch for watch mode
```

Tests use Vitest and live next to the code as `*.test.ts` (currently
`utils/xlsx.test.ts`). The pricing calculations in
`pages/pricing/utils/helpers.ts` (`derivePricing`) are the highest-value thing
to cover when touching pricing logic. Run both client and server concurrently
during development — the Vite dev server proxies `/api` to `localhost:3001`.

### Server (run from `server/`)
```
npm run dev          # ts-node-dev with hot reload on port 3001
npm run build        # tsc → dist/
npm run start        # node dist/index.js
npm run migrate      # apply pending DB migrations (after build)
npm run migrate:dev  # apply pending DB migrations from source (no build)
```

### Database
Migrations are applied by an idempotent runner (`server/src/migrate.ts`) that
tracks applied files in a `schema_migrations` table. It is safe to run
repeatedly and on every deploy — already-applied `.sql` files are skipped.
`schema.sql` runs first, then `migration_*.sql` in order.
```
cd server && npm run migrate:dev    # local dev
cd server && npm run build && npm run migrate    # production
```
Adding a migration: drop a new `db/migration_NNN_*.sql` file (defensive DDL —
`IF NOT EXISTS` / `CREATE OR REPLACE`) and run the migrate command.

Required `server/.env` (see `server/.env.example` for the full list):
```
PORT=3001
DB_HOST=localhost  DB_PORT=5432  DB_NAME=kfg_project
DB_USER=postgres   DB_PASSWORD=...  JWT_SECRET=...
# Production extras: DATABASE_URL (managed Postgres), CLIENT_ORIGIN (CORS), DB_SSL
# Outgoing email: SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD,
# MAIL_FROM. Route validity alerts: ROUTE_ALERT_RECIPIENTS, ROUTE_ALERT_HOUR,
# ROUTE_ALERT_TIMEZONE, APP_URL
```
`JWT_SECRET` is required — the server refuses to start without it.

## Architecture

### Full-Stack Overview
React 19 + Vite (port 5173) → Express + PostgreSQL (port 3001). Vite proxies `/api` to the server. The domain is KFG's pricing management tool: customers → suppliers → items, where items hold complex pricing fields (incoterm prices, cost build-up, tariffs, commissions).

### Client (`client/src/`)
- **Routing**: React Router v6, all routes defined in `App.tsx` using `React.lazy` + `Suspense`. Protected routes are wrapped in `AuthGuard` → `AppLayout`.
- **Auth**: `AuthContext` stores JWT + username in `localStorage` (`kfg_token`, `kfg_username`) and sets the Axios default `Authorization` header on load. `AuthGuard` redirects unauthenticated users to `/login`.
- **API layer**: Single Axios instance in `api/index.ts` with `baseURL: /api`. All server calls go through named functions here. Token is injected by `AuthContext`, not per-call.
- **Server state**: TanStack React Query (`queryClient.ts`): `staleTime: 30s`, `gcTime: 5min`, `retry: 1`, `refetchOnWindowFocus: false`. Cache is manually invalidated after mutations.
- **Pages** (lazy-loaded): `SignInPage`, `HomePage`, `UsersPage`, `FormatsPage`, `CustomersPage`, `SuppliersPage`, `ItemsPage`, `ListsPage` (one per lookup category), `PricingPage` + `PricingFormPage`, and the logistics set — `WeeklyShipmentsPage`, `SchedulesPage`, `RoutesPage` and their form pages.
- **Module landing**: `/dbm` and `/logistics` have no hub page — they redirect (`Navigate replace`) to their first section, `/customers` and `/logistics/weekly-shipments`. The module tab stays highlighted because `AppLayout` matches a module by its children too.
- **Styling**: MUI v6 with custom theme (`theme.ts`): primary `#c41230`, background `#c8c8c8`, no button text-transform.
- **Unsaved changes**: the app uses a data router (`createBrowserRouter`) so `UnsavedChangesPrompt` can `useBlocker`. Any editor calls `useUnsavedWork(dirty, save?)`; leaving the page while dirty asks "Save changes?" (Save runs the registered `save` then continues, Don't Save discards) and closing the tab triggers the browser warning. After a successful in-page save, navigate with `{ state: SKIP_UNSAVED_PROMPT }` so the prompt doesn't fire on the now-stale dirty check.
- **Shared inputs** (`components/`): `CommonInput` renders a show/hide eye toggle for `type="password"` and delegates `type="date"` to `DateInput`. `DateInput` is a custom calendar popover over plain `YYYY-MM-DD` strings — use it for every date field instead of a native `type="date"` input.

### Server (`server/src/`)
- `index.ts`: Express app, CORS, `compression`, mounts routes under `/api`.
- `db.ts`: Single `pg.Pool` shared across all routes.
- Routes use parameterized `pool.query` calls only — no ORM. The `items.ts` route uses a local `n()` helper to safely convert empty strings to `null` for `NUMERIC` fields.
- Suppliers route wraps create + link in a DB transaction for atomicity.
- Pricing records are never deleted — there is no DELETE route. `PATCH /api/pricing/archive` (`{ ids, updated_by }`) sets `status = 'Archive'` and writes a `pricing_history` entry per row; the list hides archived rows unless "Show archived" is on.
- Auth: `POST /api/auth/login` → bcrypt verify → JWT (7-day expiry). `POST /api/auth/verify` validates existing tokens.

### Route validity alerts
`services/routeExpiryNotifier.ts` sends one email per route when it reaches
each of three stages — a week out, a day out, and expired — subject
`Route Validity Alert - #<id>`. Recipients are `ROUTE_ALERT_RECIPIENTS`
(comma-separated, default `log.il@kfg.co.il`), not the admin user list.
`services/mailer.ts` wraps a nodemailer SMTP transport, sends every system
email from `MAIL_FROM` (default `KFG NETWORK <network@kfg.co.il>`), and no-ops
when `SMTP_HOST` is unset, which also disables the scheduler. The
scheduler ticks every 15 minutes and only works from `ROUTE_ALERT_HOUR`
(default 8) onward in `ROUTE_ALERT_TIMEZONE` (default `Asia/Jerusalem`) — the
timezone is explicit because Render runs the process in UTC. `route_expiry_notifications`
keys sent emails on `(route_id, stage, validity)`: each stage sends once, and
moving a route's validity forward re-arms all three.

### Container ETA tracking
`services/etaTracker.ts` runs once a day from `ETA_TRACKING_HOUR` (default 7) in
`ETA_TRACKING_TIMEZONE`; `eta_tracking_runs` claims the day so restarts don't
re-run it. It picks open weekly shipments (status not Arrived/Delivered/Closed,
ETA no older than a week) that have a shipping line and a container, MBL or
booking number, asks the carrier through `services/containerTracking/`, and
writes the answer to `new_eta_plan` — `eta` itself is only changed by a person
("Accept as ETA" in the shipment form). Each change is logged in
`shipment_eta_changes`, and one summary email (changes plus any rejected API
key) goes to `ETA_TRACKING_RECIPIENTS`. Carriers are configured purely by env
(`<MSC|ZIM|MAERSK|HAPAG|CMA|ONE>_API_BASE_URL`, `_TOKEN_URL`, `_CLIENT_ID`,
`_CLIENT_SECRET`, `_SUBSCRIPTION_KEY`, `_SUBSCRIPTION_HEADER`); the tracker is
off until one is set. Every carrier is read as DCSA Track & Trace `/events`:
the ETA is the `ARRI` event at the last port, preferring ACT over EST over PLN.
The `weekly_shipments` updated_at trigger ignores the tracking columns, so a
morning check never changes "last saved". `POST /api/weekly-shipments/:id/track-eta`
runs one check on demand; `GET /:id/eta-changes` returns the log.

### Route reference files
Each route can carry one attached document (`route_files`, keyed by `route_id`,
replaced on re-upload). Bytes live in Postgres as `BYTEA`, not on disk — Render
rebuilds the container filesystem on every deploy. `GET /api/routes` and
`GET /api/routes/:id` LEFT JOIN the metadata as `file_name` / `file_size` /
`file_uploaded_at` (never the bytes); `POST /api/routes/:id/file?name=&type=`
takes the raw body through `express.raw` (10 MB cap, extension allowlist),
`GET`/`DELETE /api/routes/:id/file` download and remove it. The form holds the
picked file in state and applies it only after the route itself saves, so a new
route gets an id first.

### Pricing rules & history
Status is `Draft` / `Active` / `Archive`. Both incoterms on a pricing are read-only
copies of the customer and supplier cards, refreshed when the customer or item is
picked. US Tariff is editable only when the customer's `us_tariff_applies` is set,
Supervision only when the supplier's `requires_supervision` is set (both toggled on
the party card); picking a party without the flag clears those inputs, but loading an
existing pricing never rewrites it. `brand` is a `lookup_options` category (DBM >
Brands). `PUT /api/pricing/:id` diffs the row inside a transaction and appends the
changed columns as `{from, to}` JSON to `pricing_history`; the form's History drawer
reads `GET /api/pricing/:id/history`.

### Database schema (`db/schema.sql`)
Five core tables: `users`, `customers`, `suppliers`, `customer_suppliers` (junction), `items`.
`customers` and `suppliers` share an identical profile shape, `currency` included —
the customer's drives the pricing form's display currency, the supplier's the
currency its unit/case prices are quoted in. Items holds ~25 NUMERIC(14,4) pricing columns spanning incoterm prices (`fob`, `cif`, `dap`, `ddp`), supplier pricing, cost build-up (`sub_total_1`, `us_tariff`, `sub_total_2`, `import_factor`, `kfg_commission`, `total`), and final cost/price/SAP fields. An `updated_at` trigger fires on item update.

### Pricing logic
Calculations (e.g. `supplier_price_case = supplier_price_unit × units_in_case`) are computed **on the client** by `derivePricing` in `pages/pricing/utils/helpers.ts`, called from `PricingFormPage` before sending to the server. The server stores values as-is, enabling manual overrides. `pg` returns numeric DB columns as strings — the `Item` interface reflects this; `ItemPayload` uses `number | null` for what gets sent.

Two currencies meet on the pricing form: `supplier_price_unit`/`_case`/`_fcl`/`_1kg`
are amounts in the **supplier's** currency, while the route incoterms, supervision,
cost build-up and every price/SAP field are in the **customer's**. `currency_pair`
is derived as `<supplier currency> > <customer currency>` (a supplier with no
currency set falls back to `ILS`, the pre-supplier-currency behaviour), and
`ex_rate` reads as *supplier-currency units per one customer-currency unit* — so
crossing into customer currency is always a division, and `fetchFxRate` derives the
rate for either direction from the Bank of Israel's shekel quotes. Nothing in the
build-up may mix the two sides directly: `sub_total_1` adds the **converted**
`price_fcl_usd`, never `supplier_price_fcl`. A same-currency pair converts at 1,
blanks the converted unit/case fields, and makes `ex_rate` optional.

## TypeScript notes
- Client: `tsconfig.app.json` — ES2023, `react-jsx`, strict, `noUnusedLocals`, `erasableSyntaxOnly`.
- Server: `tsconfig.json` — ES2020, `commonjs`, strict, `erasableSyntaxOnly`.
- ESLint uses flat config (`eslint.config.js`) with TypeScript + React Hooks + React Refresh plugins.

## Code conventions
Apply these to every change; match the surrounding code when in doubt.
- **No comments.** Code should read on its own. Delete stale/explanatory comments rather than adding them.
- **Clear, full names.** No cryptic abbreviations for variables, functions, or components (`FormField`, not `Fld`). Names state intent.
- **Consts in `consts.ts`, helpers in `helpers.ts`.** Field-key lists, option arrays, empty-form objects, and static config live in a feature's `utils/consts.ts`; pure transform/derive/format functions live in `utils/helpers.ts`. Don't inline them in components.
- **Small, modular components.** Extract shared UI primitives instead of duplicating them (see `pages/logistics/components/form/`). Keep page components focused on layout + wiring.
- **Feature folder shape** (mirror `pages/logistics/routes`, `weeklyShipments`, `schedules`): `FeaturePage.tsx` (list/table), `hooks/useFeaturePage.tsx` (React Query + state), `components/FeatureFormPage.tsx` (full-page create/edit form), `utils/consts.ts`, `utils/helpers.ts`.
- **Data layer.** All server calls go through named functions in `client/src/api/index.ts`; components never call axios directly. Server routes stay parameterized `pool.query` (no ORM) and mirror the existing CRUD shape (`COLUMNS` list, `n()` empty→null helper).
- **DB changes** are additive migrations (`db/migration_NNN_*.sql`, defensive DDL) + the matching column in `schema.sql`; never edit an applied migration.
- **Before finishing**, keep it green: `cd client && npx tsc -b && npm run lint`, and `cd server && npx tsc --noEmit`.
