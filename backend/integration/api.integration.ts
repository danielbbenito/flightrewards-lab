// Integration tests: real HTTP requests to the RUNNING stack (api + db in Docker).
// Unit tests (src/**/*.test.ts) check one function alone; these check the whole path:
//   fetch -> Express route -> validation -> SQL -> Postgres -> JSON response.
// Needs `docker compose up -d` first. Run from backend/: npm run test:integration
// Every alert a test creates is deleted again at the end, so the demo user's list is left as it was.
import { test, after } from 'node:test';  // Node built-in
import assert from 'node:assert/strict';  // Node built-in

const API = process.env.API_URL ?? 'http://localhost:3000';
const created: number[] = []; // ids to clean up

// Small helper: send a request with an optional JSON body, return status + parsed body.
async function call(method: string, path: string, body?: unknown) {
  const res = await fetch(API + path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text(); // 204 has no body at all
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

// A valid alert body; tests copy it and change one thing.
const alert = { origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10' };

after(async () => {
  for (const id of created) await call('DELETE', `/api/alerts/${id}`);
});

// ---------- Search ----------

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

// ---------- Alerts: one alert through its whole life ----------

test('alert lifecycle: POST 201 -> listed -> PATCH 200 -> DELETE 204 -> DELETE again 404', async () => {
  const made = await call('POST', '/api/alerts', alert);
  assert.equal(made.status, 201);
  const id: number = made.body.id;
  created.push(id);
  assert.equal(made.body.active, true); // default filled in by the API

  const list = await call('GET', '/api/alerts');
  assert.ok(list.body.alerts.some((a: { id: number }) => a.id === id), 'new alert is in the list');

  const patched = await call('PATCH', `/api/alerts/${id}`, { active: false, maxPoints: 30000 });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.active, false);
  assert.equal(patched.body.maxPoints, 30000);

  assert.equal((await call('DELETE', `/api/alerts/${id}`)).status, 204);
  assert.equal((await call('DELETE', `/api/alerts/${id}`)).status, 404);
});

test('POST /api/alerts: unknown airport -> 400 from the foreign key, not a 500', async () => {
  const { status, body } = await call('POST', '/api/alerts', { ...alert, origin: 'XYZ' });
  assert.equal(status, 400);
  assert.equal(body.errors.origin, 'is not a known airport code');
});

test('POST /api/alerts: body that is not valid JSON -> 400', async () => {
  const res = await fetch(API + '/api/alerts', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json',
  });
  assert.equal(res.status, 400);
});

test('PATCH /api/alerts/abc -> 404 (not a valid id)', async () => {
  assert.equal((await call('PATCH', '/api/alerts/abc', { active: false })).status, 404);
});

test('GET /api/alerts: a paused alert is listed after an active one', async () => {
  const active = await call('POST', '/api/alerts', alert);
  const paused = await call('POST', '/api/alerts', { ...alert, active: false }); // created second = newer
  created.push(active.body.id, paused.body.id); // cleaned up by after()

  const list = await call('GET', '/api/alerts');
  const ids = list.body.alerts.map((a: { id: number }) => a.id); // e.g. [14, 12, 15, ...]

  // indexOf(x) = the position of x in the array (JS). Smaller position = higher in the list.
  assert.ok(ids.indexOf(active.body.id) < ids.indexOf(paused.body.id), 'active comes before paused');
});
