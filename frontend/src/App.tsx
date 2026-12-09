// The page. This file owns the state (search values, results status, login, airports) and the
// request logic; the drawing is done by the pieces it puts together:
//   AppHeader -> SearchForm -> SearchResults -> alerts card (Login or Alerts)
// Network logic lives in *Api.ts files; looks live in styles.css.
import { useEffect, useRef, useState } from 'react';
import { searchFlights, type SearchForm as SearchValues } from './searchApi.ts';
import { AppHeader } from './AppHeader.tsx';
import { SearchForm } from './SearchForm.tsx';
import { SearchResults, type Status } from './SearchResults.tsx';
import { Alerts } from './Alerts.tsx';
import { Login } from './Login.tsx';
import { listAirports, type Airport } from './airportsApi.ts';
import { getMe, logout, type MeOutcome } from './authApi.ts';

// Starting values: a route and date that exist in the fictional seed data (2027-01-01 + 60 days).
const START: SearchValues = {
  origin: 'MNL', destination: 'SIN', date: '2027-01-05',
  passengers: '1', cabin: '', maxPoints: '', sort: 'departs_asc',
};

export function App() {
  // State = data that makes React redraw this component when it changes.
  const [form, setForm] = useState<SearchValues>(START);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  // The form as it was when Search was clicked. Previous/Next page through THIS search,
  // not whatever is typed in the form now (you may have edited it without searching again).
  const [submitted, setSubmitted] = useState<SearchValues | null>(null);
  // useRef: a value that survives redraws but does NOT cause one when it changes (unlike state).
  // It numbers our requests; only the newest one may update the screen.
  const latestRequest = useRef(0);
  // The last search + page we asked for, so "Try again" after a failure repeats exactly that request.
  const lastRun = useRef<{ search: SearchValues; page: number } | null>(null);
  // Keyboard focus: Previous/Next replace the results (the clicked button disappears while loading),
  // so once the new page is drawn we move focus to the results heading instead of losing it.
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const focusResultsNext = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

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

  // After the screen has redrawn (useEffect runs after drawing), move keyboard focus where it helps:
  // a new results page -> its heading; a 400 -> the first field marked invalid.
  useEffect(() => {
    if (status.kind === 'ok' && focusResultsNext.current) {
      focusResultsNext.current = false;
      resultsHeading.current?.focus();
    }
    if (status.kind === 'invalid') formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [status]);

  async function runSearch(search: SearchValues, page: number) {
    const requestId = ++latestRequest.current; // this request's number: 1, 2, 3...
    lastRun.current = { search, page };
    setStatus({ kind: 'loading' });
    const outcome = await searchFlights(search, page);
    // Answers can arrive in a different order than the requests went out. If a newer request
    // started while we waited, this answer is stale: drop it instead of drawing old results.
    if (requestId !== latestRequest.current) return;
    setStatus(outcome);
  }

  function onSearch() {
    setSubmitted(form);
    runSearch(form, 1); // a new search always starts at page 1
  }

  function goToPage(page: number) {
    focusResultsNext.current = true;
    if (submitted) runSearch(submitted, page);
  }

  function retry() {
    focusResultsNext.current = true;
    if (lastRun.current) runSearch(lastRun.current.search, lastRun.current.page);
  }

  return (
    <>
      <AppHeader email={auth.kind === 'in' ? auth.user.email : null} onLogout={onLogout} />

      <main className="container">
        <SearchForm ref={formRef} form={form} airports={airports} loading={status.kind === 'loading'}
          errors={status.kind === 'invalid' ? status.errors : {}}
          onChange={setForm} onSubmit={onSearch} />

        <SearchResults status={status} submitted={submitted} onPage={goToPage} onRetry={retry}
          headingRef={resultsHeading} />

        {/* Alerts are private: only drawn when logged in. Search above stays public. */}
        <section className="card" aria-labelledby="alerts-title">
          <div className="card-header">
            <p className="eyebrow" aria-hidden="true">03 · Alerts</p>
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
