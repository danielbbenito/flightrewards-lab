// Integration tests: real HTTP requests to the RUNNING stack (api + db in Docker).
// Unit tests (src/**/*.test.ts) check one function alone; these check the whole path:
//   fetch -> Express route -> validation -> SQL -> Postgres -> JSON response.
// Needs `docker compose up -d` first. Run from backend/: npm run test:integration
//
// Two fixed TEST users (fictional, only for these tests): registered on the first run, logged in
// on every later run, so the database doesn't fill up with test accounts. Every alert a test
// creates is deleted again at the end.
import { test, before, after } from 'node:test';  // Node built-in
import assert from 'node:assert/strict';          // Node built-in

const API = process.env.API_URL ?? 'http://localhost:3000';
const PASSWORD = 'integration-test-pass';  // test-only password for the two test users below
const USER_A = 'itest-a@example.test';
const USER_B = 'itest-b@example.test';
let cookieA = '';                    // "sid=..." for user A, set in before()
let cookieB = '';
const created: number[] = [];        // user A's alert ids to clean up

// Send a request with an optional JSON body and an optional login cookie.
// Returns status, parsed body, and the "sid=..." part of any Set-Cookie header.
async function call(method: string, path: string, body?: unknown, cookie?: string) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie; // a browser does this by itself; fetch in Node doesn't
  const res = await fetch(API + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text(); // 204 has no body at all
  const setCookie = res.headers.getSetCookie().find((c) => c.startsWith('sid=')) ?? '';
  return { status: res.status, body: text ? JSON.parse(text) : null, cookie: setCookie.split(';')[0] };
}

// Register the test user; if it already exists (409, from an earlier run), log in instead.
async function loginAs(email: string): Promise<string> {
  const reg = await call('POST', '/api/auth/register', { email, password: PASSWORD });
  const res = reg.status === 409 ? await call('POST', '/api/auth/login', { email, password: PASSWORD }) : reg;
  assert.ok(res.status === 200 || res.status === 201, `could not log in as ${email}: ${res.status}`);
  return res.cookie;
}

// A valid alert body; tests copy it and change one thing.
const alert = { origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10' };

before(async () => {
  cookieA = await loginAs(USER_A);
  cookieB = await loginAs(USER_B);
});

after(async () => {
  for (const id of created) await call('DELETE', `/api/alerts/${id}`, undefined, cookieA);
});

// ---------- Search (public: no login needed) ----------

test('GET /api/airports: every seeded airport, sorted by city (for the From/To dropdowns)', async () => {
  const { status, body } = await call('GET', '/api/airports');
  assert.equal(status, 200);
  assert.equal(body.airports.length, 10, 'the seed has 10 airports');
  const mnl = body.airports.find((a: { code: string }) => a.code === 'MNL');
  assert.equal(mnl.city, 'Manila');
  const cities = body.airports.map((a: { city: string }) => a.city);
  assert.deepEqual(cities, [...cities].sort((x: string, y: string) => x.localeCompare(y)));
});

test('GET /api/airports: each airport lists only destinations it has flights to (no dead-end routes)', async () => {
  const { body } = await call('GET', '/api/airports');
  const byCode = new Map(body.airports.map((a: { code: string; destinations: string[] }) => [a.code, a.destinations]));
  assert.deepEqual(byCode.get('CEB'), ['SIN'], 'the seed flies Cebu only to Singapore');
  assert.ok((byCode.get('MNL') as string[]).includes('SIN'));
  assert.ok(!(byCode.get('MNL') as string[]).includes('CEB'), 'no MNL -> CEB flights in the seed');
  assert.ok(!(byCode.get('SIN') as string[]).includes('HKG'), 'SIN -> HKG has no flights');
});

test('GET /api/flights: seeded route -> 200 with results and paging numbers', async () => {
  const { status, body } = await call('GET', '/api/flights?origin=MNL&destination=SIN&date=2027-01-05');
  assert.equal(status, 200);
  assert.ok(body.results.length > 0, 'the seed has flights on this route and day');
  assert.equal(body.page, 1);
  assert.ok(body.total >= body.results.length);
});

test('GET /api/flights: bad input -> 400 with one error per field', async () => {
  const { status, body } = await call('GET', '/api/flights?origin=MNL&destination=MNL&date=2027-02-30');
  assert.equal(status, 400);
  assert.ok(body.errors.destination, 'same origin and destination');
  assert.ok(body.errors.date, 'February 30th does not exist');
});

// ---------- Partner airline (fake, Phase 10): our api calls another service ----------
// Flight 1 always exists: the seed restarts ids at 1. ?simulate= makes the fake partner misbehave.

test('partner: normal -> 200 with fares in OUR format', async () => {
  const { status, body } = await call('GET', '/api/flights/1/partner-availability');
  assert.equal(status, 200);
  assert.equal(body.flightId, 1);
  assert.ok(body.fares.length > 0);
  assert.deepEqual(Object.keys(body.fares[0]).sort(), ['cabin', 'pointsRequired', 'seatsAvailable']);
  assert.equal(body.skipped, 0);
});

test('partner: some nonsense fares -> 200, nonsense skipped and counted', async () => {
  const { status, body } = await call('GET', '/api/flights/1/partner-availability?simulate=bad');
  assert.equal(status, 200);
  assert.equal(body.skipped, 2);
  assert.ok(body.fares.every((f: { cabin: string }) => ['economy', 'business'].includes(f.cabin)));
});

test('partner: down -> 502; too slow -> 504; both with a safe message', async () => {
  const down = await call('GET', '/api/flights/1/partner-availability?simulate=error');
  assert.equal(down.status, 502);
  const slow = await call('GET', '/api/flights/1/partner-availability?simulate=slow');
  assert.equal(slow.status, 504);
  for (const r of [down, slow]) assert.deepEqual(Object.keys(r.body), ['message'], 'no internal detail leaks');
});

test('partner: unknown flight -> 404; unknown simulate value -> 400', async () => {
  assert.equal((await call('GET', '/api/flights/999999/partner-availability')).status, 404);
  assert.equal((await call('GET', '/api/flights/1/partner-availability?simulate=explode')).status, 400);
});

// ---------- Auth ----------

test('alerts without a login cookie -> 401 (every route)', async () => {
  assert.equal((await call('GET', '/api/alerts')).status, 401);
  assert.equal((await call('POST', '/api/alerts', alert)).status, 401);
  assert.equal((await call('PATCH', '/api/alerts/1', { active: false })).status, 401);
  assert.equal((await call('DELETE', '/api/alerts/1')).status, 401);
  assert.equal((await call('GET', '/api/alerts', undefined, 'sid=made-up-token')).status, 401);
});

test('register: bad input -> 400 per field; an email already registered -> 409', async () => {
  const bad = await call('POST', '/api/auth/register', { email: 'nope', password: 'short' });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.errors.email && bad.body.errors.password);

  const again = await call('POST', '/api/auth/register', { email: USER_A.toUpperCase(), password: PASSWORD });
  assert.equal(again.status, 409, 'same email in other letter case is the same account');
  assert.ok(again.body.errors.email);
});

test('login: wrong password and unknown email get the SAME 401 message', async () => {
  const wrong = await call('POST', '/api/auth/login', { email: USER_A, password: 'not-the-password' });
  const unknown = await call('POST', '/api/auth/login', { email: 'nobody@example.test', password: PASSWORD });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.message, unknown.body.message, 'no hint about which emails have accounts');
  assert.equal(wrong.cookie, '', 'no session cookie on failure');
});

test('me -> who is logged in; logout ends THAT session only', async () => {
  const me = await call('GET', '/api/auth/me', undefined, cookieA);
  assert.equal(me.status, 200);
  assert.equal(me.body.email, USER_A);
  assert.equal(me.body.passwordHash, undefined, 'the hash never leaves the server');

  // A second login = a second session (like a second device). Log that one out.
  const second = await call('POST', '/api/auth/login', { email: USER_A, password: PASSWORD });
  assert.equal((await call('GET', '/api/auth/me', undefined, second.cookie)).status, 200);
  assert.equal((await call('POST', '/api/auth/logout', undefined, second.cookie)).status, 204);
  assert.equal((await call('GET', '/api/auth/me', undefined, second.cookie)).status, 401, 'old cookie is dead');
  assert.equal((await call('GET', '/api/auth/me', undefined, cookieA)).status, 200, 'first session still works');
});

// ---------- Ownership: B must never touch A's alerts ----------

test("user B can't see, change or delete user A's alert (404, as if it didn't exist)", async () => {
  const made = await call('POST', '/api/alerts', alert, cookieA);
  assert.equal(made.status, 201);
  const id: number = made.body.id;
  created.push(id);

  const listB = await call('GET', '/api/alerts', undefined, cookieB);
  assert.ok(!listB.body.alerts.some((a: { id: number }) => a.id === id), "not in B's list");
  assert.equal((await call('PATCH', `/api/alerts/${id}`, { active: false }, cookieB)).status, 404);
  assert.equal((await call('DELETE', `/api/alerts/${id}`, undefined, cookieB)).status, 404);

  const listA = await call('GET', '/api/alerts', undefined, cookieA);
  const mine = listA.body.alerts.find((a: { id: number }) => a.id === id);
  assert.equal(mine.active, true, "B's PATCH changed nothing");
});

// ---------- Alerts: one alert through its whole life (as user A) ----------

test('alert lifecycle: POST 201 -> listed -> PATCH 200 -> DELETE 204 -> DELETE again 404', async () => {
  const made = await call('POST', '/api/alerts', alert, cookieA);
  assert.equal(made.status, 201);
  const id: number = made.body.id;
  created.push(id);
  assert.equal(made.body.active, true); // default filled in by the API

  const list = await call('GET', '/api/alerts', undefined, cookieA);
  assert.ok(list.body.alerts.some((a: { id: number }) => a.id === id), 'new alert is in the list');

  const patched = await call('PATCH', `/api/alerts/${id}`, { active: false, maxPoints: 30000 }, cookieA);
  assert.equal(patched.status, 200);
  assert.equal(patched.body.active, false);
  assert.equal(patched.body.maxPoints, 30000);

  assert.equal((await call('DELETE', `/api/alerts/${id}`, undefined, cookieA)).status, 204);
  assert.equal((await call('DELETE', `/api/alerts/${id}`, undefined, cookieA)).status, 404);
});

test('POST /api/alerts: unknown airport -> 400 from the foreign key, not a 500', async () => {
  const { status, body } = await call('POST', '/api/alerts', { ...alert, origin: 'XYZ' }, cookieA);
  assert.equal(status, 400);
  assert.equal(body.errors.origin, 'is not a known airport code');
});

test('POST /api/alerts: body that is not valid JSON -> 400', async () => {
  const res = await fetch(API + '/api/alerts', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookieA }, body: '{not json',
  });
  assert.equal(res.status, 400);
});

test('PATCH /api/alerts/abc -> 404 (not a valid id)', async () => {
  assert.equal((await call('PATCH', '/api/alerts/abc', { active: false }, cookieA)).status, 404);
});

test('GET /api/alerts: a paused alert is listed after an active one', async () => {
  const active = await call('POST', '/api/alerts', alert, cookieA);
  const paused = await call('POST', '/api/alerts', { ...alert, active: false }, cookieA); // created second = newer
  created.push(active.body.id, paused.body.id); // cleaned up by after()

  const list = await call('GET', '/api/alerts', undefined, cookieA);
  const ids = list.body.alerts.map((a: { id: number }) => a.id); // e.g. [14, 12, 15, ...]

  // indexOf(x) = the position of x in the array (JS). Smaller position = higher in the list.
  assert.ok(ids.indexOf(active.body.id) < ids.indexOf(paused.body.id), 'active comes before paused');
});
