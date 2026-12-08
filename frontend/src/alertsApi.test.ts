// Tests for the frontend's alert logic. Written BEFORE alertsApi.ts, so we saw them fail first.
import { test } from 'node:test';          // Node built-in
import assert from 'node:assert/strict';   // Node built-in
import { toAlertBody, alertToForm, readAlertResponse, readAlertList, type Alert, type AlertForm } from './alertsApi.ts'; // our code

const form: AlertForm = {
  origin: ' mnl ', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10',
  passengers: '2', maxPoints: '', cabin: '',
};

const alert: Alert = {
  id: 7, origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10',
  passengers: 2, maxPoints: 30000, cabin: 'business', active: true,
  createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z',
};

// ---------- toAlertBody: form strings -> the JSON body the API expects ----------

test('trims text, turns whole-number text into numbers, empty optional fields into null', () => {
  assert.deepEqual(toAlertBody(form), {
    origin: 'mnl', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10',
    passengers: 2, maxPoints: null, cabin: null,
  });
});

test('text that is not a whole number is sent as-is, so the API can reject it with a 400', () => {
  assert.equal(toAlertBody({ ...form, passengers: '1.5' }).passengers, '1.5');
});

test('alertToForm: an alert from the API back into form strings (for Edit)', () => {
  assert.deepEqual(alertToForm(alert), {
    origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-10',
    passengers: '2', maxPoints: '30000', cabin: 'business',
  });
  assert.equal(alertToForm({ ...alert, maxPoints: null, cabin: null }).maxPoints, '');
});

// ---------- readAlertResponse: status + body of POST / PATCH / DELETE -> one outcome ----------

test('201, 200 and 204 -> ok', () => {
  assert.deepEqual(readAlertResponse(201, alert), { kind: 'ok' });
  assert.deepEqual(readAlertResponse(200, alert), { kind: 'ok' });
  assert.deepEqual(readAlertResponse(204, null), { kind: 'ok' });
});

test('400 with field errors -> invalid', () => {
  const errors = { origin: 'is not a known airport code' };
  assert.deepEqual(readAlertResponse(400, { errors }), { kind: 'invalid', errors });
});

test('404 -> failed, saying the alert is gone', () => {
  const r = readAlertResponse(404, { message: 'Alert not found' });
  assert.equal(r.kind, 'failed');
  if (r.kind === 'failed') assert.match(r.message, /no longer exists/);
});

test('500 or a proxy error page -> failed', () => {
  assert.deepEqual(readAlertResponse(500, { message: 'Saving failed' }), { kind: 'failed', message: 'Saving failed' });
  assert.equal(readAlertResponse(502, null).kind, 'failed');
});

test('401 (session expired or logged out elsewhere) -> failed, asking to log in again', () => {
  const r = readAlertResponse(401, { message: 'Please log in' });
  assert.equal(r.kind, 'failed');
  if (r.kind === 'failed') assert.match(r.message, /log in again/);
  const list = readAlertList(401, { message: 'Please log in' });
  if (list.kind === 'failed') assert.match(list.message, /log in again/);
  else assert.fail('401 list should be failed');
});

// ---------- readAlertList: GET /api/alerts ----------

test('200 with an alerts array -> ok with the list; anything else -> failed', () => {
  assert.deepEqual(readAlertList(200, { alerts: [alert] }), { kind: 'ok', alerts: [alert] });
  assert.equal(readAlertList(200, { nope: 1 }).kind, 'failed');
  assert.equal(readAlertList(500, { message: 'x' }).kind, 'failed');
});
