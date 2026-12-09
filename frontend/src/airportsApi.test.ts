// Tests for the pure part of airportsApi.ts. Run from frontend/: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAirports, airportLabel } from './airportsApi.ts';

test('200 with an airports array -> ok with the list', () => {
  const airports = [{ code: 'MNL', city: 'Manila' }];
  assert.deepEqual(readAirports(200, { airports }), { kind: 'ok', airports });
});

test('500, or a body without the list -> failed (the forms fall back to typing the code)', () => {
  assert.equal(readAirports(500, { message: 'Could not load airports' }).kind, 'failed');
  assert.equal(readAirports(200, null).kind, 'failed');
});

test('label starts with the city, so typing its first letter in the dropdown jumps to it', () => {
  assert.equal(airportLabel({ code: 'MNL', city: 'Manila' }), 'Manila (MNL)');
});
