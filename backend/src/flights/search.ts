// Flight search: turn the URL's query string into a safe SQL query.
// Two pure functions (no database inside), so they can be tested without Postgres:
//   parseSearchQuery: raw, untrusted URL values -> clean params, or a list of errors (-> 400)
//   buildSearchSql:   clean params -> SQL text with $1, $2... placeholders + the values array

export const CABINS = ['economy', 'premium_economy', 'business', 'first'] as const;
type Cabin = (typeof CABINS)[number];

// Sort allow-list: the user picks a KEY; only our own fixed SQL ever reaches the query.
// Column names can't be $n placeholders (placeholders carry values, not SQL), so this map is
// how user choice reaches ORDER BY safely. The last column (fa.id) makes ties come out in a fixed order.
const SORTS = {
  departs_asc: 'f.departs_at ASC, fa.points_required ASC, fa.id',
  points_asc: 'fa.points_required ASC, f.departs_at ASC, fa.id',
  points_desc: 'fa.points_required DESC, f.departs_at ASC, fa.id',
  arrives_asc: 'f.arrives_at ASC, fa.points_required ASC, fa.id',
} as const;
type Sort = keyof typeof SORTS;

export type SearchParams = {
  origin: string;
  destination: string;
  date: string;          // YYYY-MM-DD, a UTC day
  passengers: number;    // 1-9
  cabin: Cabin | null;   // null = any cabin
  maxPoints: number | null;
  sort: Sort;
  page: number;          // 1 = first page
  pageSize: number;      // rows per page, 1-50
};

type ParseResult =
  | { ok: true; params: SearchParams }
  | { ok: false; errors: Record<string, string> };

// Express gives query values as string, string[] (repeated ?a=1&a=2) or undefined. Trust none of it.
export function parseSearchQuery(query: Record<string, unknown>): ParseResult {
  const errors: Record<string, string> = {};

  // Read one value: undefined if absent, null if it isn't a single string.
  const read = (name: string): string | undefined | null => {
    const v = query[name];
    if (v === undefined || v === '') return undefined;
    return typeof v === 'string' ? v.trim() : null;
  };

  const airport = (name: string): string => {
    const v = read(name);
    if (v === undefined) errors[name] = 'is required';
    else if (v === null || !/^[A-Za-z]{3}$/.test(v)) errors[name] = 'must be a 3-letter airport code';
    else return v.toUpperCase();
    return '';
  };
  const origin = airport('origin');
  const destination = airport('destination');
  if (origin && origin === destination) errors.destination = 'must differ from origin';

  const date = read('date');
  if (date === undefined) errors.date = 'is required';
  else if (date === null || !isRealDate(date)) errors.date = 'must be a real date as YYYY-MM-DD';

  // Whole number in [min, max]; returns the default when the field is absent.
  const int = (name: string, min: number, max: number, fallback: number | null): number | null => {
    const v = read(name);
    if (v === undefined) return fallback;
    const n = v !== null && /^\d+$/.test(v) ? Number(v) : NaN;
    if (!(n >= min && n <= max)) { errors[name] = `must be a whole number from ${min} to ${max}`; return null; }
    return n;
  };
  const passengers = int('passengers', 1, 9, 1);
  const maxPoints = int('maxPoints', 1, 10_000_000, null);
  const page = int('page', 1, 10_000, 1);
  const pageSize = int('pageSize', 1, 50, 10); // the cap stops one request asking for everything

  const cabin = read('cabin');
  if (cabin === null || (cabin !== undefined && !(CABINS as readonly string[]).includes(cabin))) {
    errors.cabin = `must be one of: ${CABINS.join(', ')}`;
  }

  const sort = read('sort') ?? 'departs_asc';
  if (sort === null || !Object.hasOwn(SORTS, sort)) {
    errors.sort = `must be one of: ${Object.keys(SORTS).join(', ')}`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    params: {
      origin, destination, date: date as string,
      passengers: passengers as number,
      cabin: (cabin ?? null) as Cabin | null,
      maxPoints,
      sort: sort as Sort,
      page: page as number,
      pageSize: pageSize as number,
    },
  };
}

// "2027-02-30" matches the pattern but isn't a real day: round-trip it through Date to check.
export function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Returns TWO queries built from the same filters:
//   text + values:           one page of rows (ORDER BY, then LIMIT/OFFSET)
//   countText + countValues: how many rows match in total, so the UI can say "page 2 of 3"
export function buildSearchSql(p: SearchParams): {
  text: string; values: unknown[]; countText: string; countValues: unknown[];
} {
  // values[i] is sent to Postgres as $(i+1). add() pushes a value and returns its placeholder,
  // so the numbering stays correct whichever optional filters are present.
  const values: unknown[] = [];
  const add = (v: unknown) => { values.push(v); return `$${values.length}`; };

  const where = [
    `o.iata_code = ${add(p.origin)}`,
    `d.iata_code = ${add(p.destination)}`,
  ];
  // A date is a whole UTC day: [midnight, next midnight). Comparing the raw column (instead of
  // wrapping it, e.g. departs_at::date = ...) lets Postgres use the route+departure index.
  const dayStart = add(`${p.date}T00:00:00Z`);
  where.push(`f.departs_at >= ${dayStart}::timestamptz`);
  where.push(`f.departs_at < ${dayStart}::timestamptz + interval '1 day'`);
  where.push(`fa.seats_available >= ${add(p.passengers)}`);
  if (p.cabin !== null) where.push(`fa.cabin = ${add(p.cabin)}`);
  if (p.maxPoints !== null) where.push(`fa.points_required <= ${add(p.maxPoints)}`);

  const from = `
    FROM flights f
    JOIN airports o             ON o.id = f.origin_airport_id
    JOIN airports d             ON d.id = f.destination_airport_id
    JOIN airlines al            ON al.id = f.airline_id
    JOIN flight_availability fa ON fa.flight_id = f.id
    WHERE ${where.join('\n      AND ')}`;

  // Copy the filter values now, before LIMIT/OFFSET are added: the count query needs only these.
  const countValues = [...values];
  const countText = `SELECT COUNT(*)::int AS "total" ${from}`; // ::int: Postgres counts as bigint, which pg returns as a string

  // OFFSET = how many rows to skip. Page 1 skips 0, page 3 (of 10) skips 20.
  const limit = add(p.pageSize);
  const offset = add((p.page - 1) * p.pageSize);

  const text = `
    SELECT f.flight_number    AS "flightNumber",
           al.name            AS "airline",
           o.iata_code        AS "origin",
           d.iata_code        AS "destination",
           f.departs_at       AS "departsAt",
           f.arrives_at       AS "arrivesAt",
           fa.cabin           AS "cabin",
           fa.seats_available AS "seatsAvailable",
           fa.points_required AS "pointsRequired"
    ${from}
    ORDER BY ${SORTS[p.sort]}
    LIMIT ${limit} OFFSET ${offset}`;

  return { text, values, countText, countValues };
}
