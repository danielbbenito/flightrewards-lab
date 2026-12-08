# Progress

Short on purpose: current state + what's next. Older detail lives in git history (`git log -p docs/PROGRESS.md`).

## Current phase: 8 — Accounts, login, ownership (built 2026-12-08, branch `phase-8-auth`)
Next step: Phase 10 (simulated external flight API) in a new session, then debugging drill 14a.

**Built** (no new dependencies):
- Migration `003_auth.sql`: `users.password_hash` (NULL = can't log in) + `sessions` (`token_hash` PK, `user_id`, `expires_at`).
- `backend/src/auth/auth.ts` (+ 9 unit tests): `parseCredentials`, `hashPassword`/`verifyPassword` (`crypto.scrypt`, random salt, `timingSafeEqual`), `newSessionToken`/`hashToken` (32 random bytes; DB keeps SHA-256), `readCookie`.
- `server.ts`: `POST /api/auth/register` (201 / 400 / 409), `login` (200 / 401, one message for every failure), `logout` (204, deletes the session row), `GET /api/auth/me`; `requireUser` middleware on `/api/alerts` (401 without a valid session); `currentUserId(res)` from `res.locals.user`. `DEMO_USER_SQL` removed.
- Frontend: `authApi.ts` (+ 4 tests), `Login.tsx`, `App.tsx` checks `/me` on load and shows Login or (email + Log out + Alerts); demo banner removed; alert 401 → "Please log in again" (+1 test).
- Integration tests rewritten (12): two fixed test users (`itest-a/b@example.test`, registered once, then logged in), 401 on every alert route without a cookie, 400/409 register, same 401 message for wrong password + unknown email, logout kills only that session, **B can't list/PATCH/DELETE A's alert (404) and A's alert is unchanged**.
- Decision: demo user row + its 8 alerts kept (Daniel, 2026-12-08), no password, so unreachable. Deleting it would cascade to the alerts.

**Verified (2026-12-08):** auth unit tests failed first (module missing), then 9/9. Integration 12/12 failed against the old api, then 12/12 after the change (first run = register path, `verify.ps1` run = login path). `verify.ps1`: All checks passed (41 backend + 23 frontend unit, 12 integration). Real requests: alerts with no cookie → 401; register → 201 + `sid` cookie HttpOnly, 7-day expiry; `/me` 200; alerts 200 `[]`; login as `demo@example.test` → 401; logout 204 → alerts 401. psql: hashes start `scrypt$`, demo `password_hash` NULL with 8 alerts, sessions hold hashes only, test users 0 alerts after cleanup. Browser: logged-out form, wrong password → "Email or password is incorrect", login → "Logged in as …", reload stays logged in, `document.cookie` = `""`, logout → form again after reload.

**Gaps (not built):** login rate limiting; `Secure` cookie (needs HTTPS); expired session rows never deleted; password reset; account deletion; integration tests leave 2 test users + a manual-check user in the dev database. Plus the Phase 7 gaps: no separate test database, no frontend component tests, Vite dev server not a production build, no `/api/airports`, no duplicate-alert prevention.

**Hands-on (Daniel's change, Phase 8):** refuse a password that equals the email. Test first in `backend/src/auth/auth.test.ts`, then one `if` in `parseCredentials`. Status: done (merged in PR #8): Daniel's test filled in correctly and seen failing; the `if` line given in full with each piece explained (the blanks version was too much new syntax); 42/42 backend unit tests, `verify.ps1` All checks passed.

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
| 7 Tier A completion | 2026-12-08 | 6 integration tests (`verify.ps1` runs them), README, seed fix (TRUNCATE refused on a fresh db → DELETE airports). Fresh clone verified. Hands-on: Daniel wrote the active-before-paused integration test. |
| 8 Auth + ownership | 2026-12-08 | See "Current phase" above. |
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
| 14a | First debugging drill (moved earlier 2026-12-08, Daniel's choice, for confidence): a few planted bugs across api/SQL/React; Daniel finds them using the cheat sheet §0 + logs before getting answers | — |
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
Passed: images vs containers, volumes, admin vs normal, `.env` vs `.env.example`, Up vs healthy, service name = address, `exec`. Not yet passed: `down` vs `restart`, `ports:` publishing, safe error messages. Now: 1–2 project questions per reply, re-asked until all correct (2026-12-05). `schema_migrations` passed 2026-12-07 (open-book). Foreign keys (`REFERENCES`) passed 2026-12-08 (second try). `ORDER BY active ASC/DESC` (false < true) passed 2026-12-08 (second try). Why the hands-on test creates the paused alert SECOND passed 2026-12-08 (second try). What `currentUserId()` returned before Phase 8 (the demo user's id, for every request) passed 2026-12-08 (second try, reworded). Open: B PATCH/DELETEs A's alert → 404 ✅ (2nd try), but `result.rowCount` = 0 because `AND user_id = $n` matches no row: NOT YET twice ("idk"). Prompt suggestions turned off 2026-12-08 at Daniel's request (they were revealing answers).
