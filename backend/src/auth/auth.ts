// Login building blocks for the /api/auth routes and requireUser in server.ts.
// Pure functions (tested in auth.test.ts without a database), all from Node's built-in crypto:
//   parseCredentials: raw JSON body -> clean email + password, or per-field errors (-> 400)
//   hashPassword / verifyPassword: store a one-way scrambled copy of a password, check one later
//   newSessionToken / hashToken: the random "ticket" in the login cookie, and the copy we store
//   readCookie: pull one cookie out of the Cookie request header
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'; // Node built-in
import { promisify } from 'node:util';                                         // Node built-in

export const SESSION_COOKIE = 'sid';
export const SESSION_DAYS = 7;

type CredentialsResult =
  | { ok: true; email: string; password: string }
  | { ok: false; errors: Record<string, string> };

export function parseCredentials(body: unknown): CredentialsResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, errors: { body: 'must be a JSON object' } };
  }
  const { email, password } = body as Record<string, unknown>;
  const errors: Record<string, string> = {};

  // Lowercased so "Ana@x.test" and "ana@x.test" are one account (the UNIQUE column is case-sensitive).
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
    errors.email = 'must be an email address like name@example.test';
  }
  // The password is NOT trimmed: spaces are characters the user chose.
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) {
    errors.password = 'must be 8 to 200 characters';
  }
  if (typeof password === 'string' && password.toLowerCase() === cleanEmail) {
    errors.password = 'must not be the same as your email';
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, email: cleanEmail, password: password as string };
}

// promisify: turns scrypt's "call me back when done" style into one we can `await`.
const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

// scrypt = a hash made deliberately SLOW and memory-hungry, so guessing millions of passwords
// against a stolen database takes years instead of minutes. The salt (random bytes, different
// per user) makes two users with the same password get different hashes.
// Stored as one text value: "scrypt$<salt in hex>$<hash in hex>".
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

// Hash the attempt with the SAME salt and compare. There is no "decrypt": a hash only goes one way.
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length);
  // timingSafeEqual: takes the same time wherever the bytes differ, so response timing leaks nothing.
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// The session token is the browser's proof of login, so it must be unguessable: 32 random bytes.
// The database keeps only its SHA-256 hash: someone who reads the sessions table can't log in with it.
// (A fast hash is fine here, unlike passwords: 32 random bytes can't be guessed anyway.)
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function newSessionToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url'); // base64url: safe to put in a cookie
  return { token, tokenHash: hashToken(token) };
}

// The browser sends every cookie in ONE header: "Cookie: theme=dark; sid=abc123".
export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}
