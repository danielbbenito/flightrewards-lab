// The whole UI for now: a flight search form and what came back.
// Network logic lives in searchApi.ts; this file is only "what to draw, and when".
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { searchFlights, type SearchForm, type SearchOutcome } from './searchApi.ts';
import { Alerts } from './Alerts.tsx';
import { Login } from './Login.tsx';
import { getMe, logout, type MeOutcome } from './authApi.ts';

// Exactly one of these at a time decides the screen (like an AI state machine: one state, one behaviour).
type Status = { kind: 'idle' } | { kind: 'loading' } | SearchOutcome;

// Starting values: a route and date that exist in the fictional seed data (2027-01-01 + 60 days).
const START: SearchForm = {
  origin: 'MNL', destination: 'SIN', date: '2027-01-05',
  passengers: '1', cabin: '', maxPoints: '', sort: 'departs_asc',
};

export function App() {
  // State = data that makes React redraw this component when it changes.
  const [form, setForm] = useState<SearchForm>(START);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  // The form as it was when Search was clicked. Previous/Next page through THIS search,
  // not whatever is typed in the form now (you may have edited it without searching again).
  const [submitted, setSubmitted] = useState<SearchForm | null>(null);
  // useRef: a value that survives redraws but does NOT cause one when it changes (unlike state).
  // It numbers our requests; only the newest one may update the screen.
  const latestRequest = useRef(0);

  // Who is logged in? Asked once when the page opens: the cookie may still hold a login from before.
  const [auth, setAuth] = useState<MeOutcome | { kind: 'checking' }>({ kind: 'checking' });
  useEffect(() => { getMe().then(setAuth); }, []);

  async function onLogout() {
    await logout();          // the API deletes the session and tells the browser to drop the cookie
    setAuth({ kind: 'out' });
  }

  // Controlled inputs: each input SHOWS form[name] and every keystroke writes back to form[name].
  // `{ ...form, [name]: value }` makes a NEW object (copy + one change); React notices new objects, not edits.
  const update = (name: keyof SearchForm) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value });

  async function runSearch(search: SearchForm, page: number) {
    const requestId = ++latestRequest.current; // this request's number: 1, 2, 3...
    setStatus({ kind: 'loading' });
    const outcome = await searchFlights(search, page);
    // Answers can arrive in a different order than the requests went out. If a newer request
    // started while we waited, this answer is stale: drop it instead of drawing old results.
    if (requestId !== latestRequest.current) return;
    setStatus(outcome);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault(); // browsers reload the page on form submit by default; we fetch instead
    setSubmitted(form);
    runSearch(form, 1); // a new search always starts at page 1
  }

  const loading = status.kind === 'loading'; // buttons are disabled while loading: no double submits

  // The API's 400 messages, per field (empty unless the last answer was 400).
  const fieldErrors = status.kind === 'invalid' ? status.errors : {};
  const errorFor = (name: string) =>
    fieldErrors[name] && <span style={{ color: 'crimson' }}> {name} {fieldErrors[name]}</span>;

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: 1000 }}>
      <h1>FlightRewards Lab</h1>
      <p style={{ color: '#666' }}>Fictional reward-flight data for practice only.</p>

      {/* noValidate: skip the browser's own checks so the API's validation (400) is what we see */}
      <form onSubmit={onSubmit} noValidate style={{ display: 'grid', gap: '0.5rem', maxWidth: 420 }}>
        <label>From <input value={form.origin} onChange={update('origin')} />{errorFor('origin')}</label>
        <label>To <input value={form.destination} onChange={update('destination')} />{errorFor('destination')}</label>
        <label>Date <input type="date" value={form.date} onChange={update('date')} />{errorFor('date')}</label>
        <label>Passengers <input type="number" value={form.passengers} onChange={update('passengers')} />{errorFor('passengers')}</label>
        <label>Cabin{' '}
          <select value={form.cabin} onChange={update('cabin')}>
            <option value="">Any</option>
            <option value="economy">Economy</option>
            <option value="premium_economy">Premium economy</option>
            <option value="business">Business</option>
            <option value="first">First</option>
          </select>{errorFor('cabin')}
        </label>
        <label>Max points <input type="number" value={form.maxPoints} onChange={update('maxPoints')} />{errorFor('maxPoints')}</label>
        <label>Sort{' '}
          <select value={form.sort} onChange={update('sort')}>
            <option value="departs_asc">Earliest departure</option>
            <option value="arrives_asc">Earliest arrival</option>
            <option value="points_asc">Fewest points</option>
            <option value="points_desc">Most points</option>
          </select>{errorFor('sort')}
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Searching…' : 'Search'}</button>
      </form>

      {/* Conditional rendering: only the block matching the current status is drawn. */}
      <section style={{ marginTop: '1.5rem' }}>
        {status.kind === 'idle' && <p>Choose a route and date, then search.</p>}
        {status.kind === 'loading' && <p>Searching…</p>}
        {status.kind === 'invalid' && <p style={{ color: 'crimson' }}>Please fix the fields marked above.</p>}
        {status.kind === 'failed' && <p style={{ color: 'crimson' }}>❌ {status.message}</p>}
        {status.kind === 'ok' && status.total === 0 && <p>No flights match this search.</p>}
        {status.kind === 'ok' && status.total > 0 && submitted && (
      <>
      <p>
        {status.total} flights found · page {status.page} of {Math.ceil(status.total / status.pageSize)}{' '}
        <button disabled={status.page <= 1} onClick={() => runSearch(submitted, status.page - 1)}>Previous</button>{' '}
        <button disabled={status.page * status.pageSize >= status.total}
          onClick={() => runSearch(submitted, status.page + 1)}>Next</button>        {' '}
          <button disabled={status.page * status.pageSize >= status.total}
            onClick={() => runSearch(submitted, Math.ceil(status.total / status.pageSize))}>Last</button>
      </p>
          <table cellPadding={6} style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr><th>Flight</th><th>Airline</th><th>Departs (UTC)</th><th>Arrives (UTC)</th><th>Cabin</th><th>Seats</th><th>Points</th></tr>
            </thead>
            <tbody>
              {status.results.map((f) => (
                // key: tells React which row is which between redraws. One flight has several cabins,
                // so flightNumber + departsAt + cabin together are unique.
                <tr key={`${f.flightNumber}-${f.departsAt}-${f.cabin}`}>
                  <td>{f.flightNumber}</td>
                  <td>{f.airline}</td>
                  <td>{utc(f.departsAt)}</td>
                  <td>{utc(f.arrivesAt)}</td>
                  <td>{f.cabin.replace('_', ' ')}</td>
                  <td>{f.seatsAvailable}</td>
                  <td>{f.pointsRequired.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
      </>
        )}
      </section>

      {/* Alerts are private: only drawn when logged in. Search above stays public. */}
      <section style={{ marginTop: '2.5rem', borderTop: '1px solid #ccc', paddingTop: '1rem' }}>
        <h2>Flight alerts</h2>
        {auth.kind === 'checking' && <p>Checking login…</p>}
        {auth.kind === 'failed' && <p style={{ color: 'crimson' }}>❌ {auth.message}</p>}
        {auth.kind === 'out' && <Login onLoggedIn={(user) => setAuth({ kind: 'in', user })} />}
        {auth.kind === 'in' && (
          <>
            <p>Logged in as <strong>{auth.user.email}</strong> <button onClick={onLogout}>Log out</button></p>
            <Alerts />
          </>
        )}
      </section>
    </main>
  );
}

// "2027-01-05T01:00:00.000Z" -> "2027-01-05 01:00". The data is in UTC, so we show UTC as-is.
function utc(iso: string): string {
  return iso.slice(0, 16).replace('T', ' ');
}
