// Flight alerts: validation + SQL for the /api/alerts routes in server.ts.
// Same idea as flights/search.ts: pure functions (testable without Postgres) + SQL with $n placeholders.
//   parseAlertInput:      raw JSON body -> clean fields, or per-field errors (-> 400)
//   parseAlertId:         the ":id" from the URL -> a number, or null (-> 404)
//   buildAlertUpdate:     PATCH fields -> "UPDATE ... SET only-these-columns"
//   dbErrorToFieldErrors: a Postgres refusal that is the caller's fault -> field errors (-> 400)
import { CABINS, isRealDate } from '../flights/search.ts'; // our code

// DEMO USER (see migration 002). Every alert query is limited to ONE user's id; until Phase 8
// that id is always the demo user's (server.ts looks it up). Teaching shortcut, not security:
// there is no login at all yet.
export const DEMO_USER_SQL = `SELECT id FROM users WHERE email = 'demo@example.test'`;

// API field name -> database column. Also the allow-list: only these names can reach SQL.
const COLUMNS = {
  origin: 'origin',
  destination: 'destination',
  departFrom: 'depart_from',
  departTo: 'depart_to',
  passengers: 'passengers',
  maxPoints: 'max_points',
  cabin: 'cabin',
  active: 'active',
} as const;
type Field = keyof typeof COLUMNS;

export type AlertFields = {
  origin: string;
  destination: string;
  departFrom: string;      // YYYY-MM-DD
  departTo: string;
  passengers: number;      // 1-9
  maxPoints: number | null; // null = no limit
  cabin: string | null;     // null = any cabin
  active: boolean;         // false = paused
};

type ParseResult =
  | { ok: true; fields: Partial<AlertFields> }
  | { ok: false; errors: Record<string, string> };

// mode 'create' (POST): required fields must be there, missing optional ones get defaults.
// mode 'update' (PATCH): every field is optional, only the ones sent come back.
export function parseAlertInput(body: unknown, mode: 'create' | 'update'): ParseResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, errors: { body: 'must be a JSON object' } };
  }
  const input = body as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const fields: Partial<AlertFields> = {};

  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(COLUMNS, key)) errors[key] = 'is not a known field';
  }

  const has = (name: Field) => input[name] !== undefined;
  const required = (name: Field) => {
    if (mode === 'create' && !has(name)) errors[name] = 'is required';
    return has(name);
  };

  for (const name of ['origin', 'destination'] as const) {
    if (!required(name)) continue;
    const v = input[name];
    if (typeof v === 'string' && /^[A-Za-z]{3}$/.test(v.trim())) fields[name] = v.trim().toUpperCase();
    else errors[name] = 'must be a 3-letter airport code';
  }
  for (const name of ['departFrom', 'departTo'] as const) {
    if (!required(name)) continue;
    const v = input[name];
    if (typeof v === 'string' && isRealDate(v)) fields[name] = v;
    else errors[name] = 'must be a real date as YYYY-MM-DD';
  }

  // Whole number in [min, max]. A JSON body has real numbers, so "2" (a string) is refused.
  const int = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

  if (has('passengers')) {
    if (int(input.passengers, 1, 9)) fields.passengers = input.passengers as number;
    else errors.passengers = 'must be a whole number from 1 to 9';
  }
  if (has('maxPoints')) {
    if (input.maxPoints === null || int(input.maxPoints, 1, 10_000_000)) fields.maxPoints = input.maxPoints as number | null;
    else errors.maxPoints = 'must be a whole number from 1 to 10000000, or null for no limit';
  }
  if (has('cabin')) {
    const v = input.cabin;
    if (v === null || (CABINS as readonly unknown[]).includes(v)) fields.cabin = v as string | null;
    else errors.cabin = `must be one of: ${CABINS.join(', ')}, or null for any`;
  }
  if (has('active')) {
    if (typeof input.active === 'boolean') fields.active = input.active;
    else errors.active = 'must be true or false';
  }

  // Checks across two fields, when both were sent. (A PATCH with only one date is checked by
  // the database's CHECK constraints instead: see dbErrorToFieldErrors.)
  if (fields.origin && fields.origin === fields.destination) errors.destination = 'must differ from origin';
  if (fields.departFrom && fields.departTo && fields.departTo < fields.departFrom) {
    errors.departTo = 'must be on or after departFrom'; // YYYY-MM-DD strings sort like dates
  }

  if (mode === 'update' && Object.keys(input).length === 0) errors.body = 'must include at least one field to change';
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  if (mode === 'create') {
    return { ok: true, fields: { passengers: 1, maxPoints: null, cabin: null, active: true, ...fields } };
  }
  return { ok: true, fields };
}

// "7" -> 7. Anything else (0, -1, 1.5, abc, too big for a Postgres integer) -> null, which the route
// answers with 404: there can't be an alert with that id.
export function parseAlertId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= 2_147_483_647 ? n : null;
}

// The columns every alert route sends back, renamed to the API's camelCase names.
// ::text on dates: keep '2027-01-05' as text (pg would turn a date into a JS Date at local midnight).
export const ALERT_COLUMNS = `
  id, origin, destination,
  depart_from::text AS "departFrom", depart_to::text AS "departTo",
  passengers, max_points AS "maxPoints", cabin, active,
  created_at AS "createdAt", updated_at AS "updatedAt"`;

export function buildAlertInsert(f: AlertFields, userId: number): { text: string; values: unknown[] } {
  return {
    text: `
      INSERT INTO flight_alerts
        (user_id, origin, destination, depart_from, depart_to, passengers, max_points, cabin, active)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING ${ALERT_COLUMNS}`,
    values: [userId, f.origin, f.destination, f.departFrom, f.departTo, f.passengers, f.maxPoints, f.cabin, f.active],
  };
}

// PATCH: only the columns that were sent go into SET; the others keep their value.
// Column names come from COLUMNS (our own text), never from the request; values are placeholders.
export function buildAlertUpdate(f: Partial<AlertFields>, id: number, userId: number): { text: string; values: unknown[] } {
  const values: unknown[] = [];
  const add = (v: unknown) => { values.push(v); return `$${values.length}`; };
  const sets = (Object.keys(f) as Field[]).map((name) => `${COLUMNS[name]} = ${add(f[name])}`);
  return {
    text: `
      UPDATE flight_alerts
      SET ${sets.join(', ')}, updated_at = now()
      WHERE id = ${add(id)} AND user_id = ${add(userId)}
      RETURNING ${ALERT_COLUMNS}`,
    values,
  };
}

// Postgres refuses some bad data itself (foreign keys, CHECKs). Those refusals are the caller's
// mistake, so they become 400 field errors. Error codes: 23503 = foreign key, 23514 = check.
// Anything else (database down, a bug in our SQL) -> null, and the route answers 500.
const CONSTRAINT_ERRORS: Record<string, Record<string, string>> = {
  alert_origin_airport: { origin: 'is not a known airport code' },
  alert_destination_airport: { destination: 'is not a known airport code' },
  alert_route_differs: { destination: 'must differ from origin' },
  alert_dates_in_order: { departTo: 'must be on or after departFrom' },
};

export function dbErrorToFieldErrors(err: unknown): Record<string, string> | null {
  const e = err as { code?: unknown; constraint?: unknown };
  if ((e.code === '23503' || e.code === '23514') && typeof e.constraint === 'string') {
    return CONSTRAINT_ERRORS[e.constraint] ?? null;
  }
  return null;
}
