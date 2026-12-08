// Talking to /api/auth. Same split as alertsApi.ts: pure functions (tested) + thin fetch wrappers.
//   readAuthResponse: status + body of register / login -> ok | invalid | failed
//   readMe:           status + body of GET /api/auth/me -> logged in | logged out | failed
// The login itself is an HttpOnly cookie: the BROWSER stores it and sends it with every /api request.
// This code never sees or touches it.

export type User = { id: number; email: string };

export type AuthOutcome =
  | { kind: 'ok'; user: User }
  | { kind: 'invalid'; errors: Record<string, string> } // 400 / 409: messages per field
  | { kind: 'failed'; message: string };                // 401, 500, network down...

export type MeOutcome = { kind: 'in'; user: User } | { kind: 'out' } | { kind: 'failed'; message: string };

const asObject = (body: unknown) =>
  (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;

export function readAuthResponse(status: number, body: unknown): AuthOutcome {
  const b = asObject(body);
  if (status === 200 || status === 201) return { kind: 'ok', user: b as unknown as User };
  if ((status === 400 || status === 409) && typeof b.errors === 'object' && b.errors !== null) {
    return { kind: 'invalid', errors: b.errors as Record<string, string> };
  }
  return { kind: 'failed', message: typeof b.message === 'string' ? b.message : 'Something went wrong, please try again' };
}

export function readMe(status: number, body: unknown): MeOutcome {
  if (status === 200) return { kind: 'in', user: asObject(body) as unknown as User };
  if (status === 401) return { kind: 'out' }; // not logged in: a normal state, not an error
  return { kind: 'failed', message: 'Could not check your login, please reload the page' };
}

// ---------- The real requests (checked in the browser, not unit-tested) ----------

export async function getMe(): Promise<MeOutcome> {
  try {
    const res = await fetch('/api/auth/me');
    return readMe(res.status, await res.json().catch(() => null));
  } catch {
    return { kind: 'failed', message: 'Could not reach the API.' };
  }
}

async function sendCredentials(path: string, email: string, password: string): Promise<AuthOutcome> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return readAuthResponse(res.status, await res.json().catch(() => null));
  } catch {
    return { kind: 'failed', message: 'Could not reach the API.' };
  }
}

export const register = (email: string, password: string) => sendCredentials('/api/auth/register', email, password);
export const login = (email: string, password: string) => sendCredentials('/api/auth/login', email, password);

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
}
