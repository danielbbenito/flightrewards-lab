// One labelled form field + its error from the API (400), shared by the search, alert and login forms.
import { cloneElement, useId, type ChangeEvent, type ReactElement } from 'react';
import { airportLabel, type Airport } from './airportsApi.ts';

// The extra attributes Field adds to its input/select so screen readers connect label, field and error.
type ControlProps = { id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string };

// From/To picker: a dropdown of airports (sorted by city; typing a letter jumps there, a browser feature).
// `airports` is null until the list has loaded, or if it failed: then a plain code input still works.
// `...control` = the ControlProps Field passes in, forwarded to the real <select>/<input>.
export function AirportSelect({ airports, value, onChange, ...control }: ControlProps & {
  airports: Airport[] | null;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}) {
  if (airports === null) return <input {...control} value={value} onChange={onChange} placeholder="Airport code, e.g. MNL" />;
  return (
    <select {...control} value={value} onChange={onChange}>
      <option value="">Choose an airport</option>
      {airports.map((a) => <option key={a.code} value={a.code}>{airportLabel(a)}</option>)}
    </select>
  );
}

// `children` (React) = the one input/select written between <Field> and </Field>.
// useId (React): a unique id per Field, stable across redraws, so <label htmlFor> points at the right input.
// cloneElement (React): a copy of that child with extra props added (id, aria-invalid, aria-describedby),
// so each form doesn't have to repeat them by hand.
export function Field({ label, error, children }: { label: string; error?: string; children: ReactElement<ControlProps> }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={error ? 'field has-error' : 'field'}>
      <label className="field-label" htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,         // screen readers say "invalid entry"
        'aria-describedby': error ? errorId : undefined,  // ...and then read the error text
      })}
      {/* The API's messages start with "must…" / "is…", so "To must differ from origin" reads as a sentence. */}
      {error && <span id={errorId} className="field-error">{label} {error}</span>}
    </div>
  );
}
