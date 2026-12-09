// Entry point of the API: Node runs this file first (see "start" in package.json).
import express from 'express'; // third-party HTTP framework
import { pool } from './db/pool.ts'; // our own code
import { parseSearchQuery, buildSearchSql } from './flights/search.ts'; // our own code
import {
  parseAlertInput, parseAlertId, buildAlertInsert, buildAlertUpdate, dbErrorToFieldErrors,
  ALERT_COLUMNS, type AlertFields,
} from './alerts/alerts.ts'; // our own code
import {
  parseCredentials, hashPassword, verifyPassword, newSessionToken, hashToken, readCookie,
  SESSION_COOKIE, SESSION_DAYS,
} from './auth/auth.ts'; // our own code
import { fetchPartner, transformPartnerResponse, PartnerError } from './partner/client.ts'; // our own code

// Where the (fake) partner airline lives. In Docker: the "partner" service (see docker-compose.yml).
const PARTNER_URL = process.env.PARTNER_URL ?? 'http://localhost:4000';
const PARTNER_FAULTS = ['slow', 'error', 'bad']; // practice-only: ask the partner to misbehave

const app = express();

// Middleware = a function every request passes through BEFORE it reaches a route (in the order
// they are added). express.json(): if the request says "Content-Type: application/json", read the
// body text and put the parsed object in req.body. Without it, req.body is undefined.
app.use(express.json());

// Route: when an HTTP GET request arrives for /api/health, run this function.
// req = the incoming request, res = the response we build and send back.
app.get('/api/health', async (_req, res) => {
  try {
    // Ask Postgres a trivial question to prove the API can reach the database.
    const result = await pool.query('SELECT now() AS db_time');
    res.json({ status: 'ok', dbTime: result.rows[0].db_time });
  } catch (err) {
    // Full error goes to the server log only; the client gets a safe, short message.
    console.error('Health check failed:', err);
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});

// Route: every airport, for the From/To dropdowns. Sorted by city, so typing "M" in a dropdown jumps to Manila.
// Each airport also lists the codes it has flights to, so the To dropdown can hide dead-end routes.
// ARRAY(subquery) (Postgres) = the subquery's rows as one array ('{}' if none); pg turns it into a JS array.
// No input, so nothing to validate; the list is small (10 rows), so no paging.
app.get('/api/airports', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT a.iata_code AS code, a.city,
             ARRAY(SELECT DISTINCT d.iata_code::text
                   FROM flights f JOIN airports d ON d.id = f.destination_airport_id
                   WHERE f.origin_airport_id = a.id
                   ORDER BY 1) AS destinations
      FROM airports a
      ORDER BY a.city`);
    res.json({ airports: result.rows });
  } catch (err) {
    console.error('Airport list failed:', err);
    res.status(500).json({ message: 'Could not load airports' });
  }
});

// Route: flight search, e.g. /api/flights?origin=MNL&destination=SIN&date=2027-01-05
app.get('/api/flights', async (req, res) => {
  // 1. Validate at the boundary. Bad input is the caller's mistake -> 400 with per-field errors.
  const parsed = parseSearchQuery(req.query as Record<string, unknown>);
  if (!parsed.ok) {
    res.status(400).json({ errors: parsed.errors });
    return;
  }
  // 2. Query with placeholders. A failure here is OUR problem -> 500, details only in the log.
  try {
    const { text, values, countText, countValues } = buildSearchSql(parsed.params);
    const count = await pool.query(countText, countValues); // how many match in total
    const page = await pool.query(text, values);            // just this page's rows
    const { page: pageNumber, pageSize } = parsed.params;
    res.json({ results: page.rows, page: pageNumber, pageSize, total: count.rows[0].total });
  } catch (err) {
    console.error('Flight search failed:', err);
    res.status(500).json({ message: 'Search failed, please try again' });
  }
});

// Live seats from the partner airline for ONE of our flights, e.g. /api/flights/42/partner-availability
// Nothing is stored: we ask the partner every time (a "read-through").
//   200 = cleaned fares · 404 = no such flight · 504 = partner too slow · 502 = partner broken or nonsense
// ?simulate=slow|error|bad is a PRACTICE hook passed on to the fake partner. A real api wouldn't have it.
app.get('/api/flights/:id/partner-availability', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) { res.status(404).json({ message: 'Flight not found' }); return; }
  const simulate = req.query.simulate;
  if (simulate !== undefined && !PARTNER_FAULTS.includes(simulate as string)) {
    res.status(400).json({ errors: { simulate: `must be one of: ${PARTNER_FAULTS.join(', ')}` } });
    return;
  }

  // 1. Our own database: which flight is this? (flight number + UTC date are what the partner understands)
  const flight = await pool.query<{ flight_number: string; date: string }>(
    `SELECT flight_number, to_char(departs_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS date FROM flights WHERE id = $1`,
    [id],
  );
  if (!flight.rows[0]) { res.status(404).json({ message: 'Flight not found' }); return; }

  // 2. Ask the partner. URLSearchParams (JS built-in) encodes the space in "AU 101" safely.
  const query = new URLSearchParams({ flight: flight.rows[0].flight_number, date: flight.rows[0].date });
  if (simulate) query.set('fault', simulate as string);
  let raw: unknown;
  try {
    raw = await fetchPartner(`${PARTNER_URL}/availability?${query}`);
  } catch (err) {
    if (!(err instanceof PartnerError)) throw err; // not a partner problem: the error handler below -> 500
    console.error(`Partner call for flight ${id} failed (${err.kind}):`, err.message); // detail in the log only
    if (err.kind === 'timeout') res.status(504).json({ message: 'The partner airline took too long to answer, try again later' });
    else res.status(502).json({ message: 'The partner airline is unavailable, try again later' });
    return;
  }

  // 3. Never trust it: check and translate every fare.
  const result = transformPartnerResponse(raw);
  if (!result) {
    console.error(`Partner sent an unusable response for flight ${id}`);
    res.status(502).json({ message: 'The partner airline is unavailable, try again later' });
    return;
  }
  if (result.skipped > 0) console.warn(`Partner: skipped ${result.skipped} invalid fare(s) for flight ${id}`);
  res.json({ flightId: id, fares: result.fares, skipped: result.skipped });
});

// ---------- Auth: register, log in, log out, who am I ----------
// Authentication = WHO is this request from? (the session cookie answers it)
// Authorization  = WHAT may they touch? (the alert SQL answers it: `AND user_id = <the logged-in id>`)

// Log this user in: a new session row + the cookie that points at it.
async function startSession(res: express.Response, userId: number) {
  const { token, tokenHash } = newSessionToken();
  await pool.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`,
    [tokenHash, userId, SESSION_DAYS],
  );
  // res.cookie (Express) adds a Set-Cookie header; the browser then sends it back on every request.
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,   // page JavaScript can't read it, so injected script can't steal it
    sameSite: 'lax',  // not sent on POSTs from other sites (blocks cross-site request forgery, CSRF)
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000, // milliseconds
    // No `secure: true`: that needs HTTPS, and local development is plain http. Production: add it.
  });
}

// REGISTER: POST /api/auth/register { email, password } -> 201 + logged in.
app.post('/api/auth/register', async (req, res) => {
  const parsed = parseCredentials(req.body);
  if (!parsed.ok) { res.status(400).json({ errors: parsed.errors }); return; }
  // ON CONFLICT DO NOTHING: if the email exists, insert nothing and return no row (-> 409).
  const result = await pool.query<{ id: number; email: string }>(
    `INSERT INTO users (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING RETURNING id, email`,
    [parsed.email, await hashPassword(parsed.password)],
  );
  if (result.rowCount === 0) { res.status(409).json({ errors: { email: 'is already registered' } }); return; }
  await startSession(res, result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

// LOGIN: POST /api/auth/login { email, password } -> 200 + logged in, or 401.
app.post('/api/auth/login', async (req, res) => {
  const parsed = parseCredentials(req.body);
  if (!parsed.ok) { res.status(400).json({ errors: parsed.errors }); return; }
  const result = await pool.query<{ id: number; email: string; password_hash: string | null }>(
    'SELECT id, email, password_hash FROM users WHERE email = $1',
    [parsed.email],
  );
  const user = result.rows[0];
  // ONE message for "no such email", "no password set" (the old demo user) and "wrong password",
  // so a stranger can't use this form to test which emails have accounts.
  if (!user || !user.password_hash || !(await verifyPassword(parsed.password, user.password_hash))) {
    res.status(401).json({ message: 'Email or password is incorrect' });
    return;
  }
  await startSession(res, user.id);
  res.json({ id: user.id, email: user.email });
});

// LOGOUT: POST /api/auth/logout -> 204. Deletes the session row, so the cookie is dead even if kept.
app.post('/api/auth/logout', async (req, res) => {
  const token = readCookie(req.headers.cookie, SESSION_COOKIE);
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  res.clearCookie(SESSION_COOKIE, { path: '/' }); // Express: tell the browser to drop it
  res.status(204).end();
});

// Middleware that guards a route: a valid, unexpired session -> remember the user and continue;
// otherwise stop right here with 401. Like a door trigger in a game: no key, no entry.
// res.locals (Express) = a place to keep data for THIS request only, for the routes after us.
async function requireUser(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = readCookie(req.headers.cookie, SESSION_COOKIE);
  if (token) {
    const result = await pool.query<{ id: number; email: string }>(
      `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [hashToken(token)],
    );
    if (result.rows[0]) {
      res.locals.user = result.rows[0];
      next(); // continue to the route
      return;
    }
  }
  res.status(401).json({ message: 'Please log in' });
}

// WHO AM I: GET /api/auth/me -> 200 { id, email } or 401. The page asks this when it opens.
app.get('/api/auth/me', requireUser, (_req, res) => {
  res.json(res.locals.user);
});

// ---------- Flight alerts: Create, Read, Update, Delete ----------
// These routes have no try/catch: Express 5 passes any error thrown in an async route to the
// error-handling middleware at the bottom of this file, which decides 400 vs 500 in ONE place.

// Every /api/alerts route below runs requireUser first: logged out -> 401 before any alert SQL.
app.use('/api/alerts', requireUser);

// Who is making this request? Set by requireUser. Every alert query is limited to this id,
// so another user's alert is simply not found (404), whatever id is put in the URL.
const currentUserId = (res: express.Response): number => res.locals.user.id;

// READ the list: GET /api/alerts -> 200 { alerts: [...] }, active first, then newest first.
app.get('/api/alerts', async (_req, res) => {
  const result = await pool.query(
    `SELECT ${ALERT_COLUMNS} FROM flight_alerts WHERE user_id = $1 ORDER BY active DESC, created_at DESC, id DESC`,
    [currentUserId(res)],
  );
  res.json({ alerts: result.rows });
});

// CREATE: POST /api/alerts with a JSON body -> 201 Created + the new alert (with its id).
// The owner is the logged-in user, never a user_id from the body (parseAlertInput refuses unknown fields).
app.post('/api/alerts', async (req, res) => {
  const parsed = parseAlertInput(req.body, 'create');
  if (!parsed.ok) { res.status(400).json({ errors: parsed.errors }); return; }
  const { text, values } = buildAlertInsert(parsed.fields as AlertFields, currentUserId(res));
  const result = await pool.query(text, values);
  res.status(201).json(result.rows[0]);
});

// UPDATE part of one alert: PATCH /api/alerts/7 { "active": false } -> 200 + the alert as it is now.
// ":id" is a route parameter: Express puts whatever is in that part of the URL into req.params.id.
app.patch('/api/alerts/:id', async (req, res) => {
  const id = parseAlertId(req.params.id);
  if (id === null) { res.status(404).json({ message: 'Alert not found' }); return; }
  const parsed = parseAlertInput(req.body, 'update');
  if (!parsed.ok) { res.status(400).json({ errors: parsed.errors }); return; }
  const { text, values } = buildAlertUpdate(parsed.fields, id, currentUserId(res));
  const result = await pool.query(text, values);
  // 0 rows changed: no alert with this id FOR THIS USER (someone else's alert counts as not found).
  if (result.rowCount === 0) { res.status(404).json({ message: 'Alert not found' }); return; }
  res.json(result.rows[0]);
});

// DELETE: DELETE /api/alerts/7 -> 204 No Content (success, and nothing to send back).
app.delete('/api/alerts/:id', async (req, res) => {
  const id = parseAlertId(req.params.id);
  if (id === null) { res.status(404).json({ message: 'Alert not found' }); return; }
  const result = await pool.query('DELETE FROM flight_alerts WHERE id = $1 AND user_id = $2', [id, currentUserId(res)]);
  if (result.rowCount === 0) { res.status(404).json({ message: 'Alert not found' }); return; }
  res.status(204).end();
});

// Error-handling middleware: Express knows it by its FOUR parameters (err first). It must come
// after the routes. Without it, Express's default handler answers with an HTML page that can
// include the stack trace: details a client should never see.
app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const fieldErrors = dbErrorToFieldErrors(err); // e.g. unknown airport code: the caller's mistake
  if (fieldErrors) { res.status(400).json({ errors: fieldErrors }); return; }
  const status = (err as { status?: unknown }).status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    // From express.json(): the body wasn't valid JSON (or was too large).
    res.status(status).json({ errors: { body: 'must be valid JSON' } });
    return;
  }
  console.error(`${req.method} ${req.path} failed:`, err); // full detail in the log only
  res.status(500).json({ message: 'Something went wrong, please try again' });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
