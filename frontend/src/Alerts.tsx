// Flight alerts of the logged-in user: a form that creates OR edits, and the list with Pause/Resume, Edit, Delete.
// After every change we fetch the list again, so the screen always shows what the database holds.
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  listAlerts, createAlert, updateAlert, setAlertActive, deleteAlert, alertToForm,
  type Alert, type AlertForm, type AlertListOutcome, type AlertOutcome,
} from './alertsApi.ts';
import { Field, AirportSelect } from './Field.tsx';
import type { Airport } from './airportsApi.ts';

// Starting values: a route and dates inside the fictional seed data.
const EMPTY: AlertForm = {
  origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-12',
  passengers: '1', maxPoints: '', cabin: '',
};

// airports: the From/To dropdown list, loaded once by App (null = not loaded: plain inputs instead).
export function Alerts({ airports }: { airports: Airport[] | null }) {
  const [list, setList] = useState<AlertListOutcome | { kind: 'loading' }>({ kind: 'loading' });
  const [form, setForm] = useState<AlertForm>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null); // null = the form creates a new alert
  const [busy, setBusy] = useState(false);                         // a request is running: buttons off
  const [outcome, setOutcome] = useState<AlertOutcome | null>(null); // result of the last save/delete

  async function reload() {
    setList(await listAlerts());
  }

  // useEffect (React): run this AFTER the component is first drawn. The empty [] means "only once",
  // like Unity's Start(). It is where loading data for a screen begins.
  useEffect(() => { reload(); }, []);

  // Runs one change (create/update/pause/delete), then refreshes the list from the API.
  async function run(action: () => Promise<AlertOutcome>, afterOk?: () => void) {
    setBusy(true);
    const result = await action();
    setBusy(false);
    setOutcome(result);
    if (result.kind === 'ok') afterOk?.(); // ?.() = call it only if it was given
    if (result.kind !== 'invalid') await reload(); // ok: show the change; 404: show that it's gone
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run(
      () => (editingId === null ? createAlert(form) : updateAlert(editingId, form)),
      () => { setForm(EMPTY); setEditingId(null); },
    );
  }

  function startEdit(a: Alert) {
    setEditingId(a.id);
    setForm(alertToForm(a));
    setOutcome(null);
  }

  function onDelete(a: Alert) {
    // Deleting can't be undone, so ask first (the browser's built-in yes/no box).
    if (window.confirm(`Delete the alert ${a.origin} → ${a.destination}?`)) run(() => deleteAlert(a.id));
  }

  const update = (name: keyof AlertForm) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value });

  const fieldErrors = outcome?.kind === 'invalid' ? outcome.errors : {};

  return (
    // Drawn by App only when logged in; the API also refuses alert requests without a login (401).
    <div>
      <form className="form-grid" onSubmit={onSubmit} noValidate>
        {editingId !== null && <p className="editing-note">Editing an alert: change the fields, then Save changes.</p>}
        <Field label="From" error={fieldErrors.origin}>
          <AirportSelect airports={airports} value={form.origin} onChange={update('origin')} />
        </Field>
        <Field label="To" error={fieldErrors.destination}>
          <AirportSelect airports={airports} value={form.destination} onChange={update('destination')} />
        </Field>
        <Field label="Departing from" error={fieldErrors.departFrom}>
          <input type="date" value={form.departFrom} onChange={update('departFrom')} />
        </Field>
        <Field label="Departing until" error={fieldErrors.departTo}>
          <input type="date" value={form.departTo} onChange={update('departTo')} />
        </Field>
        <Field label="Passengers" error={fieldErrors.passengers}>
          <input type="number" min={1} max={9} value={form.passengers} onChange={update('passengers')} />
        </Field>
        <Field label="Max points" error={fieldErrors.maxPoints}>
          <input type="number" value={form.maxPoints} onChange={update('maxPoints')} placeholder="No limit" />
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
        <div className="form-actions">
          {fieldErrors.body && <span className="field-error">{fieldErrors.body}</span>}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Saving…' : editingId === null ? 'Create alert' : 'Save changes'}
          </button>
          {editingId !== null && (
            <button type="button" disabled={busy} onClick={() => { setEditingId(null); setForm(EMPTY); setOutcome(null); }}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="alerts-list">
        {outcome?.kind === 'invalid' && (
          <div className="banner error" role="alert">Some fields need fixing: see the messages in red above.</div>
        )}
        {outcome?.kind === 'failed' && <div className="banner error" role="alert">{outcome.message}</div>}

        {list.kind === 'loading' && <div className="skeleton"><div className="skeleton-row" /><div className="skeleton-row" /></div>}
        {list.kind === 'failed' && (
          <div className="banner error" role="alert">
            <span>{list.message}</span>
            <button className="small" onClick={reload}>Try again</button>
          </div>
        )}
        {list.kind === 'ok' && list.alerts.length === 0 && (
          <div className="empty-state">
            <span className="icon" aria-hidden="true">🔔</span>
            <strong>No alerts yet</strong>
            <span className="muted">Fill in the form above and press Create alert.</span>
          </div>
        )}
        {list.kind === 'ok' && list.alerts.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Route</th><th>Departing</th><th className="num">Passengers</th><th className="num">Max points</th>
                  <th>Cabin</th><th>Status</th><th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {list.alerts.map((a) => (
                  // key: the database id is unique and never changes, the ideal key.
                  <tr key={a.id} className={a.active ? '' : 'paused'}>
                    <td data-label="Route"><strong>{a.origin} → {a.destination}</strong></td>
                    <td data-label="Departing">{a.departFrom === a.departTo ? a.departFrom : `${a.departFrom} to ${a.departTo}`}</td>
                    <td data-label="Passengers" className="num">{a.passengers}</td>
                    <td data-label="Max points" className="num">{a.maxPoints === null ? 'No limit' : a.maxPoints.toLocaleString()}</td>
                    <td data-label="Cabin">
                      {a.cabin === null ? <span className="tag">Any</span> : <span className={`tag ${a.cabin}`}>{a.cabin.replace('_', ' ')}</span>}
                    </td>
                    <td data-label="Status"><span className={`tag ${a.active ? 'active' : 'paused'}`}>{a.active ? 'Active' : 'Paused'}</span></td>
                    <td data-label="Actions">
                      <div className="row-actions">
                        <button className={a.active ? 'small' : 'small primary resume'} disabled={busy}
                          onClick={() => run(() => setAlertActive(a.id, !a.active))}>
                          {a.active ? 'Pause' : 'Resume'}
                        </button>
                        <button className="small" disabled={busy} onClick={() => startEdit(a)}>Edit</button>
                        <button className="small danger" disabled={busy} onClick={() => onDelete(a)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
