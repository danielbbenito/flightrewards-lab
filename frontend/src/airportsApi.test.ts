// Tests for the pure part of airportsApi.ts. Run from frontend/: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAirports, airportLabel, destinationsFor, keepDestination, type Airport } from './airportsApi.ts';

const AIRPORTS: Airport[] = [
  { code: 'CEB', city: 'Cebu', destinations: ['SIN'] },
  { code: 'MNL', city: 'Manila', destinations: ['HKG', 'SIN'] },
  { code: 'HKG', city: 'Hong Kong', destinations: ['MNL'] },
  { code: 'SIN', city: 'Singapore', destinations: ['CEB', 'MNL'] },
];

test('200 with an airports array -> ok with the list', () => {
  const airports = [{ code: 'MNL', city: 'Manila', destinations: ['SIN'] }];
  assert.deepEqual(readAirports(200, { airports }), { kind: 'ok', airports });
});

test('500, or a body without the list -> failed (the forms fall back to typing the code)', () => {
  assert.equal(readAirports(500, { message: 'Could not load airports' }).kind, 'failed');
  assert.equal(readAirports(200, null).kind, 'failed');
});

test('label starts with the city, so typing its first letter in the dropdown jumps to it', () => {
  assert.equal(airportLabel({ code: 'MNL', city: 'Manila', destinations: [] }), 'Manila (MNL)');
});

test('destinationsFor: only airports the chosen From flies to, still in city order', () => {
  assert.deepEqual(destinationsFor(AIRPORTS, 'MNL').map((a) => a.code), ['HKG', 'SIN']);
  assert.deepEqual(destinationsFor(AIRPORTS, 'CEB').map((a) => a.code), ['SIN']);
});

test('destinationsFor: no From chosen (or unknown code) -> every airport', () => {
  assert.equal(destinationsFor(AIRPORTS, '').length, 4);
  assert.equal(destinationsFor(AIRPORTS, 'XXX').length, 4);
});

test('keepDestination: To stays if the new From flies there, otherwise it is cleared', () => {
  assert.equal(keepDestination(AIRPORTS, 'MNL', 'SIN'), 'SIN');
  assert.equal(keepDestination(AIRPORTS, 'CEB', 'HKG'), '');
  assert.equal(keepDestination(AIRPORTS, '', 'HKG'), 'HKG'); // nothing to check against
});
