// Talking to /api/alerts. Same split as searchApi.ts: pure functions (tested) + thin fetch wrappers.
//   toAlertBody:       form strings -> the JSON body POST/PATCH expect
//   alertToForm:       an alert from the API -> form strings (to fill the form for Edit)
//   readAlertResponse: status + body of POST/PATCH/DELETE -> ok | invalid | failed
//   readAlertList:     status + body of GET -> the list, or failed

// Every form field is a string, because that's what an <input> holds.
export type AlertForm = {
  origin: string;
  destination: string;
  departFrom: string; // YYYY-MM-DD
  departTo: string;
  passengers: string;
  maxPoints: string;  // '' = no limit
  cabin: string;      // '' = any cabin
};

// One alert as backend/src/alerts/alerts.ts sends it (ALERT_COLUMNS).
export type Alert = {
  id: number;
  origin: string;
  destination: string;
  departFrom: string;
  departTo: string;
  passengers: number;
  maxPoints: number | null;
  cabin: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AlertOutcome =
  | { kind: 'ok' }                                       // 200, 201 or 204
  | { kind: 'invalid'; errors: Record<string, string> }  // 400: messages per field
  | { kind: 'failed'; message: string };                 // 404, 500, network down...

export type AlertListOutcome = { kind: 'ok'; alerts: Alert[] } | { kind: 'failed'; message: string };

const GENERIC_FAILURE = 'Saving failed, please try again';
const LOGGED_OUT = 'You are logged out. Please log in again (reload the page).';

// "2" -> 2. Anything else is sent unchanged, so the API's validation answers it with a 400.
const num = (s: string): number | string => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : s.trim());

export function toAlertBody(form: AlertForm): Record<string, unknown> {
  return {
    origin: form.origin.trim(),
    destination: form.destination.trim(),
    departFrom: form.departFrom,
    departTo: form.departTo,
    passengers: num(form.passengers),
    maxPoints: form.maxPoints.trim() === '' ? null : num(form.maxPoints), // null = remove the limit
    cabin: form.cabin === '' ? null : form.cabin,
  };
}

export function alertToForm(a: Alert): AlertForm {
  return {
    origin: a.origin, destination: a.destination, departFrom: a.departFrom, departTo: a.departTo,
    passengers: String(a.passengers),
    maxPoints: a.maxPoints === null ? '' : String(a.maxPoints),
    cabin: a.cabin ?? '', // ?? = "if null or undefined, use this instead"
  };
}

export function readAlertResponse(status: number, body: unknown): AlertOutcome {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  if (status === 200 || status === 201 || status === 204) return { kind: 'ok' };
  if (status === 400 && typeof b.errors === 'object' && b.errors !== null) {
    return { kind: 'invalid', errors: b.errors as Record<string, string> };
  }
  if (status === 401) return { kind: 'failed', message: LOGGED_OUT }; // session expired / logged out in another tab
  if (status === 404) return { kind: 'failed', message: 'This alert no longer exists. The list has been refreshed.' };
  return { kind: 'failed', message: typeof b.message === 'string' ? b.message : GENERIC_FAILURE };
}

export function readAlertList(status: number, body: unknown): AlertListOutcome {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  if (status === 200 && Array.isArray(b.alerts)) return { kind: 'ok', alerts: b.alerts as Alert[] };
  if (status === 401) return { kind: 'failed', message: LOGGED_OUT };
  return { kind: 'failed', message: 'Could not load your alerts, please try again' };
}

// ---------- The real requests (checked in the browser, not unit-tested) ----------

export async function listAlerts(): Promise<AlertListOutcome> {
  try {
    const res = await fetch('/api/alerts');
    return readAlertList(res.status, await res.json().catch(() => null));
  } catch {
    return { kind: 'failed', message: 'Could not reach the API.' };
  }
}

// One helper for POST, PATCH and DELETE: only the method, URL and body differ.
async function send(method: 'POST' | 'PATCH' | 'DELETE', url: string, body?: unknown): Promise<AlertOutcome> {
  try {
    const res = await fetch(url, {
      method,
      // Tell the API the body is JSON, so express.json() reads it into req.body.
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body), // object -> JSON text
    });
    return readAlertResponse(res.status, await res.json().catch(() => null)); // 204 has no body -> null
  } catch {
    return { kind: 'failed', message: 'Could not reach the API.' };
  }
}

export const createAlert = (form: AlertForm) => send('POST', '/api/alerts', toAlertBody(form));
export const updateAlert = (id: number, form: AlertForm) => send('PATCH', `/api/alerts/${id}`, toAlertBody(form));
export const setAlertActive = (id: number, active: boolean) => send('PATCH', `/api/alerts/${id}`, { active });
export const deleteAlert = (id: number) => send('DELETE', `/api/alerts/${id}`);
