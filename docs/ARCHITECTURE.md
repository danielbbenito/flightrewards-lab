# Architecture — Reward Flight Search & Alert Manager

> Status (2026-12-08): Phases 1–8 built (Docker stack, health route, schema, migrations, seed, `GET /api/flights` with pagination, React search form + paged results, alert CRUD, integration tests, README; Tier A complete; Phase 8: accounts, cookie sessions, per-user alerts). Parts for later phases are marked *planned*. Keep this doc true to the code as each phase lands.

## Level 0 — one sentence

A browser app where a user searches fictional reward-flight seats and manages flight alerts; a Node.js API applies the rules and a PostgreSQL database stores the data, and Docker Compose starts all three with one command.

## Level 1 — three responsibilities

1. **React (frontend, runs in the browser)** shows the search form, results and alerts, and collects what the user types.
2. **Node.js + Express (backend API)** receives HTTP requests, validates them, applies business rules and answers with JSON.
3. **PostgreSQL (database)** stores airports, airlines, flights, availability and alerts, and does the filtering, sorting and paging.

**Docker** isn't a fourth layer of the app. It's the infrastructure that runs those three as separate containers, wires them onto one private network and keeps the database's files on a named volume.

## Level 2 — nine sub-responsibilities

| # | Responsibility |
|---|---|
| 1.1 | Collect search and alert criteria from form inputs and hold them in component state. |
| 1.2 | Turn that state into HTTP requests to the API and track loading / error / success. |
| 1.3 | Render results, pagination and the alert list, and keep the screen in sync after create/update/delete. |
| 2.1 | Route each request (method + path) to the right handler and parse its params, query string and JSON body. |
| 2.2 | Validate input and enforce business rules, answering 400/404/409 with clear messages when they fail. |
| 2.3 | Run parameterized SQL through a connection pool and turn database errors into safe HTTP responses. |
| 3.1 | Define the schema: tables, keys, relationships and constraints, created by migrations. |
| 3.2 | Load deterministic fictional seed data with dates that stay in the future. |
| 3.3 | Answer search queries efficiently: JOINs, WHERE, ORDER BY, LIMIT/OFFSET, indexes, transactions. |

## Level 3 — concrete details

**1.1 Collect criteria**
- 1.1.1 Built: each input is a *controlled input*: its value comes from one `form` state object (`useState<SearchForm>` in `App.tsx`) and `onChange` writes a new copy back.
- 1.1.2 Built (F1, F2): From/To are dropdowns filled from `GET /api/airports` (plain code inputs if that fails). Each airport carries `destinations`; the To list shows only those of the chosen From (`destinationsFor`), and changing From clears a To that no longer fits (`keepDestination`), so a route with no flights can't be picked. The API's validation stays the safety net.
- 1.1.3 Now: the form has `noValidate`, so all validation is the API's (its 400 messages show next to each field). *Planned:* light browser-side checks for fast feedback only; the API still re-checks everything.

**1.2 Talk to the API**
- 1.2.1 Built: `toQueryString` (`frontend/src/searchApi.ts`) builds the query with `URLSearchParams`, trimming values and leaving out empty optional fields.
- 1.2.2 Built: `searchFlights` = `fetch` + `async/await` + `try/catch`. `fetch` does **not** throw on 400/500, so `readSearchResponse(status, body)` sorts every answer into `ok | invalid | failed`; only a network failure lands in `catch`.
- 1.2.3 Built: one `status` state (`idle | loading | ok | invalid | failed`) in `App.tsx` decides which UI shows. Double-submit: the Search button is `disabled` while `loading`. Stale/overlapping responses: `runSearch` numbers each request with a `useRef` counter and drops any answer that isn't from the newest request. Previous/Next re-run the `submitted` form (not the live form) with another page.
- 1.2.4 Observed: with the db stopped, the "failed" message took ~10 s to appear (the api waits before giving up). Cause not investigated yet.

**1.3 Render and stay in sync**
- 1.3.1 Built: results render with `.map()` into a table. The API doesn't send an id, so the `key` is `flightNumber-departsAt-cabin` (unique per row).
- 1.3.2 Sort and page controls change state, which triggers a new request; the *server* sorts and pages.
- 1.3.3 Built (`frontend/src/Alerts.tsx`): after an alert is created/edited/paused/deleted (or a 404 says it's gone), the list is fetched again with `GET /api/alerts`, so the screen shows what the database holds, not what the form assumed. The list first loads in `useEffect(…, [])`. One form serves create and edit (`editingId` null = create). Buttons are disabled while a request runs; Delete turns the row's buttons into "Delete this alert? Yes, delete / Cancel" (F2; Escape = Cancel). A green `role="status"` message confirms each change.
- 1.3.5 Built (F2), accessibility: `Field` links label → input (`useId` + `htmlFor`) and input → error (`aria-invalid`, `aria-describedby`). Keyboard focus is moved on purpose after redraws (`useEffect`): new results page → results heading; 400 → first invalid field; Edit → the form; Delete question → Cancel, and back to Delete; a deleted row → the success message. Screen readers get one short sentence per search (hidden `aria-live` line), not the whole table. "Skip to results" link; one `h1`. Colours measured against WCAG AA (text 4.5:1, focus ring 3:1).
- 1.3.4 Built (Phase 8): `App.tsx` asks `GET /api/auth/me` once on load (`auth` state: `checking | out | in | failed`). Logged out → `Login.tsx` (one form, "Log in" and "Create account" buttons; `SubmitEvent.submitter` tells which). Logged in → email + Log out (in the page header since F1) + `<Alerts />`. The cookie is HttpOnly: the browser stores and sends it; our JS never reads it. A 401 from an alert request shows "Please log in again".

**2.1 Routing**
- 2.1.1 Built: `server.ts` creates the Express app, registers `express.json()` (middleware: parses JSON bodies into `req.body`), the routes, then the error-handling middleware (4 parameters, registered last), then listens on `PORT`.
- 2.1.2 Built routes: `GET /api/health`, `GET /api/airports` (code + city + `destinations` it has flights to, sorted by city; for the From/To dropdowns, F1/F2), `GET /api/flights`, `POST /api/auth/register` (201 / 409), `POST /api/auth/login` (200 / 401), `POST /api/auth/logout` (204), `GET /api/auth/me` (200 / 401), `GET /api/alerts`, `POST /api/alerts` (201), `PATCH /api/alerts/:id` (200), `DELETE /api/alerts/:id` (204). Unknown or other-user id → 404. *Planned:* a router per resource once `server.ts` gets too long.
- 2.1.3 Handlers read `req.params` (`:id`), `req.query` (always strings), `req.body` (real JSON types), call pure helpers, run SQL and reply with `res.status(…).json(…)`.

**2.2 Validation and rules**
- 2.2.1 Built for search: `parseSearchQuery` (`backend/src/flights/search.ts`) converts and checks the query string (3-letter codes, real dates, integer ranges, allowed cabin/sort values, repeated params rejected) → 400 `{ errors: { field: message } }`. `page` 1–10000 (default 1), `pageSize` 1–50 (default 10; the cap stops one request asking for everything).
- 2.2.2 Built for alerts: `parseAlertInput(body, 'create'|'update')` (`backend/src/alerts/alerts.ts`): unknown fields rejected; codes, real dates, integer ranges (JSON numbers, not strings), cabin allow-list, `active` boolean; origin ≠ destination and from ≤ to when both are sent; create fills defaults, update returns only the sent fields (empty → 400). The database re-checks with named constraints (FK to `airports(iata_code)`, CHECKs); `dbErrorToFieldErrors` turns those refusals (codes 23503, 23514) into 400 field errors, e.g. a PATCH that sends only `departTo`. Duplicate-alert prevention comes later.
- 2.2.3 **Authentication (Phase 8, `backend/src/auth/auth.ts` + routes in `server.ts`):** `parseCredentials` (email lowercased, password 8–200 chars, not trimmed). Passwords stored as `scrypt$salt$hash` (Node `crypto.scrypt`, 16-byte random salt, checked with `timingSafeEqual`). Login = a new `sessions` row (SHA-256 of a 32-byte random token, `expires_at` = now + 7 days) and an `sid` cookie (`HttpOnly`, `SameSite=Lax`, `Path=/`, no `Secure` because dev is http). Wrong password, unknown email and no password (old demo user) all get the same 401 message. Logout deletes the row. Register uses `INSERT … ON CONFLICT (email) DO NOTHING RETURNING` → no row = 409.
- 2.2.4 **Authorization / ownership:** `app.use('/api/alerts', requireUser)` runs before every alert route: it hashes the cookie's token, finds an unexpired session (JOIN users), puts the user in `res.locals.user`, or answers 401. `currentUserId(res)` reads it; every alert query has `user_id = $n`, and the API has no user-id field, so another user's alert id → 404. Integration test proves B can't list/PATCH/DELETE A's alert. The Phase 6 demo user remains (row + alerts) with `password_hash` NULL: nobody can log in as it.
- 2.2.5 Not built (known gaps): login rate limiting, `Secure` cookie (HTTPS), deleting expired session rows, password reset, account deletion.

**2.3 Database access**
- 2.3.1 One shared `pg.Pool`, configured from the `DATABASE_URL` environment variable.
- 2.3.2 Values go in as `$1, $2…` placeholders. Column names for `ORDER BY` can't be placeholders, so they come from a fixed allow-list.
- 2.3.2a Built: `buildSearchSql` adds each filter with the next `$n`; the date filter is `[day 00:00 UTC, +1 day)` on the raw `departs_at` column so the route index stays usable; sort comes from the `SORTS` map; `LIMIT $n OFFSET $n` are the last two placeholders. It also returns `countText`/`countValues`: `SELECT COUNT(*)` over the same `FROM … WHERE`, without ORDER BY/LIMIT. The route runs both and replies `{ results, page, pageSize, total }`.
- 2.3.3 Search and health still catch their own DB errors (500 / 503). Alert routes have no try/catch: Express 5 sends errors from async routes to the error-handling middleware at the bottom of `server.ts`: known constraint refusals → 400 field errors, bad JSON body → 400, anything else → 500 `{ message }` with details only in the server log. *Planned:* unique violation (`23505`) → 409 when duplicate alerts are blocked.
- 2.3.4 Built: `buildAlertUpdate` puts only the sent fields in `SET`, column names from the `COLUMNS` allow-list, values as placeholders, `WHERE id = $n AND user_id = $n`, `RETURNING` the row. Dates are selected as `::text` so `'2027-01-05'` isn't turned into a JS Date at local midnight.

**3.1 Schema**
- 3.1.1 Built: `airports`, `airlines`, `flights` (the schedule), `flight_availability` (seats + points per flight per cabin; split because one flight has several cabins and availability changes often). Built (migration 002): `users` and `flight_alerts` (user FK `ON DELETE CASCADE`, origin/destination FK → `airports(iata_code)`, date range, passengers, optional max points/cabin, `active`, index on `user_id`). Migration 003: `users.password_hash` (NULL = can't log in) and `sessions` (`token_hash` PK, `user_id` FK `ON DELETE CASCADE`, `expires_at`).
- 3.1.2 Constraints: primary keys, foreign keys with deliberate `ON DELETE` behaviour, `UNIQUE` (IATA code; airline + flight number + departure), `CHECK` (seats ≥ 0, points > 0, origin <> destination).
- 3.1.3 Migrations are numbered `.sql` files applied in order and recorded in a `schema_migrations` table, so each runs once.

**3.2 Seed data**
- 3.2.1 Reference data (airports, airlines) is fixed; flights are generated from a fixed random seed so every run produces the same rows.
- 3.2.2 Dates are fixed (2027-01-01 + 60 days, random seed 42), so every run and every PC gets identical rows (proven with an md5 checksum).
- 3.2.3 On api start the seed runs with `--if-empty` (skips if data exists). Full re-seed is explicit (`docker compose exec api npm run seed`), runs in one transaction, and never deletes the Docker volume. It TRUNCATEs the flight tables but `DELETE`s airports (Phase 7 fix): `flight_alerts` references airports, and Postgres refuses to TRUNCATE a referenced table. So a re-seed works with no alerts and refuses (rolls back) while alerts exist; it never wipes alerts.

**3.3 Querying**
- 3.3.1 Search = `SELECT … FROM flights JOIN airports (×2) JOIN airlines JOIN flight_availability WHERE … ORDER BY … LIMIT … OFFSET …` plus a `COUNT(*)` for total pages (built). One result row = one cabin on one flight. OFFSET still reads the skipped rows; fine at this size (keyset pagination would matter only for deep pages).
- 3.3.2 Index `flights_route_departure_idx` on (origin, destination, departs_at) exists; `EXPLAIN` shows an Index Scan. `EXPLAIN ANALYZE` of the paged query (Phase 5): every table read by an index, 0.12 ms execution.
- 3.3.3 Multi-step writes (e.g. update availability + insert notification in Phase 11) run in one transaction.

## Docker — how the pieces are coordinated

| Compose service | Image | Inside the network | From your Windows PC |
|---|---|---|---|
| `db` | official `postgres:18` image | `db:5432` | not published, on purpose; use `docker compose exec db psql -U flights -d flights` |
| `api` | built from `backend/Dockerfile` | `api:3000` | `localhost:3000` |
| `web` | built from `frontend/Dockerfile` (Vite dev server) | `web:5173` | `localhost:5173` ← open this in the browser |
| `partner` | same image as `api`, `command:` runs `src/partner/server.ts` (FAKE partner airline, Phase 10) | `partner:4000` | not published: only `api` calls it |

- `api` calls `partner` through `partner/client.ts`: 2 s timeout, up to 2 retries (200 ms, 400 ms) on 5xx or connection errors only; no retry on 4xx, timeouts or broken JSON. Every fare is checked and translated (`transformPartnerResponse`); bad fares are skipped and counted. `api` has no `depends_on: partner`, on purpose: search and alerts must work when the partner is down.

- `api` connects to `postgres://…@db:5432/…`. `db` is a Compose service name; Docker's internal DNS resolves it. Inside the `api` container, `localhost` means the `api` container itself, not your PC and not the database.
- The browser runs on Windows, outside the Docker network, so it can't resolve `api`. It calls `localhost:5173/api/...`, and the Vite dev server (inside the network) proxies that to `http://api:3000`.
- `db` has a `pg_isready` healthcheck, and `api` waits for `service_healthy`. A *running* Postgres container isn't necessarily *ready* to accept connections.
- Postgres data lives on the named volume `pgdata`. `docker compose down` keeps it; `docker compose down -v` **deletes it**.
- In development, source folders are bind-mounted, so code edits don't need a rebuild. Changing `package.json` or a Dockerfile does.
- Settings come from `.env` (gitignored). `.env.example` (committed) lists the names with safe placeholder values. Without a `.env`, `docker-compose.yml` uses local-practice fallbacks (`${NAME:-fallback}`), so a fresh clone starts with one command.
- CI: `.github/workflows/ci.yml` (GitHub Actions) runs `docker compose up -d --build` on a clean Linux machine with no `.env`, waits for `/api/health`, then `pwsh ./scripts/verify.ps1`.

## Repository structure (built so far + planned)

```
flightrewards-lab/
├── docker-compose.yml        # the four services, network, volume
├── .env.example              # variable names + safe sample values (committed, optional to copy)
├── .github/workflows/ci.yml  # GitHub Actions: fresh-clone check on every push
├── README.md
├── docs/
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── migrations/           # 001_init.sql, 002_…sql
│   ├── src/
│   │   ├── server.ts         # entry: middleware, routes (health, flights, alerts), error handler   [built]
│   │   ├── flights/search.ts # search validation + SQL builder; search.test.ts next to it   [built]
│   │   ├── alerts/alerts.ts  # alert validation + SQL builders + DB-error mapping; alerts.test.ts   [built]
│   │   ├── auth/auth.ts      # credentials check, scrypt hashing, session tokens, readCookie; auth.test.ts   [built]
│   │   ├── partner/server.ts # FAKE partner airline (own container), can be slow/broken on request   [built]
│   │   ├── partner/client.ts # fetchPartner (timeout + retries) + transformPartnerResponse; client.test.ts   [built]
│   │   ├── app.ts            # builds the Express app (importable by tests without listening)
│   │   ├── db/pool.ts        # the shared pg Pool (2 s connection timeout)
│   │   ├── db/migrate.ts     # applies migrations in order
│   │   ├── db/seed.ts        # deterministic seed
│   │   ├── routes/           # HTTP only: parse request, call service, send response
│   │   ├── services/         # validation + business rules + SQL for one resource
│   │   └── middleware/errorHandler.ts
│   └── integration/api.integration.ts # real HTTP requests to the running api   [built]
└── frontend/
    ├── Dockerfile
    ├── vite.config.ts        # includes the /api proxy to http://api:3000
    └── src/
        ├── main.tsx, App.tsx # App = the page: search/login/airport state + requests; wires the pieces   [built, split F3]
        ├── AppHeader.tsx     # skip link, brand, fictional-data badge, email + Log out   [F3]
        ├── SearchForm.tsx    # search fields + button (no state of its own)   [F3]
        ├── SearchResults.tsx # idle/loading/invalid/failed/empty/table, pager, live announcement   [F3]
        ├── searchApi.ts      # fetch /api/flights + pure helpers (pageCount); searchApi.test.ts next to it   [built]
        ├── Alerts.tsx        # alert state + requests + keyboard focus; draws AlertForm + AlertList   [built, split F3]
        ├── AlertForm.tsx     # create/edit form (no state of its own)   [F3]
        ├── AlertList.tsx     # alerts table, row buttons, inline "Delete?" question   [F3]
        ├── alertsApi.ts      # fetch /api/alerts + pure helpers; alertsApi.test.ts   [built]
        ├── Login.tsx         # log in / create account form   [built]
        ├── authApi.ts        # fetch /api/auth/* + pure helpers; authApi.test.ts   [built]
        ├── Field.tsx         # Field (label + input + API error), AirportSelect, RouteFields, CabinSelect   [built F1, F3]
        ├── airportsApi.ts    # fetch /api/airports + pure helpers; airportsApi.test.ts   [built F1]
        └── styles.css        # the whole look: variables, layout, forms, tables, states, phone rules   [built F1]
```

**Frontend rule (F3):** the two "owner" components (`App`, `Alerts`) hold state, make requests and move keyboard focus; every other component only draws what it gets as props and reports clicks/changes through callback props. Files stay flat in `src/` (no `components/` folder: 14 files is still easy to scan). UI handoff notes: `docs/DESIGN.md`.

Two backend layers, not three: `routes/` (HTTP) and `services/` (rules + SQL). A separate repository layer only earns its place if services get large or SQL needs to be shared, and that call gets made with evidence, not up front.

## Decisions

- **TypeScript**, run directly by Node 26; `tsc --noEmit` only type-checks.
- **Images:** `node:26-alpine`, `postgres:18`.
- **Flights vs availability:** split (see 3.1.1).
- **Test runner:** Node's built-in `node --test` (`npm test` in backend/ and frontend/), no extra dependency. Frontend tests cover the pure logic in `searchApi.ts`; the screen is checked in the browser (component tests would need Vitest + Testing Library: not added). It finds `*.test.ts` files itself. Unit tests sit next to the code they test. Integration tests (`backend/integration/*.integration.ts`, `npm run test:integration`) send real requests to the running stack; the different name keeps them out of `npm test`, which must work without a database.
- **Still flat after Phase 8:** routes in `server.ts` (~230 lines), logic in `flights/search.ts`, `alerts/alerts.ts`, `auth/auth.ts`. The planned `routes/`/`services/` split waits until `server.ts` is hard to read.
- **Partner API = read-through, no storage** (Phase 10): asked live on every request; nothing saved, so no duplicate handling yet. Timeout → 504, any other partner failure or unusable answer → 502. No new dependency (Node's `fetch` + `AbortSignal.timeout`). A stopped partner container shows up as a **timeout** (504), not a refused connection: Docker's DNS lookup of the missing name hangs ~5 s (`EAI_AGAIN`), longer than our 2 s limit.
- **Auth = server-side sessions + HttpOnly cookie, no new dependency** (Phase 8): `crypto.scrypt` instead of bcrypt, `res.cookie` (Express) + our own `readCookie` instead of `cookie-parser`. Chosen over JWT: logout really ends the session (row deleted), and the page's JS never holds the token. Same origin through the Vite proxy, so no CORS setup.
