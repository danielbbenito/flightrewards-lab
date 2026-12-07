// Flight alerts: a form that creates OR edits, and the list with Pause/Resume, Edit, Delete.
// After every change we fetch the list again, so the screen always shows what the database holds.
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  listAlerts, createAlert, updateAlert, setAlertActive, deleteAlert, alertToForm,
  type Alert, type AlertForm, type AlertListOutcome, type AlertOutcome,
} from './alertsApi.ts';

// Starting values: a route and dates inside the fictional seed data.
const EMPTY: AlertForm = {
  origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-12',
  passengers: '1', maxPoints: '', cabin: '',
};

export function Alerts() {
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
  const errorFor = (name: string) =>
    fieldErrors[name] && <span style={{ color: 'crimson' }}> {name} {fieldErrors[name]}</span>;

  return (
    <section style={{ marginTop: '2.5rem', borderTop: '1px solid #ccc', paddingTop: '1rem' }}>
      <h2>Flight alerts</h2>
      {/* DEMO USER: say so on screen. There is no login yet; this is not security. */}
      <p style={{ background: '#fff4d6', padding: '0.5rem' }}>
        Demo user: no login yet. Everyone using this app shares these alerts (a teaching shortcut, not security).
      </p>

      <form onSubmit={onSubmit} noValidate style={{ display: 'grid', gap: '0.5rem', maxWidth: 420 }}>
        <label>From <input value={form.origin} onChange={update('origin')} />{errorFor('origin')}</label>
        <label>To <input value={form.destination} onChange={update('destination')} />{errorFor('destination')}</label>
        <label>Departing from <input type="date" value={form.departFrom} onChange={update('departFrom')} />{errorFor('departFrom')}</label>
        <label>Departing until <input type="date" value={form.departTo} onChange={update('departTo')} />{errorFor('departTo')}</label>
        <label>Passengers <input type="number" value={form.passengers} onChange={update('passengers')} />{errorFor('passengers')}</label>
        <label>Max points <input type="number" value={form.maxPoints} onChange={update('maxPoints')} />{errorFor('maxPoints')}</label>
        <label>Cabin{' '}
          <select value={form.cabin} onChange={update('cabin')}>
            <option value="">Any</option>
            <option value="economy">Economy</option>
            <option value="premium_economy">Premium economy</option>
            <option value="business">Business</option>
            <option value="first">First</option>
          </select>{errorFor('cabin')}
        </label>
        {errorFor('body')}
        <div>
          <button type="submit" disabled={busy}>{editingId === null ? 'Create alert' : 'Save changes'}</button>{' '}
          {editingId !== null && (
            <button type="button" disabled={busy} onClick={() => { setEditingId(null); setForm(EMPTY); setOutcome(null); }}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {outcome?.kind === 'invalid' && <p style={{ color: 'crimson' }}>Please fix the fields marked above.</p>}
      {outcome?.kind === 'failed' && <p style={{ color: 'crimson' }}>❌ {outcome.message}</p>}

      <div style={{ marginTop: '1rem' }}>
        {list.kind === 'loading' && <p>Loading alerts…</p>}
        {list.kind === 'failed' && <p style={{ color: 'crimson' }}>❌ {list.message}</p>}
        {list.kind === 'ok' && list.alerts.length === 0 && <p>No alerts yet. Create one above.</p>}
        {list.kind === 'ok' && list.alerts.length > 0 && (
          <table cellPadding={6} style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr><th>Route</th><th>Departing</th><th>Passengers</th><th>Max points</th><th>Cabin</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {list.alerts.map((a) => (
                // key: the database id is unique and never changes, the ideal key.
                <tr key={a.id} style={{ opacity: a.active ? 1 : 0.5 }}>
                  <td>{a.origin} → {a.destination}</td>
                  <td>{a.departFrom === a.departTo ? a.departFrom : `${a.departFrom} to ${a.departTo}`}</td>
                  <td>{a.passengers}</td>
                  <td>{a.maxPoints === null ? 'any' : a.maxPoints.toLocaleString()}</td>
                  <td>{a.cabin === null ? 'any' : a.cabin.replace('_', ' ')}</td>
                  <td>{a.active ? 'Active' : 'Paused'}</td>
                  <td>
                    <button disabled={busy} onClick={() => run(() => setAlertActive(a.id, !a.active))}>
                      {a.active ? 'Pause' : 'Resume'}
                    </button>{' '}
                    <button disabled={busy} onClick={() => startEdit(a)}>Edit</button>{' '}
                    <button disabled={busy} onClick={() => onDelete(a)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
