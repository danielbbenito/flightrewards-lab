// The search form. It holds no state of its own: App owns the values (`form`) and gets every change
// back through onChange, so App can also page through and retry the search.
import type { ChangeEvent, FormEvent, Ref } from 'react';
import type { SearchForm as SearchValues } from './searchApi.ts';
import { Field, RouteFields, CabinSelect } from './Field.tsx';
import type { Airport } from './airportsApi.ts';

type Props = {
  form: SearchValues;
  errors: Record<string, string>;   // the API's 400 messages per field ({} when none)
  airports: Airport[] | null;
  loading: boolean;                 // a search is running: the button is off (no double submits)
  onChange: (form: SearchValues) => void;
  onSubmit: () => void;
  ref?: Ref<HTMLFormElement>;       // React 19: `ref` is a normal prop. App uses it to focus the first invalid field.
};

export function SearchForm({ form, errors, airports, loading, onChange, onSubmit, ref }: Props) {
  // Controlled inputs: each input SHOWS form[name] and every keystroke sends back a NEW form object
  // (`{ ...form, [name]: value }` = copy + one change; React notices new objects, not edits).
  const update = (name: keyof SearchValues) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...form, [name]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault(); // browsers reload the page on form submit by default; we fetch instead
    onSubmit();
  }

  return (
    <section className="card" aria-labelledby="search-title">
      <div className="card-header">
        <p className="eyebrow" aria-hidden="true">01 · Search</p>
        <h2 id="search-title">Search reward flights</h2>
        <p className="muted">Fictional seats and points for early 2027 (from 1 January). Times are UTC.</p>
      </div>

      {/* noValidate: skip the browser's own checks so the API's validation (400) is what we see */}
      <form ref={ref} className="form-grid search-form" onSubmit={submit} noValidate>
        <RouteFields airports={airports} origin={form.origin} destination={form.destination} errors={errors}
          onChange={(route) => onChange({ ...form, ...route })} />
        <Field label="Date" error={errors.date}>
          <input type="date" value={form.date} onChange={update('date')} />
        </Field>
        <Field label="Passengers" error={errors.passengers}>
          <input type="number" min={1} max={9} value={form.passengers} onChange={update('passengers')} />
        </Field>
        <Field label="Cabin" error={errors.cabin}>
          <CabinSelect value={form.cabin} onChange={update('cabin')} />
        </Field>
        <Field label="Max points" error={errors.maxPoints}>
          <input type="number" value={form.maxPoints} onChange={update('maxPoints')} placeholder="No limit" />
        </Field>
        <Field label="Sort by" error={errors.sort}>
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
  );
}
