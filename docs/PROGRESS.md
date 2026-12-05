# Progress

Short on purpose: current state + what's next. Older detail lives in git history (`git log -p docs/PROGRESS.md`).

## Current phase: 5 — Pagination, stale requests, double-submit (built 2026-12-05, branch `phase-5-pagination`)
Next step: Phase 6 (alert CRUD) in a new session.

**Phase 5 hands-on (2026-12-05, done by Daniel):** added a "Last" button (`runSearch(submitted, Math.ceil(total / pageSize))`, same `disabled` as Next) after a piece-by-piece walkthrough of the Next button. `verify.ps1` all passed; browser: Last → "page 2 of 2", Next and Last greyed out. Merged as PR #3.

**Built:** `page` (1–10000, default 1) + `pageSize` (1–50, default 10) in `parseSearchQuery`; `buildSearchSql` returns a page query (`LIMIT $n OFFSET $n`) and a `COUNT(*)` query from the same `WHERE`; API replies `{ results, page, pageSize, total }`. UI asks for 5 per page (seed has ≤ 8 rows per route/day), shows "N flights found · page X of Y" + Previous/Next, pages through the *submitted* search, disables Search while loading, and drops stale answers with a `useRef` request counter. `pool.ts`: `connectionTimeoutMillis: 2000`.

**Verified:** backend 15 tests, frontend 10 tests (new ones seen failing first). `verify.ps1` all passed. Real requests SIN→LHR 2027-02-27 pageSize 5: page 1 = 5 rows, page 2 = 1, page 3 = 0, total 6; `page=0|abc|1.5`, `pageSize=51` → 400. Browser: page 1 of 2 → Next → page 2 (still SIN→LHR after editing To without searching); button shows "Searching…" disabled while loading; stale race (temporary 3 s API delay on MNL, removed after): MNL answer arrived after SIN→LHR and was ignored. `EXPLAIN ANALYZE` of the paged query: index scans only, 0.12 ms.

**Timeout fix (evidence):** db stopped → search took 5 s (log: `getaddrinfo EAI_AGAIN db`, Docker DNS can't resolve a stopped container). After the 2 s timeout: 2.0 s ×3, safe 500, api stays up. Gotcha found while testing: restarting the api *while db is stopped* makes `migrate` fail on start, so the api never comes up (proxy → 502). Start db first.

**Open items:** origin/destination are text inputs (airport dropdowns planned). OFFSET reads and throws away skipped rows; fine here, keyset pagination only matters for deep pages.

## Done
| Phase | Date | Result (verified by running it) |
|---|---|---|
| 0 Tools | 2026-12-01 | WSL 3.0.5, Docker Desktop 4.101.0 (Docker 29.10.1, Compose v5.8.1); `hello-world` runs. Node 26.13.1, npm 11.20.0, Git 2.39.3. |
| 1 Vertical slice | 2026-12-02 | db (postgres:18, volume `pgdata`, healthcheck, no ports) ← api (Express 5, `/api/health`, safe 503) ← web (React 19 + Vite 8, `/api` proxy, polling reload). Data survives `down`/`up`. |
| 2 Schema + seed | 2026-12-04 | Migration 001 (airports, airlines, flights, flight_availability; PK/FK/UNIQUE/CHECK; route+departure index). Runner records files in `schema_migrations`. Seed: 10 airports, 3 airlines, 2,880 flights, 10,320 availability rows; same md5 on re-seed; 5 bad inserts rejected; `EXPLAIN` → Index Scan. |
| 3 Search API | 2026-12-05 | `GET /api/flights` (`backend/src/flights/search.ts` + route in `server.ts`). 11 `node --test` tests seen failing first, then passing. Real requests: filters/sorts correct (2 pax drops a 1-seat cabin), empty → `{"results":[]}`, bad input → 400 per-field errors, `sort=...;DROP TABLE` → 400, db stopped → 500 safe message. `verify.ps1` all passed. Hands-on: Daniel added `arrives_asc` (test first) and fixed two bugs himself. |
| 4 Search UI | 2026-12-05 | `frontend/src/App.tsx` (controlled form, one `status` state, results table) + `frontend/src/searchApi.ts`. 8 frontend `node --test` tests seen failing first (module missing), then passing; `verify.ps1` now runs them, all passed. Browser screenshots: results (MNL→SIN 2027-01-05, 5 rows), 400 field errors (MNL→MNL, 12 pax), empty (MNL→LHR), loading, failed (db stopped), recovered after `start db`. |
| 4 hands-on | 2026-12-05 | Daniel added "N flights found" (JSX `{}` + `<>` fragment). |
| 5 Pagination + reliability | 2026-12-05 | See "Current phase" above. |
| Workflow | 2026-12-04 | `/phase` skill, `scripts/verify.ps1` (typechecks, tests, 3 services, health), one phase per session. |

## Decisions
- **TypeScript**, run directly by Node 26 (type stripping, no build step); `tsc --noEmit` type-checks. Only erasable syntax (no `enum`).
- **Flights vs availability split:** one flight has several cabins; seats/points change often while the schedule doesn't. Cabin lives on availability.
- **Fixed seed dates** (2027-01-01 + 60 days, seed 42): reproducible results instead of "relative to today".
- **Index** on (origin, destination, departs_at) added in Phase 2; `EXPLAIN` confirms it's used.
- **Bug fixed (2026-12-02):** stopping db crashed the api ("Unhandled 'error' event"). Fix: `pool.on('error')` in `backend/src/db/pool.ts`.
- **Pagination = LIMIT/OFFSET + a separate COUNT(*)** (Phase 5): simplest to explain; total pages for the UI. Stale answers are ignored with a request counter (not `AbortController`): simpler, and the old request finishing harmlessly is fine for a read.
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
Passed: images vs containers, volumes, admin vs normal, `.env` vs `.env.example`, Up vs healthy, service name = address, `exec`. Not yet passed: `down` vs `restart`, `ports:` publishing, safe error messages. Now: 1–2 project questions per reply, re-asked until all correct (2026-12-05). Open: `schema_migrations` (purpose answered right 2026-12-05; "what goes wrong without it" NOT YET twice → now asked open-book).
