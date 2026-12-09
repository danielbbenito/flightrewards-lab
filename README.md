# FlightRewards Lab: Reward Flight Search & Alert Manager

[![CI](https://github.com/danielbbenito/flightrewards-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/danielbbenito/flightrewards-lab/actions/workflows/ci.yml)

A full-stack app for searching **fictional** reward-flight seats and managing flight alerts.
React (Vite) → Node.js + Express API (TypeScript) → PostgreSQL, all started by one Docker Compose command.

> Practice project on made-up data. Not affiliated with any real airline or reward-flight service.

![Search results on desktop](docs/screenshots/search-results.png)

## Features
- **Search** by route and date, with passengers, cabin and max points filters, 4 sort orders and pagination.
  Clear loading, empty, error and "fix these fields" states. From/To only offer routes that exist.
- **Accounts + flight alerts:** register / log in (session cookie), then create, edit, pause, resume
  and delete alerts. Each user sees and changes only their own alerts.
- **Validation on the server:** bad input gets 400 with one message per field, shown next to that field.
- **Unreliable partner API:** a fake partner airline service that the api calls with a 2 s timeout and
  retries; failures become clean 502/504 answers instead of crashes.
- **Accessible, responsive UI:** real labels, linked error messages, deliberate keyboard focus,
  screen-reader announcements; tables turn into cards on phones. Notes in [docs/DESIGN.md](docs/DESIGN.md).

| Field errors (400) | Alerts | Phone (375 px) |
|---|---|---|
| ![Field errors](docs/screenshots/field-errors.png) | ![Alerts list with a paused alert](docs/screenshots/alerts.png) | ![Phone layout](docs/screenshots/phone.png) |

## Run it (one command)
Needs Docker Desktop running. From the project root (the folder with `docker-compose.yml`), in normal PowerShell:
```powershell
docker compose up -d --build
```
Then open http://localhost:5173 and try **MNL → SIN on 2027-01-05** (the seed has flights for the 60 days
from 2027-01-01). Create an account with any made-up email to use alerts.

This starts four containers: db (Postgres), api, web, and `partner` (the fake partner airline). On its
first start the api creates the tables (migrations) and loads the seed data (10 airports, 2,880 flights).
No `.env` file is needed: `docker-compose.yml` has local-practice fallbacks. To use your own database
password, copy `.env.example` to `.env` and change it before the first start.

Every push is checked by GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)): a clean
machine runs that same command, then the type checks, unit tests and integration tests.

> **Local only:** the session cookie has no `Secure` flag (that needs HTTPS) and login has no rate
> limit yet. Don't expose this app to the internet as-is.

## Key decisions
- **Parameterized SQL** (`pg` placeholders) everywhere; sort order comes from an allow-list, never from the request text.
- **Plain SQL migrations + a deterministic seed** (fixed dates and random seed), so every clone has the same data.
- **Sessions in Postgres** (random token, only its hash stored) with an httpOnly cookie; passwords hashed with scrypt. Someone else's alert id answers 404, not 403.
- **Partner calls fail safely:** timeout, retries only on errors worth retrying, bad data skipped and counted.
- **Few dependencies:** Express, `pg`, React, Vite. Tests use Node's built-in `node --test`.

## Known limitations / next steps
- No alert matching yet (alerts are stored, nothing notifies you when seats appear).
- Partner seats have no UI and nothing is cached; no circuit breaker for a partner that keeps failing.
- No login rate limit or HTTPS setup (see "Local only" above).
- UI gaps are listed in [docs/DESIGN.md](docs/DESIGN.md) ("Known, not fixed"), e.g. tall result cards on phones.

## Requirements (for the tests)
Node.js 26 + npm, only to run the type checks and tests from your PC; the app itself runs in Docker.

The API is also reachable directly, e.g. http://localhost:3000/api/health.

## Stop it
```powershell
docker compose down
```
Your data stays in the Docker volume `pgdata`. `docker compose down -v` would **delete all data**: don't use it unless you mean to.

## Check it works
Install the test tools once (from the project root):
```powershell
npm --prefix backend ci; npm --prefix frontend ci
```
Then, with the containers running:
```powershell
.\scripts\verify.ps1
```
It runs the type checks, the unit tests (backend + frontend), checks the 4 containers and the health
route, and runs the integration tests (real HTTP requests to the running API). It ends with
"All checks passed." Individually, from `backend/` or `frontend/`: `npm test` (unit tests, no
database needed); from `backend/`: `npm run test:integration` (needs the containers running).

## API
| Method + path | What | Answers |
|---|---|---|
| `GET /api/health` | API can reach the database | 200 / 503 |
| `GET /api/flights?origin=MNL&destination=SIN&date=2027-01-05` | search; optional `passengers`, `cabin`, `maxPoints`, `sort`, `page`, `pageSize` | 200 `{ results, page, pageSize, total }` / 400 `{ errors }` |
| `GET /api/flights/:id/partner-availability` | live seats for one flight from the fake partner airline; practice hook `?simulate=slow\|error\|bad` | 200 `{ flightId, fares, skipped }` / 404 / 502 partner failed / 504 partner too slow |
| `POST /api/auth/register` | `{ email, password }` (8–200 chars); logs you in | 201 `{ id, email }` / 400 / 409 taken |
| `POST /api/auth/login` | `{ email, password }`; sets the `sid` cookie | 200 `{ id, email }` / 400 / 401 |
| `POST /api/auth/logout` | ends this session | 204 |
| `GET /api/auth/me` | who is logged in | 200 `{ id, email }` / 401 |
| `GET /api/alerts` 🔒 | your alerts, active first | 200 `{ alerts }` |
| `POST /api/alerts` 🔒 | create (`origin`, `destination`, `departFrom`, `departTo`; optional `passengers`, `maxPoints`, `cabin`, `active`) | 201 / 400 |
| `PATCH /api/alerts/:id` 🔒 | change only the fields sent | 200 / 400 / 404 |
| `DELETE /api/alerts/:id` 🔒 | delete | 204 / 404 |

🔒 = needs the login cookie, otherwise 401. Someone else's alert id answers 404, as if it didn't exist.
Bad input gets 400 with one message per field. Unexpected failures get 500 with a short, safe message; the details go to the api log only (`docker compose logs api`).

## Where things live
```
docker-compose.yml          the four services, network, data volume
.github/workflows/ci.yml    GitHub Actions: fresh machine → compose up → verify script
backend/migrations/         SQL that creates the tables, applied in order once
backend/src/server.ts       routes + the error handler
backend/src/flights/        search validation + SQL builder (+ unit tests)
backend/src/alerts/         alert validation + SQL builders (+ unit tests)
backend/src/auth/           password hashing, session tokens, cookie reading (+ unit tests)
backend/src/partner/        server.ts = the FAKE partner airline; client.ts = timeout, retries, checking its data (+ unit tests)
backend/src/db/             connection pool, migration runner, seed
backend/integration/        integration tests against the running API
frontend/src/App.tsx        the page: search state + requests; puts the pieces below together
frontend/src/AppHeader.tsx, SearchForm.tsx, SearchResults.tsx   header, search form, results card
frontend/src/Login.tsx      log in / create account form
frontend/src/Alerts.tsx     alert state + requests (shown when logged in); draws AlertForm.tsx + AlertList.tsx
frontend/src/Field.tsx      shared form pieces: Field, AirportSelect, RouteFields, CabinSelect
frontend/src/*Api.ts        fetch calls + pure helpers (+ unit tests)
docs/                       progress, architecture, cheat sheet, DESIGN.md (UI handoff)
```
More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
