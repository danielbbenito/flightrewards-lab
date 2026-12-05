# Architecture — Reward Flight Search & Alert Manager

> Status (2026-12-05): Phases 1–5 built (Docker stack, health route, schema, migrations, seed, `GET /api/flights` with pagination, React search form + paged results). Parts for later phases are marked *planned*. Keep this doc true to the code as each phase lands.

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
- 1.1.2 Now: origin/destination are plain text inputs. *Planned:* dropdowns filled from `GET /api/airports`, not hardcoded in React.
- 1.1.3 Now: the form has `noValidate`, so all validation is the API's (its 400 messages show next to each field). *Planned:* light browser-side checks for fast feedback only; the API still re-checks everything.

**1.2 Talk to the API**
- 1.2.1 Built: `toQueryString` (`frontend/src/searchApi.ts`) builds the query with `URLSearchParams`, trimming values and leaving out empty optional fields.
- 1.2.2 Built: `searchFlights` = `fetch` + `async/await` + `try/catch`. `fetch` does **not** throw on 400/500, so `readSearchResponse(status, body)` sorts every answer into `ok | invalid | failed`; only a network failure lands in `catch`.
- 1.2.3 Built: one `status` state (`idle | loading | ok | invalid | failed`) in `App.tsx` decides which UI shows. Double-submit: the Search button is `disabled` while `loading`. Stale/overlapping responses: `runSearch` numbers each request with a `useRef` counter and drops any answer that isn't from the newest request. Previous/Next re-run the `submitted` form (not the live form) with another page.
- 1.2.4 Observed: with the db stopped, the "failed" message took ~10 s to appear (the api waits before giving up). Cause not investigated yet.

**1.3 Render and stay in sync**
- 1.3.1 Built: results render with `.map()` into a table. The API doesn't send an id, so the `key` is `flightNumber-departsAt-cabin` (unique per row).
- 1.3.2 Sort and page controls change state, which triggers a new request; the *server* sorts and pages.
- 1.3.3 After an alert is created/edited/deleted, local state is updated from the API's response, not from what the form assumed.

**2.1 Routing**
- 2.1.1 An entry file creates the Express app, registers `express.json()`, routers and the error handler, then listens on `PORT`.
- 2.1.2 One router per resource: `/api/health`, `/api/airports`, `/api/flights`, `/api/alerts`.
- 2.1.3 Handlers read `req.params`, `req.query` (always strings), `req.body`, call a service and reply with `res.status(…).json(…)`.

**2.2 Validation and rules**
- 2.2.1 Built for search: `parseSearchQuery` (`backend/src/flights/search.ts`) converts and checks the query string (3-letter codes, real dates, integer ranges, allowed cabin/sort values, repeated params rejected) → 400 `{ errors: { field: message } }`. `page` 1–10000 (default 1), `pageSize` 1–50 (default 10; the cap stops one request asking for everything).
- 2.2.2 Business rules live in services: origin ≠ destination, date range in order, points > 0. Duplicate-alert prevention comes later.
- 2.2.3 **Demo user (teaching shortcut, not security):** a fixed user id stands in for "the logged-in user" until Phase 8 replaces it with real auth and ownership checks in the SQL `WHERE`.

**2.3 Database access**
- 2.3.1 One shared `pg.Pool`, configured from the `DATABASE_URL` environment variable.
- 2.3.2 Values go in as `$1, $2…` placeholders. Column names for `ORDER BY` can't be placeholders, so they come from a fixed allow-list.
- 2.3.2a Built: `buildSearchSql` adds each filter with the next `$n`; the date filter is `[day 00:00 UTC, +1 day)` on the raw `departs_at` column so the route index stays usable; sort comes from the `SORTS` map; `LIMIT $n OFFSET $n` are the last two placeholders. It also returns `countText`/`countValues`: `SELECT COUNT(*)` over the same `FROM … WHERE`, without ORDER BY/LIMIT. The route runs both and replies `{ results, page, pageSize, total }`.
- 2.3.3 Now: each route catches its own DB errors (search → 500 `{ message }`, health → 503). *Planned:* one error middleware: validation → 400, not found → 404, unique violation (`23505`) → 409, anything else → 500 with a generic message (details only in server logs).

**3.1 Schema**
- 3.1.1 Built: `airports`, `airlines`, `flights` (the schedule), `flight_availability` (seats + points per flight per cabin; split because one flight has several cabins and availability changes often). *Planned:* `users` + `alerts` in Phase 6 (passwords in Phase 8).
- 3.1.2 Constraints: primary keys, foreign keys with deliberate `ON DELETE` behaviour, `UNIQUE` (IATA code; airline + flight number + departure), `CHECK` (seats ≥ 0, points > 0, origin <> destination).
- 3.1.3 Migrations are numbered `.sql` files applied in order and recorded in a `schema_migrations` table, so each runs once.

**3.2 Seed data**
- 3.2.1 Reference data (airports, airlines) is fixed; flights are generated from a fixed random seed so every run produces the same rows.
- 3.2.2 Dates are fixed (2027-01-01 + 60 days, random seed 42), so every run and every PC gets identical rows (proven with an md5 checksum).
- 3.2.3 On api start the seed runs with `--if-empty` (skips if data exists). Full re-seed is explicit (`docker compose exec api npm run seed`), runs in one transaction, and never deletes the Docker volume.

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

- `api` connects to `postgres://…@db:5432/…`. `db` is a Compose service name; Docker's internal DNS resolves it. Inside the `api` container, `localhost` means the `api` container itself, not your PC and not the database.
- The browser runs on Windows, outside the Docker network, so it can't resolve `api`. It calls `localhost:5173/api/...`, and the Vite dev server (inside the network) proxies that to `http://api:3000`.
- `db` has a `pg_isready` healthcheck, and `api` waits for `service_healthy`. A *running* Postgres container isn't necessarily *ready* to accept connections.
- Postgres data lives on the named volume `pgdata`. `docker compose down` keeps it; `docker compose down -v` **deletes it**.
- In development, source folders are bind-mounted, so code edits don't need a rebuild. Changing `package.json` or a Dockerfile does.
- Settings come from `.env` (gitignored). `.env.example` (committed) lists the names with safe placeholder values.

## Repository structure (built so far + planned)

```
flightrewards-lab/
├── docker-compose.yml        # the three services, network, volume
├── .env.example              # variable names + safe sample values (committed)
├── README.md
├── docs/
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── migrations/           # 001_init.sql, 002_…sql
│   ├── src/
│   │   ├── server.ts         # entry: routes (health, flights) + starts listening   [built]
│   │   ├── flights/search.ts # search validation + SQL builder; search.test.ts next to it   [built]
│   │   ├── app.ts            # builds the Express app (importable by tests without listening)
│   │   ├── db/pool.ts        # the shared pg Pool (2 s connection timeout)
│   │   ├── db/migrate.ts     # applies migrations in order
│   │   ├── db/seed.ts        # deterministic seed
│   │   ├── routes/           # HTTP only: parse request, call service, send response
│   │   ├── services/         # validation + business rules + SQL for one resource
│   │   └── middleware/errorHandler.ts
│   └── test/
└── frontend/
    ├── Dockerfile
    ├── vite.config.ts        # includes the /api proxy to http://api:3000
    └── src/
        ├── main.tsx, App.tsx # App = search form + results + status   [built]
        ├── searchApi.ts      # fetch /api/flights + pure helpers; searchApi.test.ts next to it   [built]
        └── components/       # split out SearchForm, ResultsList, ... when App.tsx gets too big (alerts, Phase 6)
```

Two backend layers, not three: `routes/` (HTTP) and `services/` (rules + SQL). A separate repository layer only earns its place if services get large or SQL needs to be shared, and that call gets made with evidence, not up front.

## Decisions

- **TypeScript**, run directly by Node 26; `tsc --noEmit` only type-checks.
- **Images:** `node:26-alpine`, `postgres:18`.
- **Flights vs availability:** split (see 3.1.1).
- **Test runner:** Node's built-in `node --test` (`npm test` in backend/ and frontend/), no extra dependency. Frontend tests cover the pure logic in `searchApi.ts`; the screen is checked in the browser (component tests would need Vitest + Testing Library: not added). It finds `*.test.ts` files itself. Tests sit next to the code they test.
- **Phase 3 kept it flat:** no `routes/`/`services/` folders yet; one route in `server.ts` and one `flights/search.ts`. Split when there's a second resource (Phase 6 alerts).
