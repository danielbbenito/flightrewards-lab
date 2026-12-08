// Tests for talking to the (fictional) partner airline. Written BEFORE client.ts, so we saw them fail first.
// fetchPartner tests start a tiny throwaway HTTP server inside the test, so we control exactly how
// the "partner" misbehaves (slow, crashing, broken JSON) without Docker.
import { test, after } from 'node:test';      // Node built-in
import assert from 'node:assert/strict';      // Node built-in
import http from 'node:http';                 // Node built-in: a bare HTTP server
import { fetchPartner, transformPartnerResponse, PartnerError } from './client.ts'; // our code

// ---------- transformPartnerResponse: their format -> our format ----------

test('good fares are translated into our names and types', () => {
  const raw = { flightNo: 'AU 101', fares: [
    { cabinCode: 'Y', seatsLeft: 4, pointsCost: '25000' },
    { cabinCode: 'J', seatsLeft: 0, pointsCost: '70000' },
  ] };
  assert.deepEqual(transformPartnerResponse(raw), {
    fares: [
      { cabin: 'economy', seatsAvailable: 4, pointsRequired: 25000 },
      { cabin: 'business', seatsAvailable: 0, pointsRequired: 70000 },
    ],
    skipped: 0,
  });
});

test('broken fares are skipped and counted, good ones kept', () => {
  const raw = { fares: [
    { cabinCode: 'X', seatsLeft: 2, pointsCost: '10000' },     // unknown cabin
    { cabinCode: 'Y', seatsLeft: -3, pointsCost: '10000' },    // negative seats
    { cabinCode: 'Y', seatsLeft: 1.5, pointsCost: '10000' },   // half a seat
    { cabinCode: 'W', seatsLeft: 2, pointsCost: 'lots' },      // points not a number
    { cabinCode: 'F', seatsLeft: 2, pointsCost: '0' },         // free isn't a reward price
    null,                                                      // not even an object
    { cabinCode: 'F', seatsLeft: 1, pointsCost: '120000' },    // fine
  ] };
  assert.deepEqual(transformPartnerResponse(raw), {
    fares: [{ cabin: 'first', seatsAvailable: 1, pointsRequired: 120000 }],
    skipped: 6,
  });
});

test('a response without a fares list is unusable -> null', () => {
  assert.equal(transformPartnerResponse(null), null);
  assert.equal(transformPartnerResponse('hello'), null);
  assert.equal(transformPartnerResponse({ fares: 'none' }), null);
});

// ---------- fetchPartner: timeouts and retries ----------

// What the fake partner does on each request; each test sets it. `calls` counts requests received.
let behave: (req: http.IncomingMessage, res: http.ServerResponse) => void = () => {};
let calls = 0;
const server = http.createServer((req, res) => { calls++; behave(req, res); });
await new Promise<void>((resolve) => server.listen(0, resolve)); // port 0 = "any free port"
const url = `http://localhost:${(server.address() as { port: number }).port}/availability`;
after(() => server.close());

const fast = { timeoutMs: 300, retries: 2, retryDelayMs: 0 }; // short times so tests stay quick
const sendJson = (res: http.ServerResponse, status: number, body: string) => {
  res.writeHead(status, { 'Content-Type': 'application/json' }).end(body);
};

test('200 -> returns the parsed JSON after one call', async () => {
  calls = 0;
  behave = (_req, res) => sendJson(res, 200, '{"fares":[]}');
  assert.deepEqual(await fetchPartner(url, fast), { fares: [] });
  assert.equal(calls, 1);
});

test('503 then 200 -> retried, and the second answer is used', async () => {
  calls = 0;
  behave = (_req, res) => (calls === 1 ? sendJson(res, 503, '{}') : sendJson(res, 200, '{"fares":[]}'));
  assert.deepEqual(await fetchPartner(url, fast), { fares: [] });
  assert.equal(calls, 2);
});

test('503 every time -> gives up after 1 try + 2 retries, kind "unavailable"', async () => {
  calls = 0;
  behave = (_req, res) => sendJson(res, 503, '{}');
  await assert.rejects(fetchPartner(url, fast), (err) => err instanceof PartnerError && err.kind === 'unavailable');
  assert.equal(calls, 3);
});

test('400 -> NOT retried (the same request would fail the same way)', async () => {
  calls = 0;
  behave = (_req, res) => sendJson(res, 400, '{}');
  await assert.rejects(fetchPartner(url, fast), (err) => err instanceof PartnerError && err.kind === 'unavailable');
  assert.equal(calls, 1);
});

test('too slow -> kind "timeout", NOT retried (the user has already waited)', async () => {
  calls = 0;
  behave = (_req, res) => { setTimeout(() => sendJson(res, 200, '{"fares":[]}'), 1000); };
  await assert.rejects(fetchPartner(url, fast), (err) => err instanceof PartnerError && err.kind === 'timeout');
  assert.equal(calls, 1);
});

test('200 with broken JSON -> kind "bad_response", NOT retried', async () => {
  calls = 0;
  behave = (_req, res) => sendJson(res, 200, '{"fares": [');
  await assert.rejects(fetchPartner(url, fast), (err) => err instanceof PartnerError && err.kind === 'bad_response');
  assert.equal(calls, 1);
});

test('nobody listening -> kind "unavailable"', async () => {
  // Port 9 on localhost: nothing listens there, so the connection is refused straight away.
  await assert.rejects(fetchPartner('http://localhost:9/availability', fast),
    (err) => err instanceof PartnerError && err.kind === 'unavailable');
});

test('a fare above 1,000,000 points is skipped', () => {
  const raw = { fares: [{ cabinCode: 'Y', seatsLeft: 2, pointsCost: '1000001' }] };
  assert.deepEqual(transformPartnerResponse(raw), { fares: [], skipped: 1 });
});
