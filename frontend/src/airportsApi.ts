// Airport list for the From/To dropdowns: GET /api/airports (sorted by city by the API).
// Same shape as the other *Api.ts files: a pure reader (tested) + a thin fetch wrapper.

export type Airport = { code: string; city: string };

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

export async function listAirports(): Promise<AirportsOutcome> {
  try {
    const res = await fetch('/api/airports');
    return readAirports(res.status, await res.json().catch(() => null));
  } catch {
    return { kind: 'failed' }; // network down
  }
}
