// The page: header, flight search form + results, and the alerts card.
// Network logic lives in searchApi.ts; this file is only "what to draw, and when". Looks live in styles.css.
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { searchFlights, type SearchForm, type SearchOutcome } from './searchApi.ts';
import { Alerts } from './Alerts.tsx';
import { Login } from './Login.tsx';
import { Field, AirportSelect } from './Field.tsx';
import { listAirports, type Airport } from './airportsApi.ts';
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
  // The last search + page we asked for, so "Try again" after a failure repeats exactly that request.
  const lastRun = useRef<{ search: SearchForm; page: number } | null>(null);

  // Who is logged in? Asked once when the page opens: the cookie may still hold a login from before.
  const [auth, setAuth] = useState<MeOutcome | { kind: 'checking' }>({ kind: 'checking' });
  useEffect(() => { getMe().then(setAuth); }, []);

  // Airports for the From/To dropdowns, loaded once and shared with the alerts form.
  // null = not loaded (yet, or it failed): the pickers then show a plain code input instead.
  const [airports, setAirports] = useState<Airport[] | null>(null);
  useEffect(() => { listAirports().then((o) => { if (o.kind === 'ok') setAirports(o.airports); }); }, []);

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
    lastRun.current = { search, page };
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

  return (
    <>
      <header className="app-header">
        <div className="container">
          <div className="brand"><span className="brand-mark" aria-hidden="true">✈</span>FlightRewards Lab</div>
          <span className="header-badge">Fictional practice data</span>
          {auth.kind === 'in' && (
            <div className="header-user">
              <span>{auth.user.email}</span>
              <button className="small" onClick={onLogout}>Log out</button>
            </div>
          )}
        </div>
      </header>

      <main className="container">
        <section className="card" aria-labelledby="search-title">
          <div className="card-header">
            <h2 id="search-title">Search reward flights</h2>
            <p className="muted">Fictional seats and points for early 2027 (from 1 January). Times are UTC.</p>
          </div>

          {/* noValidate: skip the browser's own checks so the API's validation (400) is what we see */}
          <form className="form-grid" onSubmit={onSubmit} noValidate>
            <Field label="From" error={fieldErrors.origin}>
              <AirportSelect airports={airports} value={form.origin} onChange={update('origin')} />
            </Field>
            <Field label="To" error={fieldErrors.destination}>
              <AirportSelect airports={airports} value={form.destination} onChange={update('destination')} />
            </Field>
            <Field label="Date" error={fieldErrors.date}>
              <input type="date" value={form.date} onChange={update('date')} />
            </Field>
            <Field label="Passengers" error={fieldErrors.passengers}>
              <input type="number" min={1} max={9} value={form.passengers} onChange={update('passengers')} />
            </Field>
            <Field label="Cabin" error={fieldErrors.cabin}>
              <select value={form.cabin} onChange={update('cabin')}>
                <option value="">Any cabin</option>
                <option value="economy">Economy</option>
                <option value="premium_economy">Premium economy</option>
                <option value="business">Business</option>
                <option value="first">First</option>
              </select>
            </Field>
            <Field label="Max points" error={fieldErrors.maxPoints}>
              <input type="number" value={form.maxPoints} onChange={update('maxPoints')} placeholder="No limit" />
            </Field>
            <Field label="Sort by" error={fieldErrors.sort}>
              <select value={form.sort} onChange={update('sort')}>
                <option value="departs_asc">Earliest departure</option>
                <option value="arrives_asc">Earliest arrival</option>
                <option value="points_asc">Fewest points</option>
                <option value="points_desc">Most points</option>
              </select>
            </Field>
            <div className="form-actions">
              <button type="submit" className="primary" disabled={loading}>{loading ? 'Searching…' : 'Search flights'}</button>
            </div>
          </form>
        </section>

        {/* Conditional rendering: only the block matching the current status is drawn.
            aria-live: screen readers announce changes here (results arrived, error...). */}
        <section className="card" aria-live="polite" aria-busy={loading}>
          {status.kind === 'idle' && (
            <div className="empty-state">
              <span className="icon" aria-hidden="true">🔎</span>
              <strong>Ready when you are</strong>
              <span className="muted">Pick a route and date above, then press Search flights.</span>
            </div>
          )}
          {status.kind === 'loading' && (
            <div className="skeleton">
              <span className="visually-hidden">Searching…</span>
              {[1, 2, 3, 4, 5].map((n) => <div key={n} className="skeleton-row" />)}
            </div>
          )}
          {status.kind === 'invalid' && (
            <div className="banner error" role="alert">Some fields need fixing: see the messages in red above.</div>
          )}
          {status.kind === 'failed' && (
            <div className="banner error" role="alert">
              <span>{status.message}</span>
              <button className="small" onClick={() => lastRun.current && runSearch(lastRun.current.search, lastRun.current.page)}>
                Try again
              </button>
            </div>
          )}
          {status.kind === 'ok' && status.total === 0 && (
            <div className="empty-state">
              <span className="icon" aria-hidden="true">🛫</span>
              <strong>No reward seats match this search</strong>
              <span className="muted">Try another date, a different cabin, fewer passengers or a higher points limit.</span>
            </div>
          )}
          {status.kind === 'ok' && status.total > 0 && submitted && (
            <>
              <div className="results-bar">
                <div>
                  <div className="results-title">{status.total} flights found</div>
                  <div className="muted">{submitted.origin.toUpperCase()} → {submitted.destination.toUpperCase()} · {submitted.date}</div>
                </div>
                <nav className="pager" aria-label="Result pages">
                  <span className="pager-label">Page {status.page} of {Math.ceil(status.total / status.pageSize)}</span>
                  <button className="small" disabled={status.page <= 1}
                    onClick={() => runSearch(submitted, status.page - 1)}>Previous</button>
                  <button className="small" disabled={status.page * status.pageSize >= status.total}
                    onClick={() => runSearch(submitted, status.page + 1)}>Next</button>
                  <button className="small" disabled={status.page * status.pageSize >= status.total}
                    onClick={() => runSearch(submitted, Math.ceil(status.total / status.pageSize))}>Last</button>
                </nav>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Flight</th><th>Airline</th><th>Departs</th><th>Arrives</th><th>Cabin</th>
                      <th className="num">Seats</th><th className="num">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {status.results.map((f) => (
                      // key: tells React which row is which between redraws. One flight has several cabins,
                      // so flightNumber + departsAt + cabin together are unique.
                      // data-label: the column name, shown beside each value when the table becomes cards on phones.
                      <tr key={`${f.flightNumber}-${f.departsAt}-${f.cabin}`}>
                        <td data-label="Flight"><strong>{f.flightNumber}</strong></td>
                        <td data-label="Airline">{f.airline}</td>
                        <td data-label="Departs"><When iso={f.departsAt} /></td>
                        <td data-label="Arrives"><When iso={f.arrivesAt} /></td>
                        <td data-label="Cabin"><span className={`tag ${f.cabin}`}>{f.cabin.replace('_', ' ')}</span></td>
                        <td data-label="Seats" className="num">{f.seatsAvailable}</td>
                        <td data-label="Points" className="num"><strong>{f.pointsRequired.toLocaleString()}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Alerts are private: only drawn when logged in. Search above stays public. */}
        <section className="card" aria-labelledby="alerts-title">
          <div className="card-header">
            <h2 id="alerts-title">Flight alerts</h2>
            <p className="muted">Save a route and date range; your alerts are private to your account.</p>
          </div>
          {auth.kind === 'checking' && <div className="skeleton"><div className="skeleton-row" /></div>}
          {auth.kind === 'failed' && <div className="banner error" role="alert">{auth.message}</div>}
          {auth.kind === 'out' && <Login onLoggedIn={(user) => setAuth({ kind: 'in', user })} />}
          {auth.kind === 'in' && <Alerts airports={airports} />}
        </section>
      </main>
    </>
  );
}

// "2027-01-05T01:00:00.000Z" -> time "01:00" on top, date "2027-01-05" below. The data is UTC; shown as-is.
function When({ iso }: { iso: string }) {
  return <span><span className="time">{iso.slice(11, 16)}</span><span className="date">{iso.slice(0, 10)}</span></span>;
}
