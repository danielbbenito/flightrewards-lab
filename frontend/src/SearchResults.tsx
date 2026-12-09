// The results card: exactly one block is drawn for the current status
// (idle, loading, invalid, failed, empty, or the table with its pager).
import type { Ref } from 'react';
import { pageCount, type SearchForm, type SearchOutcome } from './searchApi.ts';

// Exactly one of these at a time decides what is drawn (like an AI state machine: one state, one behaviour).
export type Status = { kind: 'idle' } | { kind: 'loading' } | SearchOutcome;

type Props = {
  status: Status;
  submitted: SearchForm | null;          // the search as it was when Search was pressed (shown in the bar)
  onPage: (page: number) => void;        // Previous / Next / Last
  onRetry: () => void;                   // "Try again" after a failure
  headingRef?: Ref<HTMLHeadingElement>;  // App focuses "N flights found" after a page change
};

export function SearchResults({ status, submitted, onPage, onRetry, headingRef }: Props) {
  const loading = status.kind === 'loading';

  // One short sentence for screen readers when the results change (reading the whole table aloud is too much).
  const announcement =
    status.kind === 'loading' ? 'Searching…'
    : status.kind === 'ok' && status.total === 0 ? 'No reward seats match this search.'
    : status.kind === 'ok' ? `${status.total} flights found, page ${status.page} of ${pageCount(status.total, status.pageSize)}.`
    : ''; // errors announce themselves (role="alert")

  return (
    // id="results" + tabIndex={-1}: the skip link's target (focusable by code, not by Tab).
    <section id="results" className="card" tabIndex={-1} aria-label="Search results" aria-busy={loading}>
      {/* aria-live: screen readers read out changes to this (hidden) sentence. */}
      <p className="visually-hidden" aria-live="polite">{announcement}</p>
      <p className="eyebrow" aria-hidden="true">02 · Results</p>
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
          <button className="small" onClick={onRetry}>Try again</button>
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
        <ResultsTable status={status} submitted={submitted} onPage={onPage} headingRef={headingRef} />
      )}
    </section>
  );
}

// The "N flights found" bar with the pager, and the flights table.
// `Extract<Status, { kind: 'ok' }>` (TypeScript): only the 'ok' shape, so status.results etc. are known to exist.
function ResultsTable({ status, submitted, onPage, headingRef }: {
  status: Extract<Status, { kind: 'ok' }>;
  submitted: SearchForm;
  onPage: (page: number) => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const pages = pageCount(status.total, status.pageSize);
  const isLast = status.page >= pages;
  return (
    <>
      <div className="results-bar">
        <div>
          {/* tabIndex={-1}: code can focus it (after Previous/Next), Tab skips it. */}
          <h2 ref={headingRef} tabIndex={-1} className="results-title">{status.total} flights found</h2>
          <div className="muted">{submitted.origin.toUpperCase()} → {submitted.destination.toUpperCase()} · {submitted.date}</div>
        </div>
        {/* One page only: no pager (three disabled buttons would just be noise). */}
        {pages > 1 && (
          <nav className="pager" aria-label="Result pages">
            <span className="pager-label">Page {status.page} of {pages}</span>
            <button className="small" disabled={status.page <= 1} onClick={() => onPage(status.page - 1)}>Previous</button>
            <button className="small" disabled={isLast} onClick={() => onPage(status.page + 1)}>Next</button>
            <button className="small" disabled={isLast} onClick={() => onPage(pages)}>Last</button>
          </nav>
        )}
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
  );
}

// "2027-01-05T01:00:00.000Z" -> time "01:00" on top, date "2027-01-05" below. The data is UTC; shown as-is.
function When({ iso }: { iso: string }) {
  return <span><span className="time">{iso.slice(11, 16)}</span><span className="date">{iso.slice(0, 10)}</span></span>;
}
