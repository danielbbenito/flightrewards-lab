// Talking to GET /api/flights. Kept out of App.tsx so the logic can be tested without a browser:
//   toQueryString:      form values -> "origin=MNL&destination=SIN&..."
//   readSearchResponse: the API's status + JSON -> exactly one of three outcomes
//   searchFlights:      does the real fetch, then uses the two functions above

// Every form field is a string, because that's what an <input> holds. The API validates them.
export type SearchForm = {
  origin: string;
  destination: string;
  date: string;       // YYYY-MM-DD, from <input type="date">
  passengers: string;
  cabin: string;      // '' = any cabin
  maxPoints: string;  // '' = no limit
  sort: string;
};

// One row of results: the shape backend/src/flights/search.ts sends.
export type Flight = {
  flightNumber: string;
  airline: string;
  origin: string;
  destination: string;
  departsAt: string;
  arrivesAt: string;
  cabin: string;
  seatsAvailable: number;
  pointsRequired: number;
};

export type SearchOutcome =
  | { kind: 'ok'; results: Flight[] }                    // 200 (results may be empty)
  | { kind: 'invalid'; errors: Record<string, string> }  // 400: messages per field
  | { kind: 'failed'; message: string };                 // 500, network down, or a body we don't understand

const GENERIC_FAILURE = 'Search failed, please try again';

export function toQueryString(form: SearchForm): string {
  // URLSearchParams (built into browsers and Node) escapes characters like & and spaces for us.
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(form)) {
    const v = value.trim();
    if (v !== '') params.set(name, v); // empty optional fields are left out, so the API uses its default
  }
  return params.toString();
}

export function readSearchResponse(status: number, body: unknown): SearchOutcome {
  // `body` is unknown: it came over the network, so check its shape before using it.
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  if (status === 200 && Array.isArray(b.results)) return { kind: 'ok', results: b.results as Flight[] };
  if (status === 400 && typeof b.errors === 'object' && b.errors !== null) {
    return { kind: 'invalid', errors: b.errors as Record<string, string> };
  }
  return { kind: 'failed', message: typeof b.message === 'string' ? b.message : GENERIC_FAILURE };
}

export async function searchFlights(form: SearchForm): Promise<SearchOutcome> {
  try {
    const res = await fetch(`/api/flights?${toQueryString(form)}`); // Vite proxies /api to the api container
    const body = await res.json().catch(() => null); // not JSON (e.g. a proxy error page) -> null
    return readSearchResponse(res.status, body);
  } catch {
    return { kind: 'failed', message: 'Could not reach the API.' }; // fetch itself failed: no response at all
  }
}
