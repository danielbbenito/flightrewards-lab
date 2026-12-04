# Progress

Short on purpose: current state + what's next. Older detail lives in git history (`git log -p docs/PROGRESS.md`).

## Current phase: 4 — React search form + results
Next step: a search form in React that calls `GET /api/flights` and shows results with loading, error (incl. the 400 field errors) and empty states. Before Claude builds it: Daniel's hands-on task from Phase 3 (below).

**Daniel's hands-on task (do it yourself, ask for hints only):** add sort option `arrives_asc` (earliest arrival first). Where: the `SORTS` map in `backend/src/flights/search.ts`, plus one new test in `search.test.ts` written first. Check: `npm --prefix backend test` (project root), then `docker compose restart api` and request `...&sort=arrives_asc`.

## Done
| Phase | Date | Result (verified by running it) |
|---|---|---|
| 0 Tools | 2026-12-01 | WSL 3.0.5, Docker Desktop 4.101.0 (Docker 29.10.1, Compose v5.8.1); `hello-world` runs. Node 26.13.1, npm 11.20.0, Git 2.39.3. |
| 1 Vertical slice | 2026-12-02 | db (postgres:18, volume `pgdata`, healthcheck, no ports) ← api (Express 5, `/api/health`, safe 503) ← web (React 19 + Vite 8, `/api` proxy, polling reload). Data survives `down`/`up`. |
| 2 Schema + seed | 2026-12-04 | Migration 001 (airports, airlines, flights, flight_availability; PK/FK/UNIQUE/CHECK; route+departure index). Runner records files in `schema_migrations`. Seed: 10 airports, 3 airlines, 2,880 flights, 10,320 availability rows; same md5 on re-seed; 5 bad inserts rejected; `EXPLAIN` → Index Scan. |
| 3 Search API | 2026-12-05 | `GET /api/flights` (`backend/src/flights/search.ts` + route in `server.ts`). 11 `node --test` tests seen failing first, then passing. Real requests: filters/sorts correct (2 pax drops a 1-seat cabin), empty → `{"results":[]}`, bad input → 400 per-field errors, `sort=...;DROP TABLE` → 400, db stopped → 500 safe message. `verify.ps1` all passed. |
| Workflow | 2026-12-04 | `/phase` skill, `scripts/verify.ps1` (typechecks, tests, 3 services, health), one phase per session. |

## Decisions
- **TypeScript**, run directly by Node 26 (type stripping, no build step); `tsc --noEmit` type-checks. Only erasable syntax (no `enum`).
- **Flights vs availability split:** one flight has several cabins; seats/points change often while the schedule doesn't. Cabin lives on availability.
- **Fixed seed dates** (2027-01-01 + 60 days, seed 42): reproducible results instead of "relative to today".
- **Index** on (origin, destination, departs_at) added in Phase 2; `EXPLAIN` confirms it's used.
- **Bug fixed (2026-12-02):** stopping db crashed the api ("Unhandled 'error' event"). Fix: `pool.on('error')` in `backend/src/db/pool.ts`.
- Users/alerts arrive with the Phase 6 migration.

## Roadmap (brief §20)
| Phase | What | Tier |
|---|---|---|
| 3 | `GET /api/flights`: validation, filters, sorting | A |
| 4 | React search form + results | A |
| 5 | Pagination, stale-request handling, double-submit | A |
| 6 | Alert CRUD (demo user) | A |
| 7 | Tests, persistence check, README, Tier A review | A |
| 8 | Registration, login, sessions, ownership | B |
| 10 | Simulated external flight API (timeouts, validation, retries) | B |
| 12 | Reporting with JOIN / GROUP BY / aggregates | B |
| 14 | Debugging drills (planted defects) | — |
| 15 | Full technical defence | — |
| 16 | Timed 5-hour mock on an unfamiliar spec | — |
| 9, 11, 13 | Saved searches, alert matching, extras | deferred |

If the assessment date lands early, cut from the bottom: keep Tier A, one debugging session and one timed mock.

**Tier A done means:** `docker compose up` from a fresh clone + `.env` copy starts everything; migrations and seed run; search works with all filters, sort and pagination; loading/error/empty states show; bad input → 400 with field errors; demo-user alerts can be created, listed, edited, paused and deleted and survive `down`/`up`; a few automated tests pass; README steps work as written.

## Knowledge gaps to target
Express request lifecycle (middleware, central error handler) · dynamic SQL with placeholders + pagination · React async state (overlapping requests, updating after mutations) · reading an unfamiliar repo fast · JS testing.

## Retention (quizzes paused 2026-12-04)
Passed: images vs containers, volumes, admin vs normal, `.env` vs `.env.example`, Up vs healthy, service name = address, `exec`. Not yet passed: `down` vs `restart`, `ports:` publishing, safe error messages. Now: 1–2 project questions per reply, re-asked until all correct (2026-12-05). Open: `schema_migrations` purpose (answered wrong 2026-12-05).
