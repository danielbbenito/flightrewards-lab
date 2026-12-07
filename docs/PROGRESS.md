# Progress

Short on purpose: current state + what's next. Older detail lives in git history (`git log -p docs/PROGRESS.md`).

## Current phase: 6 — Alert CRUD with a demo user (built 2026-12-07, branch `phase-6-alerts`)
Next step: Phase 6 hands-on (Daniel's own small change), then Phase 7 (Tier A completion) in a new session.

**Built:**
- Migration `002_create_users_and_alerts.sql`: `users` (email UNIQUE, no password yet) + the **demo user** row `demo@example.test`; `flight_alerts` (user_id FK `ON DELETE CASCADE`; origin/destination FK → `airports(iata_code)`; depart_from/depart_to dates; passengers 1–9; max_points/cabin nullable = "any"; active; timestamps). Named constraints (`alert_origin_airport`, `alert_dates_in_order`, …) so refusals map to field errors. Index on `user_id`.
- `backend/src/alerts/alerts.ts`: `parseAlertInput(body, 'create'|'update')`, `parseAlertId`, `buildAlertInsert`, `buildAlertUpdate` (SET only the sent columns, names from an allow-list), `dbErrorToFieldErrors` (23503/23514 → 400).
- `server.ts`: `express.json()` middleware; `GET/POST /api/alerts`, `PATCH/DELETE /api/alerts/:id` (201 / 200 / 204 / 404); every query has `AND user_id = $n`, the id from `currentUserId()` (always the demo user until Phase 8); one error-handling middleware (field errors → 400, bad JSON → 400, else safe 500 + full log). Alert routes have no try/catch: Express 5 forwards async errors to it.
- Frontend: `alertsApi.ts` (pure `toAlertBody`, `alertToForm`, `readAlertResponse`, `readAlertList` + fetch wrappers), `Alerts.tsx` (one form for create/edit, list with Pause/Resume, Edit, Delete with a confirm box, visible demo-user warning; list re-fetched after every change; `useEffect` loads it on first draw). `App.tsx` renders `<Alerts />`.

**Verified (2026-12-07):** backend 32 tests (17 new), frontend 18 tests (8 new), new ones seen failing first (module missing). `verify.ps1` all passed. Real requests: create → 201; unknown airport `XYZ` → 400 `origin is not a known airport code` (from the FK); 4 bad fields + unknown `maxPoint` → 400 listing all; `{not json` → 400; no body → 400; PATCH `{active:false,maxPoints:30000}` → 200; PATCH only `departTo` before departFrom → 400 (from the CHECK); PATCH `{}` → 400; PATCH id 999999 / `abc` → 404; DELETE → 204, again → 404; db stopped → 500 safe message. Browser: create, XYZ error next to the field, Edit (form filled, "Save changes") → 40,000 business, Pause → greyed "Paused", Delete with Cancel → kept, with OK (confirm stubbed in the pane, which can't click dialogs) → gone. Persistence: `docker compose down` + `up -d` (no `-v`) → the paused alert is still listed.

**Seen while testing:** ids skip numbers (a refused INSERT still uses up an identity number). Docker Desktop wasn't running at the start: `docker` commands fail with "failed to connect to the docker API ... dockerDesktopLinuxEngine" → start Docker Desktop.

**Open items:** origin/destination are text inputs (airport dropdowns planned). No duplicate-alert prevention (Tier B). Frontend has no component tests (screen checked in the browser).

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
| 6 Alert CRUD | 2026-12-07 | See "Current phase" above. |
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
| 14 | Debugging drills (planted defects) | — |
| 15 | Full technical defence | — |
| 16 | Timed 5-hour mock on an unfamiliar spec | — |
| 9, 11, 13 | Saved searches, alert matching, extras | deferred |

If the assessment date lands early, cut from the bottom: keep Tier A, one debugging session and one timed mock.

**Tier A done means:** `docker compose up` from a fresh clone + `.env` copy starts everything; migrations and seed run; search works with all filters, sort and pagination; loading/error/empty states show; bad input → 400 with field errors; demo-user alerts can be created, listed, edited, paused and deleted and survive `down`/`up`; a few automated tests pass; README steps work as written.

## Knowledge gaps to target
Express request lifecycle (middleware, central error handler) · dynamic SQL with placeholders + pagination · React async state (overlapping requests, updating after mutations) · reading an unfamiliar repo fast · JS testing.

## Retention (quizzes paused 2026-12-04)
Passed: images vs containers, volumes, admin vs normal, `.env` vs `.env.example`, Up vs healthy, service name = address, `exec`. Not yet passed: `down` vs `restart`, `ports:` publishing, safe error messages. Now: 1–2 project questions per reply, re-asked until all correct (2026-12-05). `schema_migrations` passed 2026-12-07 (open-book). Open: foreign keys (`REFERENCES` refuses a missing row; alerts' origin/destination) NOT YET once ("idk", 2026-12-07).
