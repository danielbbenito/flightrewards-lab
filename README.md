# FlightRewards Lab: Reward Flight Search & Alert Manager

A practice full-stack app for searching **fictional** reward-flight seats and managing flight alerts.
React (Vite) → Node.js + Express API → PostgreSQL, all started by Docker Compose.

> Practice project on made-up data. Not affiliated with any real airline or reward-flight service.

> **Demo user:** there is no login yet. Every alert belongs to one built-in demo user
> (`demo@example.test`). This is a teaching shortcut, **not security**: anyone who can reach the
> API can read and change those alerts.

## Requirements
- Docker Desktop (running)
- Node.js 26 + npm. Only needed to run the type checks and tests from your PC; the app itself runs in Docker.

## Start it (from a fresh clone)
All commands run in **normal PowerShell**, from the **project root** (the folder with `docker-compose.yml`).

1. Create your settings file from the template, then change `POSTGRES_PASSWORD` in `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Build and start the three containers (db, api, web):
   ```powershell
   docker compose up -d --build
   ```
   On its first start the api creates the tables (migrations) and loads the seed data (10 airports,
   2,880 flights). Later starts skip the seed if data already exists.
3. Open http://localhost:5173. Try MNL → SIN on 2027-01-05 (the seed has flights for the 60 days from 2027-01-01).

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
It runs the type checks, the unit tests (backend + frontend), checks the 3 containers and the health
route, and runs the integration tests (real HTTP requests to the running API). It ends with
"All checks passed." Individually, from `backend/` or `frontend/`: `npm test` (unit tests, no
database needed); from `backend/`: `npm run test:integration` (needs the containers running).

## API
| Method + path | What | Answers |
|---|---|---|
| `GET /api/health` | API can reach the database | 200 / 503 |
| `GET /api/flights?origin=MNL&destination=SIN&date=2027-01-05` | search; optional `passengers`, `cabin`, `maxPoints`, `sort`, `page`, `pageSize` | 200 `{ results, page, pageSize, total }` / 400 `{ errors }` |
| `GET /api/alerts` | the demo user's alerts, active first | 200 `{ alerts }` |
| `POST /api/alerts` | create (`origin`, `destination`, `departFrom`, `departTo`; optional `passengers`, `maxPoints`, `cabin`, `active`) | 201 / 400 |
| `PATCH /api/alerts/:id` | change only the fields sent | 200 / 400 / 404 |
| `DELETE /api/alerts/:id` | delete | 204 / 404 |

Bad input gets 400 with one message per field. Unexpected failures get 500 with a short, safe message; the details go to the api log only (`docker compose logs api`).

## Where things live
```
docker-compose.yml          the three services, network, data volume
backend/migrations/         SQL that creates the tables, applied in order once
backend/src/server.ts       routes + the error handler
backend/src/flights/        search validation + SQL builder (+ unit tests)
backend/src/alerts/         alert validation + SQL builders (+ unit tests)
backend/src/db/             connection pool, migration runner, seed
backend/integration/        integration tests against the running API
frontend/src/App.tsx        search form + results
frontend/src/Alerts.tsx     alert form + list
frontend/src/*Api.ts        fetch calls + pure helpers (+ unit tests)
docs/                       progress, architecture, cheat sheet
```
More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
