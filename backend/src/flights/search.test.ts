// Tests for flight search. Written BEFORE search.ts, so we saw them fail first.
// Runner: Node's built-in test runner ("node --test"), no extra library.
// Both functions are pure (input in, output out, no database), so no DB is needed here.
import { test } from 'node:test';          // Node built-in
import assert from 'node:assert/strict';   // Node built-in
import { parseSearchQuery, buildSearchSql } from './search.ts'; // our code

const valid = { origin: 'mnl', destination: 'SIN', date: '2027-01-05' };

// ---------- parseSearchQuery: raw URL values -> clean params, or errors ----------

test('valid minimal query gets defaults and upper-cased codes', () => {
  const r = parseSearchQuery(valid);
  assert.deepEqual(r, {
    ok: true,
    params: {
      origin: 'MNL', destination: 'SIN', date: '2027-01-05',
      passengers: 1, cabin: null, maxPoints: null, sort: 'departs_asc',
      page: 1, pageSize: 10,
    },
  });
});

test('page and pageSize are read as whole numbers', () => {
  const r = parseSearchQuery({ ...valid, page: '3', pageSize: '25' });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.params.page, 3);
  assert.equal(r.params.pageSize, 25);
});

test('bad page / pageSize values are rejected', () => {
  for (const [name, value] of [
    ['page', '0'], ['page', '-1'], ['page', '1.5'], ['page', 'abc'],
    ['pageSize', '0'], ['pageSize', '51'],
  ]) {
    const r = parseSearchQuery({ ...valid, [name]: value });
    assert.equal(r.ok, false, `${name}=${value} should fail`);
    if (r.ok) return;
    assert.ok(r.errors[name], `${name}=${value} should report an error on ${name}`);
  }
});

test('missing required fields -> one error per field', () => {
  const r = parseSearchQuery({});
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.deepEqual(Object.keys(r.errors).sort(), ['date', 'destination', 'origin']);
});

test('bad values are each reported', () => {
  const r = parseSearchQuery({
    origin: 'MANILA', destination: 'S1N', date: '2027-02-30',
    passengers: '0', cabin: 'luxury', maxPoints: '-5', sort: 'price',
  });
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.deepEqual(Object.keys(r.errors).sort(),
    ['cabin', 'date', 'destination', 'maxPoints', 'origin', 'passengers', 'sort']);
});

test('origin and destination must differ', () => {
  const r = parseSearchQuery({ ...valid, destination: 'MNL' });
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.ok(r.errors.destination);
});

test('passengers above 9 and non-integers are rejected', () => {
  for (const passengers of ['10', '1.5', 'two']) {
    const r = parseSearchQuery({ ...valid, passengers });
    assert.equal(r.ok, false, `passengers=${passengers} should fail`);
  }
});

test('a repeated parameter (?origin=A&origin=B arrives as an array) is rejected', () => {
  const r = parseSearchQuery({ ...valid, origin: ['MNL', 'SIN'] });
  assert.equal(r.ok, false);
});

test('SQL text in sort is rejected, not passed through', () => {
  const r = parseSearchQuery({ ...valid, sort: 'departs_at; DROP TABLE flights' });
  assert.equal(r.ok, false);
});

// ---------- buildSearchSql: clean params -> SQL text + values ----------

const base = {
  origin: 'MNL', destination: 'SIN', date: '2027-01-05',
  passengers: 2, cabin: null, maxPoints: null, sort: 'departs_asc',
  page: 1, pageSize: 10,
} as const;

test('required filters use placeholders; values travel separately', () => {
  const { text, values } = buildSearchSql(base);
  assert.deepEqual(values.slice(0, 4), ['MNL', 'SIN', '2027-01-05T00:00:00Z', 2]);
  assert.match(text, /o\.iata_code = \$1/);
  assert.match(text, /d\.iata_code = \$2/);
  assert.match(text, /seats_available >= \$4/);
  assert.ok(!text.includes('MNL'), 'user values must never be pasted into the SQL text');
  assert.doesNotMatch(text, /fa\.cabin =/);
  assert.doesNotMatch(text, /points_required <=/);
});

test('optional filters add the next placeholder numbers', () => {
  const { text, values } = buildSearchSql({ ...base, cabin: 'business', maxPoints: 60000 });
  assert.deepEqual(values.slice(4, 6), ['business', 60000]);
  assert.match(text, /fa\.cabin = \$5/);
  assert.match(text, /fa\.points_required <= \$6/);
});

test('maxPoints alone takes $5 (numbering has no gaps)', () => {
  const { text } = buildSearchSql({ ...base, maxPoints: 60000 });
  assert.match(text, /fa\.points_required <= \$5/);
});

test('sort picks ORDER BY from the allow-list', () => {
  assert.match(buildSearchSql({ ...base, sort: 'points_asc' }).text, /ORDER BY fa\.points_required ASC/);
  assert.match(buildSearchSql({ ...base, sort: 'arrives_asc' }).text, /ORDER BY f\.arrives_at ASC/);
  assert.match(buildSearchSql({ ...base, sort: 'points_desc' }).text, /ORDER BY fa\.points_required DESC/);
  assert.match(buildSearchSql(base).text, /ORDER BY f\.departs_at ASC/);
});

// ---------- pagination ----------

test('page 3 of size 10 skips 20 rows: LIMIT and OFFSET are the last placeholders', () => {
  const { text, values } = buildSearchSql({ ...base, page: 3 });
  assert.deepEqual(values.slice(-2), [10, 20]);
  assert.match(text, /LIMIT \$5 OFFSET \$6/);
});

test('the count query uses the same filters, without sorting or paging', () => {
  const { values, countText, countValues } = buildSearchSql({ ...base, cabin: 'business', page: 2 });
  assert.deepEqual(countValues, values.slice(0, -2)); // same filter values, minus LIMIT/OFFSET
  assert.match(countText, /COUNT\(\*\)/);
  assert.match(countText, /fa\.cabin = \$5/);
  assert.doesNotMatch(countText, /ORDER BY|LIMIT|OFFSET/);
});
