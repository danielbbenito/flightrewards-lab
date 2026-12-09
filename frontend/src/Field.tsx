// One labelled form field + its error from the API (400), shared by the search, alert and login forms.
// `children` (React) = whatever JSX is written between <Field> and </Field>: here, the input or select.
import type { ChangeEvent, ReactNode } from 'react';
import { airportLabel, type Airport } from './airportsApi.ts';

// From/To picker: a dropdown of all airports (sorted by city; typing a letter jumps there, a browser feature).
// `airports` is null until the list has loaded, or if it failed: then a plain code input still works.
export function AirportSelect({ airports, value, onChange }: {
  airports: Airport[] | null;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}) {
  if (airports === null) return <input value={value} onChange={onChange} placeholder="Airport code, e.g. MNL" />;
  return (
    <select value={value} onChange={onChange}>
      <option value="">Choose an airport</option>
      {airports.map((a) => <option key={a.code} value={a.code}>{airportLabel(a)}</option>)}
    </select>
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className={error ? 'field has-error' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
      {/* The API's messages start with "must…" / "is…", so "To must differ from origin" reads as a sentence. */}
      {error && <span className="field-error">{label} {error}</span>}
    </label>
  );
}
