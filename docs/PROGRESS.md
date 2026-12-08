# Progress

Short on purpose: current state + what's next. Older detail lives in git history (`git log -p docs/PROGRESS.md`).

## Current phase: 7 — Tier A completion (built 2026-12-08, branch `phase-7-tier-a`)
Next step: Phase 8 (registration, login, sessions, ownership) in a new session.

**Built:**
- `backend/integration/api.integration.ts`: 6 integration tests = real HTTP requests to the running api (search 200 + 400; alert lifecycle POST 201 → listed → PATCH 200 → DELETE 204 → 404; unknown airport → 400; bad JSON → 400; `/abc` → 404). Created alerts are deleted in `after()`. `npm run test:integration` (backend/); named `.integration.ts` so plain `npm test` (no database) doesn't pick it up. `verify.ps1` runs it last.
- `README.md`: fresh-clone setup, stop, verify, API table, where things live, demo-user warning.
- **Bug fix (found by the fresh-clone check):** on an EMPTY database the api crashed at start: the seed's `TRUNCATE … airports` is refused because `flight_alerts` (Phase 6) references `airports`, even with zero alerts. Existing databases never showed it (`--if-empty` skipped the seed). Fix in `backend/src/db/seed.ts`: TRUNCATE only the flight tables, `DELETE FROM airports` + restart its id. DELETE checks row by row, so with alerts present a re-seed refuses and rolls back instead of wiping them.

**Verified (2026-12-08):** integration tests 6/6 failed with the api stopped, 6/6 passed with it running; the demo user's alert count unchanged afterwards (8). Fresh clone in a throwaway folder (own Compose project `frclone`, own volume), following README literally: first start → api exited with the TRUNCATE error; after the fix → "Seeded 10 airports, 3 airlines, 2880 flights, 10320 availability rows"; `npm ci` ×2 + `verify.ps1` → All checks passed; web → 200. Re-seed with an alert present → refused (`alert_origin_airport`), alert kept, search still 5 results. Back on the normal stack: `verify.ps1` All checks passed; alerts survived `down`/`up` (8).

**Tier A checklist** (from "Tier A done means" below): fresh clone + `.env` copy starts everything ✅ (after the fix) · migrations + seed run ✅ · search with filters, sort, pagination ✅ · loading/error/empty states ✅ (Phase 4–5 screenshots) · bad input → 400 field errors ✅ · alerts create/list/edit/pause/delete ✅, survive `down`/`up` ✅ · automated tests ✅ (32 + 18 unit, 6 integration) · README steps work as written ✅.

**Gaps a 5-hour assessment might expose** (not built, by design or not yet):
- Integration tests run against the dev database (no separate test database); they need the seed's MNL→SIN data.
- Frontend has no component tests (would need Vitest + Testing Library).
- `web` runs the Vite dev server, not a production build.
- No `GET /api/airports` / dropdowns; no duplicate-alert prevention; no login (Phase 8).

**Hands-on (Daniel's change):** Phase 6 hands-on done (PR #6: active alerts listed first). Phase 7 hands-on done: Daniel wrote the 7th integration test (paused alert listed after an active one; filled `indexOf(active.body.id) < indexOf(paused.body.id)` after a first try with SQL words), saw it fail with `active DESC` removed from `server.ts`, pass with it back (7/7).

## Done
| Phase | Date | Result (verified by running it) |
|---|---|---|
| 0 Tools | 2026-12-01 | WSL 3.0.5, Docker Desktop 4.101.0 (Docker 29.10.1, Compose v5.8.1); `hello-world` runs. Node 26.13.1, npm 11.20.0, Git 2.39.3. |
| 1 Vertical slice | 2026-12-02 | db (postgres:18, volume `pgdata`, healthcheck, no ports) ← api (Express 5, `/api/health`, safe 503) ← web (React 19 + Vite 8, `/api` proxy, polling reload). Data survives `down`/`up`. |
| 2 Schema + seed | 2026-12-04 | Migration 001 (airports, airlines, flights, flight_availability; PK/FK/UNIQUE/CHECK; route+departure index). Runner records files in `schema_migrations`. Seed: 10 airports, 3 airlines, 2,880 flights, 10,320 availability rows; same md5 on re-seed; 5 bad inserts rejected; `EXPLAIN` → Index Scan. |
| 3 Search API | 2026-12-05 | `GET /api/flights` (`backend/src/flights/search.ts` + route in `server.ts`). 11 `node --test` tests seen failing first, then passing. Real requests: filters/sorts correct (2 pax drops a 1-seat cabin), empty → `{"results":[]}`, bad input → 400 per-field errors, `sort=...;DROP TABLE` → 400, db stopped → 500 safe message. `verify.ps1` all passed. Hands-on: Daniel added `arrives_asc` (test first) and fixed two bugs himself. |
| 4 Search UI | 2026-12-05 | `frontend/src/App.tsx` (controlled form, one `status` state, results table) + `frontend/src/searchApi.ts`. 8 frontend `node --test` tests seen failing first (module missing), then passing; `verify.ps1` now runs them, all passed. Browser screenshots: results (MNL→SIN 2027-01-05, 5 rows), 400 field errors (MNL→MNL, 12 pax), empty (MNL→LHR), loading, failed (db stopped), recovered after `start db`. |
| 4 hands-on | 2026-12-05 | Daniel added "N flights found" (JSX `{}` + `<>` fragment). |
| 5 Pagination + reliability | 2026-12-05 | `page`/`pageSize` + `LIMIT/OFFSET` + `COUNT(*)`; pager on the submitted search; Search disabled while loading; stale answers dropped (`useRef` counter); 2 s db connection timeout. 15 + 10 tests. Hands-on: Daniel added a "Last" button. |
| 6 Alert CRUD | 2026-12-07 | Migration 002 (`users` + demo user, `flight_alerts` with FKs/CHECKs), `alerts/alerts.ts`, 4 routes + error-handling middleware, `Alerts.tsx`. 17 + 8 tests. Hands-on: Daniel ordered the list active-first. |
| 7 Tier A completion | 2026-12-08 | See "Current phase" above. |
| Workflow | 2026-12-04 | `/phase` skill, `scripts/verify.ps1` (typechecks, tests, 3 services, health), one phase per session. |

## Decisions
- **TypeScript**, run directly by Node 26 (type stripping, no build step); `tsc --noEmit` type-checks. Only erasable syntax (no `enum`).
- **Flights vs availability split:** one flight has several cabins; seats/points change often while the schedule doesn't. Cabin lives on availability.
- **Fixed seed dates** (2027-01-01 + 60 days, seed 42): reproducible results instead of "relative to today".
- **Index** on (origin, destination, departs_at) added in Phase 2; `EXPLAIN` confirms it's used.
- **Bug fixed (2026-12-02):** stopping db crashed the api ("Unhandled 'error' event"). Fix: `pool.on('error')` in `backend/src/db/pool.ts`.
- **Pagination = LIMIT/OFFSET + a separate COUNT(*)** (Phase 5): simplest to explain; total pages for the UI. Stale answers are ignored with a request counter (not `AbortController`): simpler, and the old request finishing harmlessly is fine for a read.
- **Alerts (Phase 6):** origin/destination reference `airports(iata_code)` directly (readable rows, no extra JOIN; the code is UNIQUE so it can be a FK target). Date *range* (from/to) rather than one date. PATCH = partial update. Bad id → 404 (not 400). Demo user is a real row found by email; Phase 8 replaces only `currentUserId()`. Kept flat (`alerts/alerts.ts` + routes in `server.ts`), no routes/services folders yet.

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
| F1–F3 | Front-end/UI focus (decided 2026-12-08, starts after the backend phases 8, 10, 12): CSS layout + responsive design; accessibility + form/state UX; component structure + design critique/handoff. Exact split planned when we get there. | — |
| 14 | Debugging drills (planted defects) | — |
| 15 | Full technical defence | — |
| 16 | Timed 5-hour mock on an unfamiliar spec | — |
| 9, 11, 13 | Saved searches, alert matching, extras | deferred |

If the assessment date lands early, cut from the bottom: keep Tier A, one debugging session and one timed mock.

**Tier A done means:** `docker compose up` from a fresh clone + `.env` copy starts everything; migrations and seed run; search works with all filters, sort and pagination; loading/error/empty states show; bad input → 400 with field errors; demo-user alerts can be created, listed, edited, paused and deleted and survive `down`/`up`; a few automated tests pass; README steps work as written.

## Knowledge gaps to target
Express request lifecycle (middleware, central error handler) · dynamic SQL with placeholders + pagination · React async state (overlapping requests, updating after mutations) · reading an unfamiliar repo fast · JS testing.

## Retention (quizzes paused 2026-12-04)
Passed: images vs containers, volumes, admin vs normal, `.env` vs `.env.example`, Up vs healthy, service name = address, `exec`. Not yet passed: `down` vs `restart`, `ports:` publishing, safe error messages. Now: 1–2 project questions per reply, re-asked until all correct (2026-12-05). `schema_migrations` passed 2026-12-07 (open-book). Foreign keys (`REFERENCES`) passed 2026-12-08 (second try). `ORDER BY active ASC/DESC` (false < true) passed 2026-12-08 (second try). Open: why the hands-on test must create the paused alert SECOND (so it's newer, and only `active DESC` can put it below) NOT YET once ("idk", 2026-12-08).
