# Progress

Short on purpose: current state + what's next. Older detail lives in git history (`git log -p docs/PROGRESS.md`).

## Pivot (2026-12-09): UI first, studying paused
Daniel's call: finish the project + a polished UI/front end ASAP for his job submission; studying (questions, drills, hands-on) resumes after submission. **F1 done (below). Next step: UI phase F2 (accessibility + form/state UX), in a new session.** Phase 12 moves after the UI, only if time.

## Last built phase: F1 — Polished, responsive UI (built 2026-12-09, branch `phase-f1-ui`)

**Built** (no new dependencies: one plain CSS file that Vite imports):
- `frontend/src/styles.css`: CSS variables (colours, radius, shadow), header bar, cards, 4/2-column form grid, buttons (primary/danger/small), tables with tags (cabin, Active/Paused), states (skeleton loading, error banner, empty panel), focus rings, reduced-motion. Phones (≤640 px): tables turn into stacked cards using each cell's `data-label`, the form stays 2 columns (1 below 360 px), and a long email is cut with "…".
- `frontend/src/Field.tsx`: label + input + the API's error under it (red border), replacing three copies of `errorFor`.
- `App.tsx`: header (brand, "Fictional practice data" badge, email + Log out), search card, results card (`aria-live`), "Try again" on a failed search repeats the last search + page (`lastRun` ref). `Alerts.tsx`, `Login.tsx`: same field/table/state styles; alert list "Try again"; "Saving…" while busy.
- Daniel's requests (same day): a paused alert's whole row is greyed out except a blue Resume button. From/To are dropdowns "City (CODE)" sorted by city (typing a letter jumps there, a browser feature), fed by a new `GET /api/airports` (`server.ts`) via `airportsApi.ts` + `AirportSelect` in `Field.tsx`; if the list fails to load, a plain code input is shown instead. Tests first: 1 integration test (failed with 404, then passed), 3 frontend unit tests (failed: module missing, then passed). `verify.ps1` All checks passed (53 + 26 unit, 17 integration). Browser: 10 airports listed Cebu…Tokyo, typing "L" selected London (LHR), LHR→SIN search → 4 flights, paused row screenshot.

**Verified (2026-12-09):** `verify.ps1` All checks passed (53 backend + 23 frontend unit, 16 integration, 4 services), run again after the last CSS change. Browser pane, desktop: idle, results (MNL→SIN), field errors (MNL→MNL, 12 pax), page 2 of 2 (SIN→LHR), empty (SIN→HKG), login, alerts with Active + Paused. Mobile 375 px: header, form, result cards, loading skeleton + failed banner (db stopped with `docker compose stop db`, started again, data kept), Try again → 6 results, alert cards, login. A local test account `f1-screens@example.test` with 2 alerts now exists in the dev database.

**Gaps (for F2):** after Next/Previous the results block is redrawn, so keyboard focus is lost; Delete still uses `window.confirm`; no success message after saving an alert; when one field has an error, its grid row grows and neighbours misalign slightly; routes with no flights can still be picked in the dropdowns (they give the "no seats" panel).

**Paused study (resume here):** debugging drill 14a, run 2026-12-09 on a throwaway branch `drill-14a` (discarded; no code changes kept). Bug 1 (SQL, search) and bug 2 (API, alert PATCH) found and fixed by Daniel with hints, `verify.ps1` All checks passed after each. Bug 3 (React, pagination ticket) not started; Claude has the details. Daniel also asked for a plain-language rewrite of cheat sheet §12.

## Phase 10 — Simulated external flight API (built 2026-12-08, merged)

**Built** (no new dependencies: Node's `fetch` + `AbortSignal.timeout`):
- `backend/src/partner/server.ts`: FAKE partner airline (fictional), its own Compose service `partner` (same image as api, `command:` override, no `ports:`). `GET /availability?flight=&date=` in ITS format (`cabinCode`, `seatsLeft`, `pointsCost` as text); `fault=slow` (5 s), `error` (503), `bad` (+2 nonsense fares).
- `backend/src/partner/client.ts` (+ 10 unit tests, with a throwaway `node:http` server inside the test): `fetchPartner` = 2 s timeout, 2 retries (200/400 ms) on 5xx/connection errors only; `PartnerError` with `kind` timeout / unavailable / bad_response. `transformPartnerResponse` = their fields → ours, bad fares skipped and counted, no `fares` list → null.
- `server.ts`: `GET /api/flights/:id/partner-availability` → 200 `{ flightId, fares, skipped }` / 404 / 400 (bad `simulate`) / 502 / 504; practice hook `?simulate=` passed to the partner. Read-through: nothing stored.
- `docker-compose.yml` (+ `PARTNER_URL`, no `depends_on: partner` on purpose), `verify.ps1` now expects 4 services. 4 integration tests.

**Verified (2026-12-08):** unit tests failed first (`client.ts` missing), then 52/52. New integration tests 4/4 failed against the old api, then 16/16. `verify.ps1`: All checks passed (52 backend + 23 frontend unit, 16 integration, 4 services). Real requests (flight 1): normal 200 in 34 ms; `bad` 200 `skipped: 2`; `error` 502 in 617 ms (3 attempts: the retry pauses show in the time); `slow` 504 in 2006 ms; partner container stopped → **504** (not 502 as planned: the Docker DNS lookup of the stopped `partner` hangs 5 s with `EAI_AGAIN`, measured), `/api/health` still ok; started again → 200. Api log shows each reason; responses only `{ message }`.

**Gaps (not built):** no UI for partner seats; nothing cached or stored (Phase 11 territory); no overall time budget across retries; `?simulate=` is a practice hook a real api wouldn't expose; no circuit breaker (stop calling a partner that keeps failing).

**Hands-on (Daniel's change, Phase 10):** skip a fare whose `pointsCost` is above 1,000,000 (obviously wrong data). Test first in `backend/src/partner/client.test.ts`, then one extra condition in `transformPartnerResponse`. Status: done 2026-12-08. First try had `pointsCost: '1000000'` (= the limit, not above it) and `skipped: 1000000` (a count of fares, not points); after the explanation Daniel used `'1000001'` (right on the boundary) + `skipped: 1`, saw it fail for the right reason, added `&& points <= 1_000_000`: 53/53, `verify.ps1` All checks passed.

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
| 8 Auth + ownership | 2026-12-08 | Migration 003 (`password_hash`, `sessions`), `auth/auth.ts` (scrypt, session tokens), register/login/logout/me, `requireUser` on alerts, ownership via `AND user_id`. 9 + 5 unit, 12 integration tests. Hands-on: Daniel refused password = email. |
| 10 External API | 2026-12-08 | See "Phase 10" above. |
| F1 Polished UI | 2026-12-09 | See "F1" above. |
| Workflow | 2026-12-04 | `/phase` skill, `scripts/verify.ps1` (typechecks, tests, services running (4 since Phase 10), health), one phase per session. |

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
| F1–F3 | Front-end/UI focus (decided 2026-12-08; moved to NEXT on 2026-12-09, before Phase 12): CSS layout + responsive design; accessibility + form/state UX; component structure + design critique/handoff. Exact split planned when we get there. | — |
| 14 | Debugging drills (planted defects) | — |
| 15 | Full technical defence | — |
| 16 | Timed 5-hour mock on an unfamiliar spec | — |
| 9, 11, 13 | Saved searches, alert matching, extras | deferred |

If the assessment date lands early, cut from the bottom: keep Tier A, one debugging session and one timed mock.

**Tier A done means:** `docker compose up` from a fresh clone + `.env` copy starts everything; migrations and seed run; search works with all filters, sort and pagination; loading/error/empty states show; bad input → 400 with field errors; demo-user alerts can be created, listed, edited, paused and deleted and survive `down`/`up`; a few automated tests pass; README steps work as written.

## Knowledge gaps to target
Express request lifecycle (middleware, central error handler) · dynamic SQL with placeholders + pagination · React async state (overlapping requests, updating after mutations) · reading an unfamiliar repo fast · JS testing.

## Retention (quizzes paused 2026-12-04)
Passed: images vs containers, volumes, admin vs normal, `.env` vs `.env.example`, Up vs healthy, service name = address, `exec`. Not yet passed: `down` vs `restart`, `ports:` publishing, safe error messages. Now: 1–2 project questions per reply, re-asked until all correct (2026-12-05). `schema_migrations` passed 2026-12-07 (open-book). Foreign keys (`REFERENCES`) passed 2026-12-08 (second try). `ORDER BY active ASC/DESC` (false < true) passed 2026-12-08 (second try). Why the hands-on test creates the paused alert SECOND passed 2026-12-08 (second try). What `currentUserId()` returned before Phase 8 (the demo user's id, for every request) passed 2026-12-08 (second try, reworded). `result.rowCount` = 0 because `id = $n AND user_id = $m` can't both match another user's alert passed 2026-12-08 (third try). Phase 10 batch passed 2026-12-08 (second try, after a from-scratch explanation with the waiter/kitchen analogy): 503 every time → 3 attempts in total; 504 = the partner's problem (too slow) vs 500 = our code. Plans: Daniel said (2026-12-08) he approves phase plans without understanding them, so plans now open with a plain-language version. Prompt suggestions turned off 2026-12-08 at Daniel's request (they were revealing answers).
