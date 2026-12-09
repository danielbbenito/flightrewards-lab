// Tests for the frontend's search logic. Written BEFORE searchApi.ts, so we saw them fail first.
// Runner: Node's built-in test runner ("node --test"), same as the backend, no extra library.
// Only the two pure functions are tested here; the screen itself is checked in the browser.
import { test } from 'node:test';          // Node built-in
import assert from 'node:assert/strict';   // Node built-in
import { toQueryString, readSearchResponse, pageCount, type SearchForm } from './searchApi.ts'; // our code

const form: SearchForm = {
  origin: ' mnl ', destination: 'SIN', date: '2027-01-05',
  passengers: '1', cabin: '', maxPoints: '', sort: 'departs_asc',
};

// ---------- toQueryString: form values -> the URL's query string ----------

test('trims values, leaves out empty optional fields, and asks for a page of 5', () => {
  assert.equal(
    toQueryString(form, 1),
    'origin=mnl&destination=SIN&date=2027-01-05&passengers=1&sort=departs_asc&page=1&pageSize=5',
  );
});

test('sends the requested page number', () => {
  assert.match(toQueryString(form, 3), /&page=3&/);
});

test('includes cabin and maxPoints when they are filled in', () => {
  const q = toQueryString({ ...form, cabin: 'business', maxPoints: '50000' }, 1);
  assert.match(q, /&cabin=business/);
  assert.match(q, /&maxPoints=50000/);
});

test('encodes characters that would break the URL', () => {
  // "&" inside a value must not start a new field: the API should see one bad origin, not a new field.
  assert.match(toQueryString({ ...form, origin: 'a&b' }, 1), /^origin=a%26b&/);
});

// ---------- readSearchResponse: status + JSON body -> one of three outcomes ----------

const flight = {
  flightNumber: 'FR101', airline: 'Fictional Air', origin: 'MNL', destination: 'SIN',
  departsAt: '2027-01-05T01:00:00.000Z', arrivesAt: '2027-01-05T04:50:00.000Z',
  cabin: 'economy', seatsAvailable: 4, pointsRequired: 12000,
};

const paging = { page: 2, pageSize: 5, total: 6 };

test('200 with results and paging numbers -> ok, keeping page/pageSize/total', () => {
  assert.deepEqual(
    readSearchResponse(200, { results: [flight], ...paging }),
    { kind: 'ok', results: [flight], ...paging },
  );
});

test('200 with an empty array -> ok with no results (the "empty" state, not an error)', () => {
  assert.deepEqual(
    readSearchResponse(200, { results: [], page: 1, pageSize: 5, total: 0 }),
    { kind: 'ok', results: [], page: 1, pageSize: 5, total: 0 },
  );
});

test('200 without the paging numbers -> failed (body is not the shape we expect)', () => {
  assert.equal(readSearchResponse(200, { results: [flight] }).kind, 'failed');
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

// ---------- pageCount: how many pages the pager shows ----------

test('pageCount rounds up: a part-full last page is still a page', () => {
  assert.equal(pageCount(6, 5), 2);  // 5 + 1
  assert.equal(pageCount(10, 5), 2); // exactly full, no empty third page
  assert.equal(pageCount(1, 5), 1);
});

test('unexpected body (e.g. a proxy error page) -> failed with a generic message', () => {
  assert.deepEqual(readSearchResponse(502, null), { kind: 'failed', message: 'Search failed, please try again' });
  assert.deepEqual(readSearchResponse(200, { nope: 1 }), { kind: 'failed', message: 'Search failed, please try again' });
});
