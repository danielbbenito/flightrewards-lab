// The whole UI for now: a flight search form and what came back.
// Network logic lives in searchApi.ts; this file is only "what to draw, and when".
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { searchFlights, type SearchForm, type SearchOutcome } from './searchApi.ts';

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

  // Controlled inputs: each input SHOWS form[name] and every keystroke writes back to form[name].
  // `{ ...form, [name]: value }` makes a NEW object (copy + one change); React notices new objects, not edits.
  const update = (name: keyof SearchForm) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault(); // browsers reload the page on form submit by default; we fetch instead
    setStatus({ kind: 'loading' });
    setStatus(await searchFlights(form));
    // Phase 5 will deal with: clicking twice, or an older slow answer arriving after a newer one.
  }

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
        <button type="submit">Search</button>
      </form>

      {/* Conditional rendering: only the block matching the current status is drawn. */}
      <section style={{ marginTop: '1.5rem' }}>
        {status.kind === 'idle' && <p>Choose a route and date, then search.</p>}
        {status.kind === 'loading' && <p>Searching…</p>}
        {status.kind === 'invalid' && <p style={{ color: 'crimson' }}>Please fix the fields marked above.</p>}
        {status.kind === 'failed' && <p style={{ color: 'crimson' }}>❌ {status.message}</p>}
        {status.kind === 'ok' && status.results.length === 0 && <p>No flights match this search.</p>}
        {status.kind === 'ok' && status.results.length > 0 && (
      <>
      <p>{status.results.length} flights found</p>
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
    </main>
  );
}

// "2027-01-05T01:00:00.000Z" -> "2027-01-05 01:00". The data is in UTC, so we show UTC as-is.
function utc(iso: string): string {
  return iso.slice(0, 16).replace('T', ' ');
}
