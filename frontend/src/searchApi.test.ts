// Tests for the frontend's search logic. Written BEFORE searchApi.ts, so we saw them fail first.
// Runner: Node's built-in test runner ("node --test"), same as the backend, no extra library.
// Only the two pure functions are tested here; the screen itself is checked in the browser.
import { test } from 'node:test';          // Node built-in
import assert from 'node:assert/strict';   // Node built-in
import { toQueryString, readSearchResponse, type SearchForm } from './searchApi.ts'; // our code

const form: SearchForm = {
  origin: ' mnl ', destination: 'SIN', date: '2027-01-05',
  passengers: '1', cabin: '', maxPoints: '', sort: 'departs_asc',
};

// ---------- toQueryString: form values -> the URL's query string ----------

test('trims values and leaves out empty optional fields', () => {
  assert.equal(
    toQueryString(form),
    'origin=mnl&destination=SIN&date=2027-01-05&passengers=1&sort=departs_asc',
  );
});

test('includes cabin and maxPoints when they are filled in', () => {
  const q = toQueryString({ ...form, cabin: 'business', maxPoints: '50000' });
  assert.match(q, /&cabin=business/);
  assert.match(q, /&maxPoints=50000/);
});

test('encodes characters that would break the URL', () => {
  // "&" inside a value must not start a new field: the API should see one bad origin, not a new field.
  assert.match(toQueryString({ ...form, origin: 'a&b' }), /^origin=a%26b&/);
});

// ---------- readSearchResponse: status + JSON body -> one of three outcomes ----------

const flight = {
  flightNumber: 'FR101', airline: 'Fictional Air', origin: 'MNL', destination: 'SIN',
  departsAt: '2027-01-05T01:00:00.000Z', arrivesAt: '2027-01-05T04:50:00.000Z',
  cabin: 'economy', seatsAvailable: 4, pointsRequired: 12000,
};

test('200 with a results array -> ok', () => {
  assert.deepEqual(readSearchResponse(200, { results: [flight] }), { kind: 'ok', results: [flight] });
});

test('200 with an empty array -> ok with no results (the "empty" state, not an error)', () => {
  assert.deepEqual(readSearchResponse(200, { results: [] }), { kind: 'ok', results: [] });
});

test('400 with field errors -> invalid, keeping the per-field messages', () => {
  const errors = { destination: 'must differ from origin' };
  assert.deepEqual(readSearchResponse(400, { errors }), { kind: 'invalid', errors });
});

test("500 -> failed, showing the API's safe message", () => {
  assert.deepEqual(
    readSearchResponse(500, { message: 'Search failed, please try again' }),
    { kind: 'failed', message: 'Search failed, please try again' },
  );
});

test('unexpected body (e.g. a proxy error page) -> failed with a generic message', () => {
  assert.deepEqual(readSearchResponse(502, null), { kind: 'failed', message: 'Search failed, please try again' });
  assert.deepEqual(readSearchResponse(200, { nope: 1 }), { kind: 'failed', message: 'Search failed, please try again' });
});
