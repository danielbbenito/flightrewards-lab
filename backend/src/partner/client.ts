// Talking to the partner airline: a separate service we don't control (fictional, see partner/server.ts).
// Two jobs, kept apart so each can be tested alone:
//   fetchPartner             = GET the data, but never wait forever, and retry only when it can help.
//   transformPartnerResponse = never trust what came back: check every fare, translate it to our names.

// Why a call failed. The route turns these into status codes: timeout -> 504, the others -> 502.
export type PartnerErrorKind = 'timeout' | 'unavailable' | 'bad_response';

// `class X extends Error` (JS): our own error type, so the route can recognise it with `instanceof`
// and read `.kind`. Like a custom exception class in C#.
export class PartnerError extends Error {
  kind: PartnerErrorKind;
  constructor(kind: PartnerErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export type FetchOptions = { timeoutMs: number; retries: number; retryDelayMs: number };
export const DEFAULT_FETCH_OPTIONS: FetchOptions = { timeoutMs: 2000, retries: 2, retryDelayMs: 200 };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Up to 1 try + `retries` more. Retry ONLY what a second try can fix:
//   5xx / connection refused = the partner is having a bad moment -> retry after a short pause.
//   4xx                      = our request is wrong; sending it again fails the same way -> no retry.
//   timeout                  = the user has already waited timeoutMs; 3 timeouts would triple that -> no retry.
//   200 with broken JSON     = their bug, it won't fix itself in 200 ms -> no retry.
export async function fetchPartner(url: string, options: FetchOptions = DEFAULT_FETCH_OPTIONS): Promise<unknown> {
  let lastError = new PartnerError('unavailable', 'no attempt made');
  for (let attempt = 0; attempt <= options.retries; attempt++) {
    if (attempt > 0) await wait(options.retryDelayMs * attempt); // 200 ms, then 400 ms ("backoff")
    let res: Response;
    try {
      // AbortSignal.timeout (Node/browser built-in): cancels the request if it isn't answered in time.
      res = await fetch(url, { signal: AbortSignal.timeout(options.timeoutMs) });
    } catch (err) {
      if ((err as Error).name === 'TimeoutError') throw new PartnerError('timeout', `no answer within ${options.timeoutMs} ms`);
      lastError = new PartnerError('unavailable', `could not connect: ${(err as Error).message}`);
      continue; // network failure: retry
    }
    if (res.status >= 500) { lastError = new PartnerError('unavailable', `partner answered ${res.status}`); continue; }
    if (!res.ok) throw new PartnerError('unavailable', `partner refused the request: ${res.status}`);
    try {
      return await res.json();
    } catch {
      throw new PartnerError('bad_response', 'partner sent invalid JSON');
    }
  }
  throw lastError; // every attempt failed
}

// ---------- Their format -> our format ----------
// Partner fare:  { cabinCode: 'J', seatsLeft: 2, pointsCost: '70000' }   (their names, points as text)
// Our fare:      { cabin: 'business', seatsAvailable: 2, pointsRequired: 70000 }  (same as our database)

export type Fare = { cabin: string; seatsAvailable: number; pointsRequired: number };

const CABIN_CODES: Record<string, string> = { Y: 'economy', W: 'premium_economy', J: 'business', F: 'first' };

// null = the whole response is unusable (route -> 502). Otherwise the good fares + how many were skipped.
// One bad fare doesn't throw away the good ones next to it.
export function transformPartnerResponse(raw: unknown): { fares: Fare[]; skipped: number } | null {
  const fares = (raw as { fares?: unknown } | null)?.fares;
  if (!Array.isArray(fares)) return null;
  const good: Fare[] = [];
  for (const f of fares) {
    const cabin = CABIN_CODES[f?.cabinCode];
    const seats = f?.seatsLeft;
    const points = /^\d+$/.test(f?.pointsCost) ? Number(f.pointsCost) : NaN; // digits only, then a number
    if (cabin && Number.isInteger(seats) && seats >= 0 && points > 0 && points <= 1_000_000) {
      good.push({ cabin, seatsAvailable: seats, pointsRequired: points });
    }
  }
  return { fares: good, skipped: fares.length - good.length };
}
