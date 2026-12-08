// Tests for the frontend's login logic. Written BEFORE authApi.ts, so we saw them fail first.
import { test } from 'node:test';          // Node built-in
import assert from 'node:assert/strict';   // Node built-in
import { readAuthResponse, readMe } from './authApi.ts'; // our code

const user = { id: 3, email: 'ana@example.test' };

// ---------- readAuthResponse: status + body of register / login ----------

test('201 (registered) and 200 (logged in) -> ok with the user', () => {
  assert.deepEqual(readAuthResponse(201, user), { kind: 'ok', user });
  assert.deepEqual(readAuthResponse(200, user), { kind: 'ok', user });
});

test('400 field errors and 409 "already registered" -> invalid, shown next to the fields', () => {
  const errors = { email: 'is already registered' };
  assert.deepEqual(readAuthResponse(409, { errors }), { kind: 'invalid', errors });
  assert.deepEqual(readAuthResponse(400, { errors }), { kind: 'invalid', errors });
});

test("401 -> failed with the API's message; anything else -> a generic failure", () => {
  assert.deepEqual(readAuthResponse(401, { message: 'Email or password is incorrect' }),
    { kind: 'failed', message: 'Email or password is incorrect' });
  assert.equal(readAuthResponse(502, null).kind, 'failed');
});

// ---------- readMe: GET /api/auth/me when the page opens ----------

test('200 -> logged in; 401 -> logged out (normal, not an error); other -> failed', () => {
  assert.deepEqual(readMe(200, user), { kind: 'in', user });
  assert.deepEqual(readMe(401, { message: 'Please log in' }), { kind: 'out' });
  assert.equal(readMe(500, null).kind, 'failed');
});
