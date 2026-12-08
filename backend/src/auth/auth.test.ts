// Tests for the login building blocks. Written BEFORE auth.ts, so we saw them fail first.
// Pure functions only (no database), same style as alerts.test.ts.
import { test } from 'node:test';          // Node built-in
import assert from 'node:assert/strict';   // Node built-in
import { parseCredentials, hashPassword, verifyPassword, newSessionToken, hashToken, readCookie } from './auth.ts'; // our code

// ---------- parseCredentials: the JSON body of register / login ----------

test('valid body -> email trimmed and lowercased, password kept exactly', () => {
  assert.deepEqual(parseCredentials({ email: '  Ana@Example.TEST ', password: ' secret pass ' }), {
    ok: true, email: 'ana@example.test', password: ' secret pass ',
  });
});

test('missing or badly shaped fields -> one error per field', () => {
  const r = parseCredentials({ email: 'not-an-email', password: 'short' });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.ok(r.errors.email);
    assert.ok(r.errors.password, 'fewer than 8 characters');
  }
  const empty = parseCredentials({});
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.deepEqual(Object.keys(empty.errors).sort(), ['email', 'password']);
});

test('a password longer than 200 characters is refused (hashing huge input wastes CPU)', () => {
  assert.equal(parseCredentials({ email: 'a@b.test', password: 'x'.repeat(201) }).ok, false);
});

test('body that is not an object -> error on body', () => {
  assert.deepEqual(parseCredentials(null), { ok: false, errors: { body: 'must be a JSON object' } });
});

// ---------- hashPassword / verifyPassword ----------

test('the right password verifies, a wrong one does not', async () => {
  const stored = await hashPassword('correct horse');
  assert.equal(await verifyPassword('correct horse', stored), true);
  assert.equal(await verifyPassword('wrong horse', stored), false);
});

test('the stored hash never contains the password, and the same password hashes differently twice (salt)', async () => {
  const a = await hashPassword('correct horse');
  const b = await hashPassword('correct horse');
  assert.ok(!a.includes('correct horse'));
  assert.notEqual(a, b);
});

test('a malformed stored value just fails to verify (no crash)', async () => {
  assert.equal(await verifyPassword('anything', 'garbage'), false);
});

// ---------- session tokens ----------

test('newSessionToken: long random token + its hash; two tokens differ', () => {
  const one = newSessionToken();
  const two = newSessionToken();
  assert.ok(one.token.length >= 40);
  assert.equal(one.tokenHash, hashToken(one.token));
  assert.notEqual(one.token, two.token);
  assert.notEqual(one.tokenHash, one.token, 'the database copy is not the token itself');
});

// ---------- readCookie: the Cookie request header ----------

test('readCookie finds one cookie among several, or returns null', () => {
  assert.equal(readCookie('theme=dark; sid=abc123; lang=en', 'sid'), 'abc123');
  assert.equal(readCookie('theme=dark', 'sid'), null);
  assert.equal(readCookie(undefined, 'sid'), null);
  assert.equal(readCookie('xsid=nope', 'sid'), null, 'a cookie whose name only ends in sid is not sid');
});

test('a password equal to the email is refused', () => {
  const r = parseCredentials({ email: 'ana@example.test', password: 'ana@example.test' });
  assert.equal(r.ok, false);
});
