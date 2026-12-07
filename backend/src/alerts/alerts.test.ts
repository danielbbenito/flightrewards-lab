// Tests for alert validation and SQL building. Written BEFORE alerts.ts, so we saw them fail first.
// Same style as flights/search.test.ts: pure functions only, no database needed.
import { test } from 'node:test';          // Node built-in
import assert from 'node:assert/strict';   // Node built-in
import { parseAlertInput, parseAlertId, buildAlertUpdate, dbErrorToFieldErrors } from './alerts.ts'; // our code

const good = { origin: 'mnl', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10' };

// ---------- parseAlertInput, mode 'create' (POST) ----------

test('create: valid body -> uppercased codes and defaults filled in', () => {
  assert.deepEqual(parseAlertInput(good, 'create'), {
    ok: true,
    fields: {
      origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10',
      passengers: 1, maxPoints: null, cabin: null, active: true,
    },
  });
});

test('create: missing required fields -> one error per field', () => {
  const r = parseAlertInput({}, 'create');
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errors).sort(), ['departFrom', 'departTo', 'destination', 'origin']);
});

test('create: body that is not a JSON object -> error on "body"', () => {
  for (const body of [undefined, null, 'text', [1, 2]]) {
    const r = parseAlertInput(body, 'create');
    assert.equal(r.ok, false);
    if (!r.ok) assert.ok(r.errors.body);
  }
});

test('create: bad values -> per-field messages', () => {
  const r = parseAlertInput(
    { ...good, departFrom: '2027-02-30', passengers: 0, maxPoints: 1.5, cabin: 'deluxe' },
    'create',
  );
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errors).sort(), ['cabin', 'departFrom', 'maxPoints', 'passengers']);
});

test('create: numbers sent as strings are rejected (JSON has real numbers)', () => {
  const r = parseAlertInput({ ...good, passengers: '2' }, 'create');
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.passengers);
});

test('create: date range the wrong way round -> error on departTo', () => {
  const r = parseAlertInput({ ...good, departFrom: '2027-01-10', departTo: '2027-01-05' }, 'create');
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.departTo);
});

test('create: same origin and destination -> error on destination', () => {
  const r = parseAlertInput({ ...good, destination: 'MNL' }, 'create');
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.destination);
});

test('unknown field -> error naming it (catches typos like "maxPoint")', () => {
  const r = parseAlertInput({ ...good, maxPoint: 5000 }, 'create');
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.maxPoint);
});

// ---------- parseAlertInput, mode 'update' (PATCH) ----------

test('update: only the fields sent come back (nothing is defaulted)', () => {
  assert.deepEqual(parseAlertInput({ active: false }, 'update'), { ok: true, fields: { active: false } });
});

test('update: maxPoints null is allowed (it removes the limit)', () => {
  assert.deepEqual(parseAlertInput({ maxPoints: null }, 'update'), { ok: true, fields: { maxPoints: null } });
});

test('update: empty body -> error (nothing to change)', () => {
  const r = parseAlertInput({}, 'update');
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.body);
});

test('update: active must be true or false, not "false"', () => {
  const r = parseAlertInput({ active: 'false' }, 'update');
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.active);
});

// ---------- parseAlertId: the :id in /api/alerts/:id ----------

test('parseAlertId: positive whole numbers only', () => {
  assert.equal(parseAlertId('7'), 7);
  for (const bad of ['0', '-1', '1.5', 'abc', '', '99999999999']) assert.equal(parseAlertId(bad), null, bad);
});

// ---------- buildAlertUpdate: only the sent fields go into SET ----------

test('buildAlertUpdate: SET lists the sent columns with placeholders; id and user last', () => {
  const { text, values } = buildAlertUpdate({ active: false, maxPoints: 30000 }, 7, 1);
  assert.match(text, /SET active = \$1, max_points = \$2, updated_at = now\(\)/);
  assert.match(text, /WHERE id = \$3 AND user_id = \$4/);
  assert.deepEqual(values, [false, 30000, 7, 1]);
});

// ---------- dbErrorToFieldErrors: Postgres refusals that are the caller's fault -> 400 ----------

test('unknown airport (foreign key refusal) -> field error', () => {
  assert.deepEqual(
    dbErrorToFieldErrors({ code: '23503', constraint: 'alert_origin_airport' }),
    { origin: 'is not a known airport code' },
  );
});

test('dates out of order caught by the CHECK (PATCH sent only one date) -> field error', () => {
  assert.ok(dbErrorToFieldErrors({ code: '23514', constraint: 'alert_dates_in_order' })?.departTo);
});

test('any other database error -> null (stays a 500)', () => {
  assert.equal(dbErrorToFieldErrors({ code: '08006' }), null);
  assert.equal(dbErrorToFieldErrors(new Error('boom')), null);
});
