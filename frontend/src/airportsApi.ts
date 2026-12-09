// Airport list for the From/To dropdowns: GET /api/airports (sorted by city by the API).
// Same shape as the other *Api.ts files: a pure reader (tested) + a thin fetch wrapper.

// destinations: codes this airport has flights to (from the API), used to hide dead-end routes.
export type Airport = { code: string; city: string; destinations: string[] };

export type AirportsOutcome = { kind: 'ok'; airports: Airport[] } | { kind: 'failed' };

export function readAirports(status: number, body: unknown): AirportsOutcome {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  if (status === 200 && Array.isArray(b.airports)) return { kind: 'ok', airports: b.airports as Airport[] };
  return { kind: 'failed' };
}

// "Manila (MNL)": city FIRST, because a dropdown jumps to the option whose text starts with the typed letter.
export function airportLabel(a: Airport): string {
  return `${a.city} (${a.code})`;
}

// The To list for a chosen From: only airports it flies to. No From yet (or an unknown code) -> all airports.
// filter() keeps the original order, so the list stays sorted by city.
export function destinationsFor(airports: Airport[], origin: string): Airport[] {
  const from = airports.find((a) => a.code === origin);
  return from ? airports.filter((a) => from.destinations.includes(a.code)) : airports;
}

// After From changes: keep the current To if the new From flies there, otherwise clear it ('' = "Choose").
export function keepDestination(airports: Airport[], origin: string, destination: string): string {
  return destinationsFor(airports, origin).some((a) => a.code === destination) ? destination : '';
}

export async function listAirports(): Promise<AirportsOutcome> {
  try {
    const res = await fetch('/api/airports');
    return readAirports(res.status, await res.json().catch(() => null));
  } catch {
    return { kind: 'failed' }; // network down
  }
}
