# FlightRewards Lab — Cheat Sheet

Only things we've actually built or used. Grows as the project grows.
Last updated: 2026-12-08 (Phase 8: login).

---

## 0. Interview quick index (start here)

**How to read this sheet:** §1–8 = Docker and tools · §9–10 = React and database basics · §12–17 = one section per feature, in build order. In every section: **bold word** = a definition, **Trace** = which file a request passes through, in order, **Try it** = a command you can paste. Every section title has an "↑ index" link back here.

**Jump to:** [1 Big picture](#1-the-big-picture) · [2 Words](#2-words) · [3 Addresses](#3-addresses-who-can-reach-what) · [4 Commands](#4-commands) · [5 Files](#5-files) · [6 Problems](#6-when-something-goes-wrong) · [7 Safety](#7-safety-rules) · [8 Names](#8-name-meanings) · [9 React](#9-the-frontend-react--vite) · [10 Database](#10-the-database-phase-2) · [11 Workflow](#11-workflow-how-we-work-with-claude) · [12 Search API](#12-flight-search-api-phase-3) · [13 Search screen](#13-search-screen-phase-4) · [14 Pagination](#14-pagination-and-reliability-phase-5) · [15 Alerts](#15-flight-alerts-phase-6) · [16 Tests](#16-tests-and-fresh-clone-check-phase-7) · [17 Login](#17-login-and-ownership-phase-8) · [18 Partner API](#18-partner-airline-api-phase-10)

**"Where would I look if they ask…"**

| They ask about… | Go to | One-line answer to start with |
|---|---|---|
| How the app fits together | [§1](#1-the-big-picture) | Browser → React → `/api/...` → Express → SQL → Postgres, and back as JSON. |
| Docker, containers, volumes | [§1](#1-the-big-picture), [§3](#3-addresses-who-can-reach-what), [§4](#4-commands) | Four services in `docker-compose.yml`; data lives on the `pgdata` volume. |
| Something is broken | [§6](#6-when-something-goes-wrong) | `docker compose ps`, then `docker compose logs api`. |
| Tables, keys, constraints | [§10](#10-the-database-phase-2) | Migrations in `backend/migrations/`, applied once each, in order. |
| Search, validation, SQL injection | [§12](#12-flight-search-api-phase-3) | Validate → 400; values go in as `$1, $2…`, never pasted into SQL. |
| React state, loading/error states | [§13](#13-search-screen-phase-4), [§14](#14-pagination-and-reliability-phase-5) | One `status` state decides what's drawn. |
| Create/edit/delete, PATCH flow | [§15](#15-flight-alerts-phase-6) | Route → `parseAlertInput` → SQL `WHERE id AND user_id` → 0 rows = 404. |
| Tests | [§16](#16-tests-and-fresh-clone-check-phase-7) | Unit = one function, no database; integration = real requests. |
| Login, passwords, who owns what | [§17](#17-login-and-ownership-phase-8) | scrypt hash; session cookie; `requireUser`; `user_id = $n` in every alert query. |
| Calling an outside API, timeouts, retries | [§18](#18-partner-airline-api-phase-10) | Never wait forever (2 s), retry only what a retry can fix, check every field they send. |

**Status codes in this app** (asked a lot):

| Code | Means | Where it comes from |
|---|---|---|
| 200 / 201 / 204 | OK / created / done, nothing to send | the route |
| 400 | your input is wrong (body shape, field value) | `parse…` functions, or a database constraint turned into a field error |
| 401 | I don't know who you are (no or expired login) | `requireUser`, wrong password at login |
| 404 | not found, **or not yours** (`… AND user_id = $n` matched 0 rows) | the route, after the SQL |
| 409 | conflicts with what exists (email already registered) | register |
| 500 | our bug or the database is down; details only in `docker compose logs api` | the error-handling middleware |
| 502 | the partner airline failed or sent nonsense (we're fine, the service behind us isn't) | partner route |
| 504 | the partner airline didn't answer within 2 s | partner route |

---

## 1. The big picture

**The app:** a website for searching fictional reward flights and saving alerts. It is three programs that talk to each other, plus a fake partner airline (Phase 10) the api calls.

| Service | Tech | Job | Game analogy | Status |
|---|---|---|---|---|
| `web` | React (Vite) | The screen the user sees and clicks | Game client | ✅ |
| `api` | Node + Express | Receives requests, applies rules, talks to the DB | Game server | ✅ |
| `db` | PostgreSQL | Stores data permanently | Save file | ✅ |
| `partner` | Node + Express | FAKE partner airline; can be told to be slow or broken | Another studio's online service your game calls | ✅ |

**One click, end to end:**

```
browser → web (React) → GET /api/... → api (Express) → SQL query → db (Postgres)
browser ← web draws it ← JSON        ← api            ← rows      ←
```

**Docker** runs each program in its own box (container), so it works the same on any PC. **Compose** (`docker-compose.yml`) starts all the boxes with one command and lets them talk to each other.

---

## 2. Words

| Word | Meaning |
|---|---|
| image | The packaged program (like a built game). Doesn't run by itself. |
| container | A running copy of an image (like a running game). Many containers can come from one image. |
| volume | Storage outside the container; survives container deletion. Our DB data lives in volume `pgdata`. |
| service | One program listed in `docker-compose.yml` (`db`, `api`). Its name is also its network address. |
| port | A numbered door on a machine. `3000:3000` = your PC's port 3000 leads to the container's port 3000. |
| healthcheck | A command Docker repeats to ask "is it actually ready?" (we use `pg_isready`). |
| Up vs healthy | Up = the process started. Healthy = the healthcheck passed, so it's ready for work. |
| request / response | What the browser asks for / what it gets back. |
| route | "When this URL is requested, run this function": `app.get('/api/health', ...)`. |
| JSON | The text format answers come back in: `{"status":"ok"}`. |
| SQL query | A question you ask the database: `SELECT now()`. |
| connection pool | A few DB connections kept open and reused, instead of reconnecting for every request. |
| bind mount | The container sees a live folder from your PC (`./backend/src`), so edits only need a restart. |
| 503 | HTTP status "service unavailable". Our API returns it when the DB can't be reached. |
| query string | The part of a URL after `?`: `?origin=MNL&date=2027-01-05`. Express hands it over as `req.query`, always text. |
| 400 vs 500 | 400 = "your request is wrong" (caller's fault, tell them which field). 500 = "we broke" (our fault, say little, log details). |
| placeholder | `$1`, `$2` in SQL. The values are sent separately, so user text can never become SQL code. |
| allow-list | A fixed list of accepted choices (our sort options). Anything not on it is rejected. |
| test | Code that runs our code with known input and checks the output. `npm test` runs them all. |
| HTTP method | The verb of a request. GET = read, POST = create, PATCH = change part of, DELETE = remove. Same URL, different verb, different route. |
| 201 / 204 / 404 | 201 Created (+ the new thing). 204 No Content (worked, nothing to send back). 404 Not Found (no such thing, or not yours). |
| request body | Data sent *with* a POST/PATCH (JSON text), unlike the query string which is in the URL. Express gives it as `req.body`. |
| middleware | A function every request passes through before (or after) the routes. `express.json()` reads the body; the error handler (4 parameters) turns errors into safe answers. |
| route parameter | `:id` in `/api/alerts/:id`: that part of the URL arrives as `req.params.id` (text). |

---

## 3. Addresses: who can reach what

| From | To | Address |
|---|---|---|
| Your browser | api | `http://localhost:3000` |
| api container | db container | `db:5432` (the service name) |
| api container | partner container | `partner:4000` (not reachable from your PC: no `ports:`) |
| Inside any container | itself | `localhost` (NOT your PC, NOT other containers) |
| Your browser | db | not possible: no `ports:` on db, on purpose |

---

## 4. Commands

Run in a **NORMAL** PowerShell, from the project folder:

```
cd C:\Users\User\source\flightrewards-lab
```

| Command | What it does |
|---|---|
| `docker compose up -d` | Start all services in the background (`-d` = detached; you get your prompt back). |
| `docker compose up -d --build` | Same, but rebuild images first. Needed after changing `package.json` or a `Dockerfile`. |
| `docker compose ps` | List running services and whether they're healthy. |
| `docker compose logs api` | Show what the api printed. Add `-f` to keep following new lines (Ctrl+C to stop following). |
| `docker compose restart api` | Restart one service. Enough after editing files in `backend/src`. |
| `docker compose exec db psql -U flights -d flights` | Open a SQL chat inside the running db container. `exec` = run a command inside an already-running container; `db` = which service; `psql` = Postgres's text client; `-U` = user; `-d` = database. Type `\q` to leave. |
| `docker compose down` | Stop and remove the containers. **Data is kept** (volume survives). |
| `docker compose down -v` | ⚠️ Also deletes volumes = **deletes all database data.** Never without a deliberate decision. |
| `docker compose config` | Print the final Compose file with `.env` values filled in. Good for checking typos. |

**Normal vs Admin PowerShell:** Normal for everyday work (`git`, `npm`, `docker`). Admin only for changing Windows itself (e.g. `wsl --install`). `npm install` is Normal: it only writes into the project's `node_modules` folder.

---

## 5. Files

| File | Purpose |
|---|---|
| `docker-compose.yml` | Lists the services, their settings, ports, volumes, and start order. |
| `.env` | Real secrets (DB password). **Gitignored: never committed.** |
| `.env.example` | Committed template showing which settings exist, with fake values. |
| `backend/Dockerfile` | Recipe for building the api image (Node 26, `npm ci`, copy code, run). |
| `backend/package.json` | The api's dependencies (express, pg) and scripts. |
| `backend/src/server.ts` | The Express app and its routes. Entry point. |
| `backend/src/db/pool.ts` | Creates the shared Postgres connection pool. |
| `backend/src/db/migrate.ts`, `seed.ts` | Apply new migrations; fill the flight tables with fixed fictional data. |
| `backend/src/flights/search.ts` | Flight search: checks the query string, builds the SQL (section 12). |
| `backend/src/flights/search.test.ts` | Tests for `search.ts`. |
| `frontend/src/App.tsx` | The page: search state + requests; puts `AppHeader`, `SearchForm`, `SearchResults` and the alerts card together (sections 13, 20). |
| `frontend/src/searchApi.ts` | Calls `/api/flights` and sorts the answer into ok / invalid / failed. Tests in `searchApi.test.ts`. |
| `backend/migrations/002_create_users_and_alerts.sql` | `users`, the demo user, `flight_alerts` (section 15). |
| `backend/src/alerts/alerts.ts` | Alerts: checks the JSON body, builds INSERT/UPDATE SQL, maps DB refusals to 400. Tests in `alerts.test.ts`. |
| `frontend/src/Alerts.tsx` | Alert state + requests; draws `AlertForm.tsx` and `AlertList.tsx`. |
| `frontend/src/alertsApi.ts` | Calls `/api/alerts` (GET/POST/PATCH/DELETE). Tests in `alertsApi.test.ts`. |
| `scripts/verify.ps1` | One command that checks everything (see section 11). |

---

## 6. When something goes wrong

| Symptom | Likely cause → fix |
|---|---|
| `docker` is not recognized | Docker Desktop isn't running, or the terminal was opened before install → start Docker Desktop, open a new terminal. |
| api logs "connection refused" / can't find host | Wrong host name in `DATABASE_URL` (must match the service name, `db`), or db not healthy yet → check `docker compose ps`. |
| Code edit doesn't show up | Didn't restart → `docker compose restart api`. |
| New npm package "not found" in the container | Image not rebuilt → `docker compose up -d --build`. |
| `/api/health` returns 503 | api is running but can't reach the DB → `docker compose logs api` for the real error. |
| "failed to connect to the docker API ... dockerDesktopLinuxEngine" | Docker Desktop isn't running → start it from the Start menu, wait for "Engine running". |

---

## 7. Safety rules

- Never run `down -v` without deciding to throw away the database.
- Never commit `.env`. Only `.env.example`.
- Before pasting a command, say what each part does and what you expect to see.

---

## 8. Name meanings

| Name | Stands for |
|---|---|
| SQL | Structured Query Language |
| PostgreSQL | "Post-Ingres" + SQL. Successor to Berkeley's Ingres database. Say "POST-gress". |
| YAML (`.yml` / `.yaml`) | "YAML Ain't Markup Language" (originally "Yet Another Markup Language") |
| JSON | JavaScript Object Notation |
| API | Application Programming Interface |
| HTTP | HyperText Transfer Protocol |
| WSL | Windows Subsystem for Linux |
| npm | Node Package Manager (officially "not an acronym", but everyone reads it that way) |
| psql | PostgreSQL's command-line client |

---

## 9. The frontend (React + Vite)

- Open the app at `http://localhost:5173` (the web service). The api alone is still at `http://localhost:3000/api/health`.
- The trip: browser asks web for `/api/...` → Vite's **proxy** forwards it to `api:3000` → api asks db → JSON comes back → React draws it.
- **proxy:** Vite forwards `/api/...` requests to the api. Needed because the browser can't resolve the Docker name `api`, but Vite runs inside Docker and can.
- **component:** a function that returns what to draw. Ours is `App` in `frontend/src/App.tsx` (like a MonoBehaviour that draws UI).
- **state** (`useState`): data that makes React redraw the component when it changes.
- **`useEffect(fn, [])`:** run `fn` once after the component first appears, like Unity's `Start()`.
- Frontend edits show up by themselves (Vite reloads the page). Backend edits need `docker compose restart api`.
- `docker compose stop db` / `docker compose start db`: pause and resume one service without removing it. Data is kept.
- api crashes when the db goes down, log says "Unhandled 'error' event" → the pg pool needs `pool.on('error', ...)` (done in `backend/src/db/pool.ts`).
- Files: `frontend/src/App.tsx` (the UI), `frontend/src/main.tsx` (entry point), `frontend/vite.config.ts` (dev server + proxy), `frontend/index.html` (the one HTML page).

---

## 10. The database (Phase 2)

- Tables: `airports`, `airlines`, `flights` (the schedule), `flight_availability` (reward seats and points per flight per cabin). Users and alerts come in Phase 6.
- Why flights and availability are separate: one flight has several cabins, and seats/points change often while the schedule doesn't.
- **primary key:** the column that uniquely identifies a row (`id`). **foreign key:** a column that must point at an existing row in another table (`flights.airline_id` → `airlines.id`).
- **constraints:** rules the database enforces itself: `NOT NULL`, `UNIQUE`, `CHECK` (e.g. seats >= 0). Bad data is rejected even if the API has a bug.
- **index:** a sorted lookup so the search doesn't read every row. Check with `EXPLAIN <query>`: "Index Scan" = used.
- **migration:** a numbered SQL file in `backend/migrations/` that changes the schema once. Recorded in `schema_migrations`. Never edit one that already ran; add a new file.
- **transaction:** `BEGIN` ... `COMMIT`: all of it happens or none of it (`ROLLBACK` on error).
- **seed:** fills the tables with fictional data. **Deterministic** (fixed random seed and dates), so every run and every PC gets the same flights.
- On every api start: migrate → seed only if empty → start the API (`start:docker` in `backend/package.json`).
- `docker compose exec api npm run seed`: wipe and refill the flight tables (same data again).
- `docker compose exec db psql -U flights -d flights -c "SELECT count(*) FROM flights;"`: run one SQL query without opening the chat.
- Useful in psql: `\dt` lists tables, `\d flights` shows a table's columns and constraints, `\q` quits.

---

## 11. Workflow (how we work with Claude)

- **Check everything:** `.\scripts\verify.ps1` (project root, NORMAL PowerShell). Must end with "All checks passed." before anything counts as done. If Windows blocks the script: `powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1`.
- **One phase = one session.** Start a new Claude session (folder: `flightrewards-lab`) for each phase and say "next phase" (it runs the `/phase` skill). A long session gets slower, more forgetful and burns usage.
- **Plan first** for big work; small fixes don't need a plan.
- **Tests first:** write the test, see it fail, then write the code. Otherwise the AI writes tests that just agree with its own code.
- `/context`: shows how full the session's memory (context window) is. Check it before a big task.
- `/compact keep: <what matters>`: shrink the conversation yourself, telling it what to keep. If Claude compacts on its own, start a new session instead.
- `/btw <question>`: side question that doesn't interrupt the task. It only uses what's already in the conversation (can't read files). Good for "what does this word mean?"
- `/code-review` (bugs) and `/simplify` (bloat): built-in reviews of the current changes, before committing a big phase.

---

## 12. Flight search API (Phase 3)

`GET /api/flights?origin=MNL&destination=SIN&date=2027-01-05` plus optional `passengers` (1–9, default 1), `cabin`, `maxPoints`, `sort` (`departs_asc` default, `arrives_asc`, `points_asc`, `points_desc`), `page` (default 1), `pageSize` (1–50, default 10). Answer: `{ results, page, pageSize, total }`.

**Trace one request yourself (where to look):**
1. `backend/src/server.ts`, the `app.get('/api/flights', ...)` route: the entry point.
2. → `parseSearchQuery` in `backend/src/flights/search.ts`: any problem → **400** `{ errors: { field: "message" } }`.
3. → `buildSearchSql` in the same file: builds `WHERE ... $1 ...` and a `values` array, plus a count query with the same WHERE.
4. → `pool.query(countText, countValues)`, then `pool.query(text, values)`: SQL and values go to Postgres separately.
5. → `res.json({ results, page, pageSize, total })`. If the DB fails → **500** `{ message }`; details only in `docker compose logs api`.

**Try it** (NORMAL PowerShell, anywhere): `Invoke-RestMethod "http://localhost:3000/api/flights?origin=MNL&destination=SIN&date=2027-01-05"`.
Bad input shows the 400 body: `try { Invoke-RestMethod "http://localhost:3000/api/flights" } catch { $_.ErrorDetails.Message }`.

**Run the tests** (NORMAL PowerShell, project root): `npm --prefix backend test`. No database needed, because both functions are pure: input in, output out.

---

## 13. Search screen (Phase 4)

Open `http://localhost:5173`, fill the form, click Search. Data is fictional (seed: 2027-01-01 to 2027-03-01; e.g. MNL→SIN on 2027-01-05).

**Trace one click yourself (where to look):**
1. `frontend/src/SearchForm.tsx`, `submit`: stops the page reload (`e.preventDefault()`), calls `onSubmit` → `onSearch` in `App.tsx` → `runSearch` sets status to `loading`.
2. → `searchFlights(form)` in `frontend/src/searchApi.ts`: `toQueryString` builds the URL, `fetch` sends it.
3. → Vite proxy → api → section 12.
4. → `readSearchResponse(status, body)`: 200 → `ok`, 400 → `invalid` (field errors), anything else → `failed`.
5. → `setStatus(...)` → React redraws; the block for that status shows.

| Status | Screen |
|---|---|
| `idle` | "Choose a route and date" (before the first search) |
| `loading` | "Searching…" |
| `ok`, 0 rows | "No flights match this search." (empty is not an error) |
| `ok`, rows | results table |
| `invalid` | red message next to each bad field (from the API's 400) |
| `failed` | red "Search failed…" (500) or "Could not reach the API." (network) |

- **controlled input:** the input shows a state value, and every keystroke writes it back with `setForm({ ...form, [name]: value })`. State is the one source of truth.
- **`{ ...form, x: 1 }`** (JS "spread"): a copy of `form` with one field changed. React only redraws when it gets a *new* object, so never edit `form` in place.
- **`fetch` doesn't throw on 400/500.** It only throws when no answer arrives at all. Always check the status.
- **`key` in a list:** tells React which row is which between redraws. Must be unique per row.
- **Run the tests** (NORMAL PowerShell, project root): `npm --prefix frontend test`.

---

## 14. Pagination and reliability (Phase 5)

Try it: SIN→LHR on 2027-02-27 → "6 flights found · page 1 of 2" → Next.

- **Pagination** (SQL): `LIMIT 5 OFFSET 10` = "skip 10 rows, give me the next 5". Offset = `(page - 1) × pageSize`. A second query, `SELECT COUNT(*)` with the **same WHERE**, gives the total for "page X of Y". ORDER BY must be fixed and complete (ends in `fa.id`), or rows can jump between pages.
- **Why the database pages, not JS:** the database sends 5 rows, not all of them; it uses the index; memory and network stay small however big the table gets.
- **Double-submit** (React): `disabled={loading}` on the Search button, so you can't send the same search twice.
- **Stale answers** (React + our code): answers can arrive out of order. `runSearch` gives each request a number from `latestRequest` (`useRef`); when an answer arrives, it's drawn only if its number is still the newest.
- **`useRef`** (React): a box that keeps a value between redraws but does **not** cause a redraw when changed. Like a private field on a MonoBehaviour that isn't shown in the Inspector.
- **Pager uses the *submitted* search:** Previous/Next re-run `submitted` (saved when Search was clicked), not the half-edited form.
- **db stopped → error in ~2 s:** `connectionTimeoutMillis: 2000` in `backend/src/db/pool.ts` (default waits forever; the DNS lookup for `db` took ~5 s to fail).
- **Gotcha:** restarting the api while db is stopped → the startup `migrate` fails → api never starts → browser gets 502. Start db first: `docker compose start db` (NORMAL PowerShell, project root).

---

## 15. Flight alerts (Phase 6)

Since Phase 8 these need a login (see §17); without one → 401. (Phase 6 used a demo user instead: that row still exists, without a password.)

| Request | Body | Success | Errors |
|---|---|---|---|
| `GET /api/alerts` | none | 200 `{ alerts: [...] }` | 500 |
| `POST /api/alerts` | `{ origin, destination, departFrom, departTo, passengers?, maxPoints?, cabin? }` | **201** + the new alert | 400 field errors |
| `PATCH /api/alerts/7` | any of those fields, and/or `active` | 200 + the alert now | 400, **404** |
| `DELETE /api/alerts/7` | none | **204** (empty) | 404 |

**Trace a PATCH yourself (where to look):**
1. `frontend/src/AlertList.tsx`: the Pause button → `onToggleActive(a)` → in `Alerts.tsx`: `run(() => setAlertActive(a.id, !a.active), ...)`.
2. → `frontend/src/alertsApi.ts`, `send('PATCH', '/api/alerts/7', { active: false })`: `JSON.stringify` + header `Content-Type: application/json`.
3. → Vite proxy → api: `express.json()` middleware puts `{ active: false }` in `req.body`.
4. → `app.patch('/api/alerts/:id', ...)` in `backend/src/server.ts`: `parseAlertId` (bad → 404), `parseAlertInput(req.body, 'update')` (bad → 400).
5. → `buildAlertUpdate` in `backend/src/alerts/alerts.ts`: `UPDATE flight_alerts SET active = $1, updated_at = now() WHERE id = $2 AND user_id = $3 RETURNING ...`.
6. → 0 rows changed (`result.rowCount === 0`: no row had this id AND this user) → 404; otherwise 200 + the row. DELETE works the same way. A thrown error goes to the **error-handling middleware** at the bottom of `server.ts`.
7. → back in `Alerts.tsx`: `reload()` fetches the list again, so the screen shows the database.

- **The database checks too:** origin/destination are foreign keys to `airports(iata_code)`, so `XYZ` is refused by Postgres (error code `23503`) and the api turns it into 400 "is not a known airport code".
- **`useEffect(() => { ... }, [])`** (React): runs once after the component first appears. That's where the alert list loads.
- **Try it:** needs a login cookie now; see §17 for `-WebSession`.
- **See the table** (psql): `docker compose exec db psql -U flights -d flights -c "SELECT * FROM flight_alerts;"`

## 16. Tests and fresh-clone check (Phase 7)

| Kind | What it checks | Needs Docker running? | Run (NORMAL PowerShell) |
|---|---|---|---|
| **Unit test** (`src/**/*.test.ts`) | one function on its own, e.g. `parseAlertInput` | no | `npm test` in `backend/` or `frontend/` |
| **Integration test** (`backend/integration/*.integration.ts`) | a real HTTP request through Express → SQL → Postgres → JSON | yes | `npm run test:integration` in `backend/` |
| **Everything** | types, both test kinds, containers, health | yes | `.\scripts\verify.ps1` in the project root |

- Unit tests fail → the logic is wrong. Integration tests fail but unit tests pass → look at the wiring: the route, the SQL, the database, or Docker isn't up.
- **Fresh-clone check:** clone the repo into a new folder and follow README.md literally. It proves "works from scratch", not just "works on my machine": it found a seed bug (TRUNCATE refused on a fresh database) that our long-lived database had hidden.
- **TRUNCATE vs DELETE** (Postgres): TRUNCATE empties a whole table at once and is refused if *any* foreign key points at the table. DELETE removes rows one by one and is refused only if a row is actually still referenced.

## 17. Login and ownership (Phase 8)

- **Authentication** = *who* sent this request? (the session cookie). **Authorization** = *what* may they touch? (`AND user_id = $n` in every alert query). 401 = "I don't know who you are"; 404 for someone else's alert = "not yours, so for you it doesn't exist".
- **Password hash** (Node `crypto.scrypt`): a one-way, deliberately slow scramble. We store `scrypt$<salt>$<hash>`, never the password. Login re-hashes the attempt with the same salt and compares. **Salt** = random bytes per user, so equal passwords get different hashes. Unity comparison: like checking a save file's checksum: you can verify it, but you can't rebuild the file from it.
- **Session** = a row in `sessions` ("this token is user 7 until expires_at"). The browser keeps the token in the `sid` cookie and sends it on every request; `requireUser` (middleware in `server.ts`) looks it up. The table stores only the token's SHA-256, so a leaked table can't log anyone in. Logout deletes the row → the cookie is dead even if kept.
- **Cookie flags:** `HttpOnly` = page JavaScript can't read it (`document.cookie` is `""`); `SameSite=Lax` = not sent on POSTs from other sites (CSRF); `Secure` = HTTPS only (off here: dev is http).
- **Same 401 message** for wrong password and unknown email: the login form doesn't reveal who has an account.
- **Middleware as a guard:** `app.use('/api/alerts', requireUser)` = every alert route runs it first. It either calls `next()` (continue) or answers 401 and stops. `res.locals` = data for this request only.

**Try it** (NORMAL PowerShell, anywhere). `-WebSession` keeps cookies between calls, like a browser:
```powershell
$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod http://localhost:3000/api/auth/register -Method Post -ContentType 'application/json' -Body '{"email":"me@example.test","password":"practice-pass"}' -WebSession $s
Invoke-RestMethod http://localhost:3000/api/alerts -WebSession $s
```
(If that email exists already, use `/api/auth/login` with the same body.) Without `-WebSession $s` → 401.

**See it in the database** (psql): `docker compose exec db psql -U flights -d flights -c "SELECT id, email, left(password_hash, 20) FROM users;"`

## 18. Partner airline API (Phase 10)

- **External API** = a service someone else runs, which our api calls over the network. Ours is FAKE (`backend/src/partner/server.ts`, its own container) and can be told to misbehave. Unity comparison: calling another studio's online leaderboard. Your game can't fix their server; it can only decide how long to wait and what to show when it fails.
- **Timeout** = the most time we'll wait for an answer: 2 s, set with `AbortSignal.timeout` (built into Node). Without one, a stuck partner keeps our request (and the user) waiting forever.
- **Retry** only what a second try can fix: 5xx or connection error → wait 200 ms, then 400 ms, try again (2 retries max). Not 4xx (our request is wrong, it will fail the same way), not timeouts (the user already waited 2 s), not broken JSON.
- **Validate at the boundary:** their `{ cabinCode: 'J', seatsLeft: 2, pointsCost: '70000' }` becomes our `{ cabin: 'business', seatsAvailable: 2, pointsRequired: 70000 }`. A fare that doesn't make sense is skipped and counted (`skipped`), and the good ones are kept.
- **502 vs 504:** 502 = the partner answered badly or not at all. 504 = it was too slow. Both get a short, safe message; the reason goes to the api log.

**Trace:** `GET /api/flights/1/partner-availability` → `server.ts` route → SQL: flight number + date → `fetchPartner` (`partner/client.ts`) → `http://partner:4000/availability` → `transformPartnerResponse` → JSON.

**Try it** (NORMAL PowerShell, anywhere). Change `?simulate=` to `bad`, `error` or `slow`:
```powershell
Invoke-RestMethod "http://localhost:3000/api/flights/1/partner-availability?simulate=bad"
```
Then `docker compose logs api --tail 5` (project root) shows why. `docker compose stop partner` → 504 (the lookup of the missing name hangs longer than 2 s), while search and alerts keep working. `docker compose start partner` brings it back.

## 19. Accessibility and form UX (UI phase F2)

- **No dead-end routes:** `GET /api/airports` gives each airport its `destinations` (Postgres `ARRAY(SELECT DISTINCT …)` over the flights table). React shows only those in To (`destinationsFor`) and clears To when From changes and it no longer fits (`keepDestination`). Both helpers are pure and unit-tested in `airportsApi.test.ts`.
- **Label ↔ input ↔ error:** `Field.tsx` gives each input an id (`useId`), the label points at it (`htmlFor`), and an error adds `aria-invalid` + `aria-describedby` (screen reader: "Passengers, invalid entry, Passengers must be…").
- **Focus management** = moving keyboard focus on purpose when the screen redraws, so a keyboard user isn't dropped back at the top. Done in `useEffect` (runs after drawing). Unity comparison: like setting `EventSystem.current.SetSelectedGameObject` after a menu opens, so the gamepad has something selected.
- **Live regions:** `aria-live="polite"` / `role="status"` = "read changes here aloud"; `role="alert"` = read now (errors). Keep them short.
- **Contrast:** WCAG AA = 4.5:1 for normal text, 3:1 for focus rings and big text. Measured with a small script; opacity-faded text failed, so greyed rows use a grey colour instead.

---

## 20. Component structure (UI phase F3)

**Where things live:**
| File | Job |
|---|---|
| `App.tsx` | **Owner:** search form values, results status, login, airports; runs the search; moves focus |
| `AppHeader.tsx` | Skip link, brand, badge, email + Log out |
| `SearchForm.tsx` | Draws the search fields; reports changes / submit |
| `SearchResults.tsx` | Draws whichever state the status says; pager; results table |
| `Alerts.tsx` | **Owner:** alert list, form values, busy, messages, delete question; runs the requests; moves focus |
| `AlertForm.tsx` / `AlertList.tsx` | Draw the alert form / the alerts table; report clicks |
| `Field.tsx` | `Field`, `AirportSelect`, `RouteFields` (From + To rule), `CabinSelect` |

- **Props down, callbacks up** (React): a parent passes data to a child as props (`form={form}`) and a function for the child to call (`onChange={setForm}`). The child never changes the parent's state itself. Unity comparison: like a UI prefab with public fields filled in by its manager plus a `UnityEvent` the manager listens to. Where it breaks: the child has no copy; it redraws from the props every time.
- **`ref` as a prop** (React 19): `<SearchForm ref={formRef} …/>` passes the owner's `useRef` box down, so the owner can still focus a field inside the child.
- **`key` on two branches:** `key="confirm"` / `key="actions"` makes React swap the whole button group instead of reusing "Yes, delete" as "Edit" (which flashed red).
- **Trace a search click now:** `SearchForm` `submit` → `onSubmit` → `App` `onSearch` → `runSearch` → `searchApi.ts` → `setStatus` → `SearchResults` redraws.
