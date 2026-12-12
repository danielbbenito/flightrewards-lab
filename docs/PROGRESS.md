# Progress

Short on purpose: current state + what's next. Older detail lives in git history (`git log -p docs/PROGRESS.md`).

## Studying resumed (2026-12-12)
Coding challenge: 2027-01-05 at the earliest. Short daily sessions, one topic at a time, in priority order: (1) explain the search request UI → Postgres → back, (2) database speed with lots of data (indexes, `EXPLAIN`, pagination, pooling) on `flights`, (3) DevOps basics (502 vs 504, the partner client, Docker, reverse proxies), (4) planning features out loud + grilling. **Next step: session 1 on priority 1.**

## Pivot (2026-12-09): UI first, studying paused (now lifted)
Daniel's call: finish the project + a polished UI/front end ASAP for his job submission; studying (questions, drills, hands-on) resumes after submission. **F1–F4 and S1 done. Next step: Daniel deletes `docs/SUBMISSION.md` (he writes his own email; a draft shouldn't sit in the public repo), takes the 4 README screenshots (after F4, so they show the final look), pushes; confirm the first GitHub Actions run is green; record OBS walkthrough; send his email. Phase 12 only if time.**

## Last built phase: F4 — Brand touch (built 2026-12-09, branch `phase-f4-brand`)

**Built** (no new dependencies, no behaviour change): family resemblance with Daniel's portfolio, not a restyle. `styles.css`: `--gold` / `--gold-ring` / `--gold-text` / `--mono` variables; gold bar under the dark header; gold logo square; focus rings gold (dark gold on light areas, bright gold in the header); faint 32 px grid on the page background only (cards stay white); `.eyebrow` monospace section labels. `SearchForm.tsx`, `SearchResults.tsx`, `App.tsx`: `01 · Search`, `02 · Results`, `03 · Alerts` (`aria-hidden`: the h2 already names each section). `docs/DESIGN.md` tokens updated.

**Verified (2026-12-09):** contrast measured (script): gold on header 8.08:1, dark-gold ring 4.73:1 on white / 4.34:1 on the page (needs 3:1), label text 5.91:1 on white (needs 4.5:1); plain gold on white 1.99:1, so it is never used there. `verify.ps1` All checks passed (backend + frontend unit, 18 integration, 4 services). Browser pane: desktop MNL→SIN results with the new look; 12 passengers → 400, gold ring on the invalid Passengers field; 375 px: no sideways scroll (375/375), gold ring on Log out in the header.

**Not checked:** a real screen reader skipping the labels (`aria-hidden`, standard behaviour).

## Previous phase: S1 — Submission-ready (built 2026-12-09, branch `phase-s1-submission`)

**Built** (no new dependencies): `docker-compose.yml` fallbacks `${NAME:-fallback}` so a fresh clone needs no `.env` (`.env.example` now optional); `.github/workflows/ci.yml` (GitHub Actions: clean Ubuntu → `docker compose up -d --build` → wait for health → `pwsh ./scripts/verify.ps1`); `verify.ps1` path `backend/package.json` (forward slash, works on Linux too); README rewritten at the top (CI badge, features, screenshot slots, one-command run, key decisions, known limitations); `docs/SUBMISSION.md` (email draft). Decision: no hosted live demo (cookie not `Secure`, no login rate limit, no paid cloud).

**Verified (2026-12-09):** `docker compose config` without a `.env` → fallbacks used (`flights` / `local-practice-only`); with Daniel's `.env` → his values. `verify.ps1` All checks passed (53 + 30 unit, 18 integration, 4 services). **Not yet run:** the CI workflow (runs on first push), a real boot with no `.env` on an empty volume (CI does exactly that). Screenshots: Daniel takes them (browser pane can't save image files).

## Previous phase: F3 — Component structure + design critique (built 2026-12-09, branch `phase-f3-structure`)

**Built** (no new dependencies, no API/DB changes):
- Split `App.tsx` (254 → 101 lines) into `AppHeader.tsx`, `SearchForm.tsx`, `SearchResults.tsx`; `Alerts.tsx` (222 → 136) into `AlertForm.tsx`, `AlertList.tsx`. Rule: `App` and `Alerts` own state, requests and focus; the rest only draw props and report through callbacks. `ref` passed as a prop (React 19) so owners can still focus fields inside children.
- `Field.tsx`: `RouteFields` (From + To with the no-dead-end rule, was written twice) and `CabinSelect` (was written twice). `searchApi.ts`: `pageCount` (was `Math.ceil` ×3).
- F2 gaps fixed: delete question on one line ("Delete?"; the group's aria-label keeps the route), focus ring on the results heading / success banner for keyboard users only.
- Critique fixes: page no longer scrolls sideways at 1024 px (overflow kept in the card, cell padding 0.9 → 0.75rem, no breaking inside route/date/headers); pager hidden when there is 1 page; search button fills the empty 8th grid cell (desktop/tablet); `key`s on the two row-button groups stop "Edit" flashing red.
- `docs/DESIGN.md`: handoff page (tokens, layout, component states, a11y rules, critique fixed / not fixed).

**Verified (2026-12-09):** `pageCount` test failed first (export missing), then 11/11 in `searchApi.test.ts`. `verify.ps1` All checks passed twice; final run after all changes: 53 backend + 30 frontend unit, 18 integration, 4 services. Browser pane (logged in as `f1-screens@example.test`): From DXB clears To and offers only MNL; SIN→LHR keyboard Next → focus on "6 flights found" with a ring, mouse Previous → focus there with no ring; 12 passengers → 400, focus on Passengers with its error linked; MNL→SIN (5 results) → no pager; alert CEB→SIN created → edited (Edit by keyboard → focus on From; passengers 2 saved) → deleted by keyboard (Delete → Cancel focused, Shift+Tab → Yes, delete → success message focused); account back to its 2 alerts; Escape on the question → focus back on Delete. Widths measured: 1024 px table fits (917/917), page 1009 < 1024; 768 px button beside Sort by (same bottom); 375 px no sideways scroll, button full width, delete question fits in the card.

**Not checked:** real screen reader; login form after the split (unchanged file, typecheck only).

**Gaps:** see `docs/DESIGN.md` "Known, not fixed" (phone To dropdown cuts long names, tall phone result cards, the results "fix fields" banner stays until the next search).

## Previous phase: F2 — Accessibility + form/state UX (built 2026-12-09, merged)

**Built** (no new dependencies):
- **No dead-end routes:** `GET /api/airports` (`server.ts`) now gives each airport `destinations` (codes it has flights to, `ARRAY(SELECT DISTINCT …)` over `flights`). `airportsApi.ts`: `destinationsFor` (To list for a From) + `keepDestination` (clear To if the new From doesn't fly there). Used in both the search and alert forms.
- `Field.tsx`: real `<label htmlFor>` + `useId`; errors linked with `aria-invalid` + `aria-describedby` (via `cloneElement`); the error text is no longer inside the label (it was becoming part of the field's name).
- `App.tsx`: after Previous/Next/Last/Try again, focus goes to the results heading (`h2`, `tabIndex={-1}`); after a 400, to the first invalid field. One short hidden `aria-live` sentence ("6 flights found, page 2 of 2.") instead of the whole results card being live. "Skip to results" link; brand is the page's `h1`.
- `Alerts.tsx`: inline "Delete this alert? Yes, delete / Cancel" replaces `window.confirm` (focus on Cancel, Escape cancels, focus returns to Delete). Green success message (`role="status"`) after create/save/pause/resume/delete; focus moves to it when the focused button disappeared (deleted row). Edit moves focus to the form. Row buttons have full names ("Edit MNL → SIN").
- `styles.css`: skip link, success banner, solid red "Yes, delete", focus ring now 3:1+ (primary blue; light blue on the dark header), success green darkened, paused row greyed by colour instead of opacity (opacity text measured 2.7:1 and 1.9:1, below 4.5:1).

**Verified (2026-12-09):** tests first: 1 integration test (failed: no `destinations`), 3 frontend unit tests (failed: exports missing), then 18/18 and 29/29. `verify.ps1` All checks passed (53 backend + 29 frontend unit, 18 integration, 4 services). Real request: CEB → [SIN] only; SIN has no HKG. Browser pane, desktop: To for MNL = its 7 destinations; From CEB kept To SIN; From DXB cleared To and offered only MNL; empty To → 400, focus on To with its error linked; SIN→LHR Next (keyboard) → focus on "6 flights found", next Tab = Previous; skip link visible on first Tab and focuses results; alert created → message; Delete → Cancel focused, Escape → back to Delete; Yes, delete → message focused (test alert 122 created and deleted again; account `f1-screens@example.test` back to its 2 alerts); Edit → focus on From. Mobile 375 px: 400 on 12 passengers, inputs in each row at the same height (measured), alert cards, paused card, delete question in a card. Contrast: every text pair ≥ 4.5:1 after the fixes (script, not a browser tool). Found and fixed during checks: React `autoFocus` did not move focus when the question opened while another field had focus; replaced by an explicit focus `useEffect`.

**Not checked:** a real screen reader (NVDA/Narrator) was not run; the login form's new label links were checked by typecheck + shared `Field` only, not by logging out (no password at hand for the test account).

**Gaps:** "Yes, delete / Cancel" wraps to two lines in the narrow desktop actions column; focus on the results heading shows no ring (screen readers announce it, sighted keyboard users see the page scroll).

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
| F1 Polished UI | 2026-12-09 | `styles.css` (one plain CSS file: variables, cards, form grid, tables → cards on phones, skeleton/error/empty states), `Field.tsx`, header with Log out, From/To dropdowns from new `GET /api/airports`, greyed paused rows. `verify.ps1` passed; desktop + 375 px screenshots. |
| F2 Accessibility + UX | 2026-12-09 | See "F2" above. |
| F3 Structure + critique | 2026-12-09 | See "F3" above. |
| S1 Submission-ready | 2026-12-09 | See "S1" above. |
| F4 Brand touch | 2026-12-09 | See "F4" above. |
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
