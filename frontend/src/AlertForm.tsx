// The alert form: creates a new alert, or edits one (editing = true). No state of its own:
// Alerts owns the values and gets every change back through onChange.
import type { ChangeEvent, FormEvent, Ref } from 'react';
import type { AlertForm as AlertValues } from './alertsApi.ts';
import { Field, RouteFields, CabinSelect } from './Field.tsx';
import type { Airport } from './airportsApi.ts';

type Props = {
  form: AlertValues;
  errors: Record<string, string>;  // the API's 400 messages per field ({} when none); `body` = not about one field
  airports: Airport[] | null;
  editing: boolean;                // true: "Save changes" + "Cancel edit"; false: "Create alert"
  busy: boolean;                   // a request is running: buttons off
  onChange: (form: AlertValues) => void;
  onSubmit: () => void;
  onCancelEdit: () => void;
  ref?: Ref<HTMLFormElement>;      // Alerts uses it to move focus into the form (Edit, or a 400)
};

export function AlertForm({ form, errors, airports, editing, busy, onChange, onSubmit, onCancelEdit, ref }: Props) {
  const update = (name: keyof AlertValues) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...form, [name]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  return (
    <form ref={ref} className="form-grid" onSubmit={submit} noValidate>
      {editing && <p className="editing-note">Editing an alert: change the fields, then Save changes.</p>}
      <RouteFields airports={airports} origin={form.origin} destination={form.destination} errors={errors}
        onChange={(route) => onChange({ ...form, ...route })} />
      <Field label="Departing from" error={errors.departFrom}>
        <input type="date" value={form.departFrom} onChange={update('departFrom')} />
      </Field>
      <Field label="Departing until" error={errors.departTo}>
        <input type="date" value={form.departTo} onChange={update('departTo')} />
      </Field>
      <Field label="Passengers" error={errors.passengers}>
        <input type="number" min={1} max={9} value={form.passengers} onChange={update('passengers')} />
      </Field>
      <Field label="Max points" error={errors.maxPoints}>
        <input type="number" value={form.maxPoints} onChange={update('maxPoints')} placeholder="No limit" />
      </Field>
      <Field label="Cabin" error={errors.cabin}>
        <CabinSelect value={form.cabin} onChange={update('cabin')} />
      </Field>
      <div className="form-actions">
        {errors.body && <span className="field-error">{errors.body}</span>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Create alert'}
        </button>
        {editing && <button type="button" disabled={busy} onClick={onCancelEdit}>Cancel edit</button>}
      </div>
    </form>
  );
}
