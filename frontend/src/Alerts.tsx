// Flight alerts of the logged-in user: a form that creates OR edits, and the list with Pause/Resume, Edit, Delete.
// After every change we fetch the list again, so the screen always shows what the database holds.
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  listAlerts, createAlert, updateAlert, setAlertActive, deleteAlert, alertToForm,
  type Alert, type AlertForm, type AlertListOutcome, type AlertOutcome,
} from './alertsApi.ts';
import { Field, AirportSelect } from './Field.tsx';
import { destinationsFor, keepDestination, type Airport } from './airportsApi.ts';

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
  const [notice, setNotice] = useState<string | null>(null);        // green "done" message after a change
  const [confirmingId, setConfirmingId] = useState<number | null>(null); // row asking "Delete this alert?"
  const [refocusId, setRefocusId] = useState<number | null>(null);       // after Cancel: focus that row's Delete
  const formRef = useRef<HTMLFormElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  async function reload() {
    setList(await listAlerts());
  }

  // useEffect (React): run this AFTER the component is first drawn. The empty [] means "only once",
  // like Unity's Start(). It is where loading data for a screen begins.
  useEffect(() => { reload(); }, []);

  // Keyboard focus, after each redraw: Edit -> the form's first field; a 400 -> the first wrong field;
  // a change that removed the focused button (e.g. Delete took its row away) -> the green message.
  useEffect(() => {
    if (editingId !== null) formRef.current?.querySelector<HTMLElement>('select, input')?.focus();
  }, [editingId]);
  useEffect(() => {
    if (outcome?.kind === 'invalid') formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [outcome]);
  useEffect(() => {
    if (notice && document.activeElement === document.body) noticeRef.current?.focus();
  }, [notice, list]);
  // Delete's question opened -> focus its Cancel (the safe choice); question cancelled -> back to that row's Delete.
  useEffect(() => {
    if (confirmingId !== null) listRef.current?.querySelector<HTMLElement>('.confirm .cancel')?.focus();
    else if (refocusId !== null) listRef.current?.querySelector<HTMLElement>(`[data-delete="${refocusId}"]`)?.focus();
  }, [confirmingId, refocusId]);

  // Runs one change (create/update/pause/delete), then refreshes the list from the API.
  // done: the message shown if it worked.
  async function run(action: () => Promise<AlertOutcome>, done: string, afterOk?: () => void) {
    setBusy(true);
    setNotice(null);
    setConfirmingId(null);
    setRefocusId(null);
    const result = await action();
    setBusy(false);
    setOutcome(result);
    if (result.kind === 'ok') { afterOk?.(); setNotice(done); } // ?.() = call it only if it was given
    if (result.kind !== 'invalid') await reload(); // ok: show the change; 404: show that it's gone
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const route = `${form.origin.toUpperCase()} → ${form.destination.toUpperCase()}`;
    run(
      () => (editingId === null ? createAlert(form) : updateAlert(editingId, form)),
      editingId === null ? `Alert created: ${route}.` : `Changes saved: ${route}.`,
      () => { setForm(EMPTY); setEditingId(null); },
    );
  }

  function startEdit(a: Alert) {
    setEditingId(a.id);
    setForm(alertToForm(a));
    setOutcome(null);
    setNotice(null);
    setConfirmingId(null);
  }

  // Escape inside a row's "Delete this alert?" question = Cancel.
  function onConfirmKey(e: KeyboardEvent) {
    if (e.key === 'Escape') cancelDelete();
  }

  function cancelDelete() {
    setRefocusId(confirmingId); // the row's normal buttons come back; the effect above focuses its Delete again
    setConfirmingId(null);
  }

  const update = (name: keyof AlertForm) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value });

  // From changed: To only offers airports with flights from it, so a To that no longer fits is cleared.
  function onOrigin(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const origin = e.target.value;
    setForm({ ...form, origin, destination: airports ? keepDestination(airports, origin, form.destination) : form.destination });
  }

  const fieldErrors = outcome?.kind === 'invalid' ? outcome.errors : {};

  return (
    // Drawn by App only when logged in; the API also refuses alert requests without a login (401).
    <div>
      <form ref={formRef} className="form-grid" onSubmit={onSubmit} noValidate>
        {editingId !== null && <p className="editing-note">Editing an alert: change the fields, then Save changes.</p>}
        <Field label="From" error={fieldErrors.origin}>
          <AirportSelect airports={airports} value={form.origin} onChange={onOrigin} />
        </Field>
        <Field label="To" error={fieldErrors.destination}>
          <AirportSelect airports={airports && destinationsFor(airports, form.origin)}
            value={form.destination} onChange={update('destination')} />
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

      <div ref={listRef} className="alerts-list">
        {/* role="status": screen readers read out new text here politely (after what they're saying).
            The box is always there, only its content changes: that is what makes the announcement reliable. */}
        <div role="status">
          {notice && <div ref={noticeRef} tabIndex={-1} className="banner success"><span aria-hidden="true">✓</span> {notice}</div>}
        </div>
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
                {list.alerts.map((a) => {
                  const route = `${a.origin} → ${a.destination}`;
                  return (
                    // key: the database id is unique and never changes, the ideal key.
                    <tr key={a.id} className={a.active ? '' : 'paused'}>
                      <td data-label="Route"><strong>{route}</strong></td>
                      <td data-label="Departing">{a.departFrom === a.departTo ? a.departFrom : `${a.departFrom} to ${a.departTo}`}</td>
                      <td data-label="Passengers" className="num">{a.passengers}</td>
                      <td data-label="Max points" className="num">{a.maxPoints === null ? 'No limit' : a.maxPoints.toLocaleString()}</td>
                      <td data-label="Cabin">
                        {a.cabin === null ? <span className="tag">Any</span> : <span className={`tag ${a.cabin}`}>{a.cabin.replace('_', ' ')}</span>}
                      </td>
                      <td data-label="Status"><span className={`tag ${a.active ? 'active' : 'paused'}`}>{a.active ? 'Active' : 'Paused'}</span></td>
                      <td data-label="Actions">
                        {confirmingId === a.id ? (
                          // Deleting can't be undone, so the row asks first. Focus goes to Cancel (effect above);
                          // Escape also cancels.
                          <div className="row-actions confirm" role="group" aria-label={`Delete ${route}?`} onKeyDown={onConfirmKey}>
                            <span className="confirm-text">Delete this alert?</span>
                            <button className="small danger-solid" disabled={busy}
                              onClick={() => run(() => deleteAlert(a.id), `Alert deleted: ${route}.`)}>Yes, delete</button>
                            <button className="small cancel" disabled={busy} onClick={cancelDelete}>Cancel</button>
                          </div>
                        ) : (
                          // aria-label: "Edit MNL → SIN" instead of five identical "Edit" buttons for a screen reader.
                          <div className="row-actions">
                            <button className={a.active ? 'small' : 'small primary resume'} disabled={busy}
                              aria-label={`${a.active ? 'Pause' : 'Resume'} ${route}`}
                              onClick={() => run(() => setAlertActive(a.id, !a.active), `Alert ${a.active ? 'paused' : 'resumed'}: ${route}.`)}>
                              {a.active ? 'Pause' : 'Resume'}
                            </button>
                            <button className="small" disabled={busy} aria-label={`Edit ${route}`} onClick={() => startEdit(a)}>Edit</button>
                            <button className="small danger" disabled={busy} aria-label={`Delete ${route}`}
                              data-delete={a.id}
                              onClick={() => { setNotice(null); setRefocusId(null); setConfirmingId(a.id); }}>Delete</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
