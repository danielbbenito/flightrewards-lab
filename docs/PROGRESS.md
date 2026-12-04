# Progress

## Current phase: 3 — Flight search API (Phase 2 done 2026-12-04)

Quizzes paused 2026-12-04 at Daniel's request (behind schedule): replies now end with 1–2 project questions only. See CLAUDE.md.

Phase 0 done 2026-12-01: Docker 29.10.1, Compose v5.8.1, `docker run --rm hello-world` works on Daniel's PC.

### Phase 1 step 1 — Postgres in Compose (2026-12-01)
- Files: `docker-compose.yml` (service `db`, image `postgres:18`, named volume `pgdata`, `pg_isready` healthcheck, no published ports), `.env.example` (committed), `.env` (local, gitignored, random dev password).
- Verified by Claude: `docker compose config` OK; `docker compose up -d db` → status `healthy`; `psql` query returned PostgreSQL 18.7; `docker compose down` removed the container and kept volume `flightrewards-lab_pgdata`.
- Daniel's task: run it himself, plus the persistence experiment (create table → down → up → data still there).
### Phase 1 step 2 — Express API in Compose (2026-12-01)
- Files: `backend/package.json` (express 5.3, pg 8.23; dev: typescript 7.0, @types/*), `backend/src/server.ts` (GET /api/health → `SELECT now()`; 503 with safe message on DB failure), `backend/src/db.ts` (pg Pool from DATABASE_URL), `backend/Dockerfile` (node:26-alpine, `npm ci`, runs `node src/server.ts` with no build step), `backend/tsconfig.json` (type-check only), compose `api` service (port 3000, bind-mounted `src`, waits for db healthy).
- Verified by Claude: `npm run typecheck` clean; `docker compose up -d --build` → api started after db healthy; `GET http://localhost:3000/api/health` → `{"status":"ok","dbTime":…}`; bind mount visible inside container. Stack then stopped with `docker compose down` (volume kept).
- Daniel's exercise ✅ (2026-12-01): added a `message` field to the health response, ran `docker compose restart api`, browser showed it. Edit + restart flow verified. (The test field is still in server.ts, uncommitted; remove before the next step.)
- Not yet verified: the 503 path (db down).
### Phase 1 step 3 — React (Vite) web service (2026-12-02) → Phase 1 done
- Files: `frontend/` (package.json: react 19.3, vite 8.4, @vitejs/plugin-react 6.3, typescript 7.0; index.html; vite.config.ts with `/api` proxy to `API_PROXY_TARGET` and polling file watch; src/main.tsx; src/App.tsx fetches /api/health and shows loading / ok / error; Dockerfile; .dockerignore), compose `web` service (port 5173, bind-mounted src, `API_PROXY_TARGET=http://api:3000`).
- Verified by Claude: `npm run typecheck` clean; `docker compose up -d --build` → all three services up; http://localhost:5173 shows "API and database are up" with the DB time; editing App.tsx updated the page without a restart (live reload via polling).
- **Bug found and fixed:** `docker compose stop db` crashed the api ("Unhandled 'error' event" from the pg Pool when Postgres closed the idle connection). Fix: `pool.on('error', ...)` in `backend/src/db.ts`. Retested: db up → 200; db stopped → 503 safe message, api stays up; db started again → 200 (recovers by itself).
### Phase 2 — Schema, migrations, seed (2026-12-04)
- Decision: flights (schedule) and flight_availability (seats + points per cabin) are separate tables, because one flight has several cabins and availability changes often without the schedule changing. Cabin lives on availability, not on flights (differs from the brief's provisional model). Users/alerts/saved flights deferred to the Phase 6 migration, when they're built. Times stored as UTC `timestamptz`.
- Files: `backend/migrations/001_create_flight_tables.sql` (PKs, FKs, NOT NULL, UNIQUE, CHECKs, route+departure index), `backend/src/db/migrate.ts` (schema_migrations table, one transaction per file), `backend/src/db/seed.ts` (mulberry32 seed 42, fixed dates 2027-01-01 + 60 days, 10 real airports, 3 fictional airlines, 12 routes both ways, 2 departures/day; multi-row parameterized inserts; one transaction; `--if-empty` mode), `db.ts` moved to `src/db/pool.ts`, package scripts `migrate`/`seed`/`start:docker`, Dockerfile copies migrations and runs `start:docker`, compose bind-mounts `backend/migrations`.
- Verified by Claude: typecheck clean; first start applied 001 and seeded 10 airports, 3 airlines, 2,880 flights, 10,320 availability rows; restart → "Migrations up to date" + "Seed skipped"; full re-seed gave the identical md5 checksum (deterministic); 5 bad inserts rejected (duplicate cabin, unknown cabin, negative seats, origin = destination, unknown airline FK); sample MNL→SIN search ran with joins; `EXPLAIN` shows Index Scan on `flights_route_departure_idx`.
- Next: Phase 3 — `GET /api/flights` with validation, filters, sorting.

## Context for a new session
- Brief: docs/PROJECT_BRIEF.md (updated 2026-11-30). It replaces the Next.js/NestJS/analytics plan.
- Planned architecture: docs/ARCHITECTURE.md. No application code exists yet.
- Daniel's assessment date isn't confirmed; plan assumes ≥ 14 days from 2026-11-30.
- Daniel's portfolio site is finished (2026-11-30); this project + interview study get his full focus.
- Quizzes: 3–4 questions at the end of every reply, retried with fresh questions until perfect; the build doesn't wait on them (see CLAUDE.md).

## Phase 0 checks (run 2026-11-30 in PowerShell on Daniel's PC)

| Tool | Result |
|---|---|
| Node.js | v26.13.1 ✅ |
| npm | 11.20.0 ✅ |
| Git | 2.39.3 ✅ (works; older but fine) |
| Docker / Docker Compose | **not installed** ❌ |
| WSL | **not installed** ❌ (Docker Desktop needs WSL 2) |
| PostgreSQL on Windows | not installed. Not needed: it runs in Docker, and `psql` runs inside the container. |
| Virtualization | a hypervisor is already running (HypervisorPresent = True), so WSL 2 should work |
| Hardware | 64 GB RAM, 308 GB free on C:, i7-12700 (plenty for Docker) |
| winget | available |

**Blocker:** install WSL 2 and Docker Desktop (Daniel does this; it needs admin rights and a restart).

Phase 0 is done when `docker --version`, `docker compose version` and `docker run --rm hello-world` all succeed and Daniel passes the Phase 0 retention test.

## Superseded from the earlier brief
Next.js → React + Vite. NestJS → Express. Prisma/TypeORM → `pg` with raw parameterized SQL. GA4/PostHog analytics → dropped (Phase 12 "reporting" is SQL aggregation, not product analytics). Docker: optional → core, from Phase 1. Vercel/hosting → not needed. Docs set → README, ARCHITECTURE, LEARNING_NOTES, ASSESSMENT_PROTOCOLS, INTERVIEW_PREP, PROGRESS.

## Decisions waiting
- **TypeScript (recommended) vs JavaScript.** Reasons for TS: Daniel thinks in C# types; types catch mistakes in AI-generated code; most professional React/Node repos use TS; Vite supports it out of the box; Node 26 runs `.ts` files directly (type stripping), so no extra build step in the backend container. Costs: one more thing to learn (`tsconfig`, type errors), and only erasable TS syntax works in Node (no `enum`). TS is JavaScript plus annotations, so reading a plain-JS starter repo stays easy. Keep types simple: interfaces for request/response shapes and DB rows, no clever generics.

## Roadmap (phases from brief §20; not one phase per day)

| Phase | What | Tier |
|---|---|---|
| 0 | Tools, Docker install, architecture overview | — |
| 1 | Vertical slice in Compose: React → Express → Postgres → one row back on screen | A |
| 2 | Schema, migrations, deterministic seed | A |
| 3 | `GET /api/flights` with validation, filters, sorting | A |
| 4 | React search form + results | A |
| 5 | Pagination, stale-request handling, double-submit | A |
| 6 | Alert CRUD (demo user) | A |
| 7 | Tests, Docker persistence check, Tier A review | A |
| 8 | Registration, login, sessions, ownership | B |
| 10 | Simulated external flight API (timeouts, validation, retries) | B |
| 12 | Reporting with JOIN / GROUP BY / aggregates | B |
| 14 | Debugging exercises (planted defects) | — |
| 15 | Full technical defence | — |
| 16 | Timed 5-hour mock on an unfamiliar spec | — |
| 9, 11, 13 | Saved flights/searches, alert matching + notifications, extra improvements | deferred |

**Why defer 9 and 11:** they mostly repeat patterns from 6 (CRUD) and add background-job design. Auth (8), external APIs (10), aggregation (12) and debugging (14) are each a distinct, plausible assessment shape. Pick 9/11 back up if time remains.

## Minimum Tier A (what "done" means before Tier B)
`docker compose up` from a fresh clone + `.env` copy starts all three services; migrations and seed run; search works with origin, destination, date, passengers, max points, sort and pagination; loading/error/empty states show; bad input gets a 400 with field errors; alerts can be created, listed, edited, paused and deleted for the demo user and survive `docker compose down` / `up`; a few automated tests pass; README setup steps work as written.

## Flexible 14-day plan (adjust to real progress)

| Day | Focus |
|---|---|
| 1 | Phase 0: install Docker, images vs containers, ports, retention test |
| 2 | Phase 1: vertical slice in Compose; trace one request end to end |
| 3 | Phase 2: schema, constraints, migrations, seed; SQL practice in `psql` |
| 4 | Phase 3: search API, parameterized dynamic WHERE, validation |
| 5 | Phase 4: React search UI; mock walkthrough: "search over a supplied dataset" |
| 6 | Phase 5: pagination, stale requests; EXPLAIN ANALYZE |
| 7 | Phase 6: alert CRUD end to end |
| 8 | Phase 7: tests + Tier A review; 2-hour mini-mock (CRUD on a new resource) |
| 9 | Phase 8: auth + ownership; test unauthorized access |
| 10 | Phase 10: external API simulation; Phase 14 debugging drills (Docker + backend) |
| 11 | Phase 12: reporting queries; Phase 14 drills (frontend + DB) |
| 12 | Phase 16: full 5-hour timed mock on an unfamiliar spec |
| 13 | Defence interview on the mock, fix weak spots |
| 14 | Phase 15: full defence of the main app; buffer |

If the assessment date lands earlier, cut from the bottom: keep Tier A, one debugging session and one timed mock.

## Highest-priority knowledge gaps (based on what Daniel reported; not tested yet)
1. Docker: never used; it's on the confirmed stack.
2. Express request lifecycle: middleware order, error propagation, central error handler.
3. SQL beyond basic CRUD: dynamic filters with placeholders, pagination, constraints, migrations.
4. React async state: `useEffect`, overlapping requests, updating state after mutations.
5. Reading an unfamiliar repo quickly (entry points, scripts, config).
6. JS testing tools (none used yet).

## Retention test results
- 2026-11-30 Quiz 1 (image vs container, `--rm`, admin rights, localhost inside a container): not passed. Daniel couldn't recall the answers; I re-explained with a different analogy (built game vs running game) and set Quiz 1b on the same concepts.
- 2026-11-30 Quiz 1b: 2/4. Correct: one image vs many containers; localhost inside a container (roughly). Missed: volumes keep DB data after the container is deleted; admin is needed for system changes. Quiz 1c re-tests those two.
- 2026-12-01 Quiz 1c: volumes ✅ (both questions), why not run everything as admin ✅. Missed: thought `npm install` needs ADMIN ("installing something = system change"). It only writes into the project folder (`node_modules`), so it's NORMAL. Quiz 1d re-tests admin vs normal.
- 2026-12-01 Quiz 1d: 4/4 ✅. Admin vs normal passed. (Small refinement given: winget starts unelevated and the installer asks for admin only for the step that changes Windows.) All Phase 0 concepts passed.
- From Quiz 2 onward, one question per quiz revisits an older concept (spaced review).
- 2026-12-01 Quiz 2: 1/4. ✅ `down -v` deletes the volume (review). ❌ what `db` is (service name = network address), ❌ why secrets go in `.env` and which file is committed, ❌ Up vs healthy (healthcheck). Daniel got distracted mid-quiz; tip given to answer straight after reading. Quiz 2b re-tests the three misses.
- Daniel did the persistence experiment himself (create table → down → up → row still there → dropped table) ✅.
- 2026-12-01 Quiz 2b: 2/4. ✅ `.env` gitignored vs template committed (called it ".env.data"; it's `.env.example`). ✅ Up vs healthy + why the healthcheck matters. ❌ service-name mismatch (`postgres-server` vs `db`). ❌ explain `docker compose exec db psql -U flights -d flights` (partial). Daniel said he feels he has no context for anything → gave a one-page big-picture map before more new material. Quiz 2c re-tests the two misses.
- 2026-12-02 Quiz 2c: 4/4 ✅. Service name = address (rename breaks `@db:5432` in DATABASE_URL and `depends_on: db`), `exec` + service name, client/server/save-file map, `down` keeps the volume. Service names and `exec` passed. Small refinement given: `exec` runs a *command* inside an *already-running* container.
- 2026-12-02: cheat sheet created (docs/CHEATSHEET.md, docs/cheatsheet.html with click-to-copy, Google Doc copy). From now on quizzes are split into closed-book and open-book questions.
- 2026-12-02 Quiz 3 (first closed/open split): 1.5/4. Closed: ❌ `down` vs `restart api`; ❌ why the browser reaches the api but not the db (answer: `ports:` publishes api's 3000; db has no `ports:`). Open: ✅ new npm package needs `up -d --build`; ½ logs command right, but the reason the browser doesn't see the real error is the api's deliberate safe message (don't leak internals), not "browser can't reach db". Quiz 3b re-tests these three.
- Agreed: copy-pasting commands is fine. Instead, quizzes include "explain this command" items, and a small core set of commands should become recall-level.

## Install progress (cont.)
- 2026-12-01: WSL 3.0.5 verified after restart. Docker Desktop 4.101.0 installed via winget. Next: first launch, then the verify commands.

## Install progress
- 2026-11-30: `wsl --install --no-distribution` succeeded (WSL 3.0.5 + VirtualMachinePlatform); restart pending. Docker Desktop not installed yet.
