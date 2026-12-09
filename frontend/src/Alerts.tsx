// Flight alerts of the logged-in user. This file owns the state and the requests; the drawing is in
// AlertForm (create OR edit) and AlertList (the table). After every change we fetch the list again,
// so the screen always shows what the database holds.
import { useEffect, useRef, useState } from 'react';
import {
  listAlerts, createAlert, updateAlert, setAlertActive, deleteAlert, alertToForm,
  type Alert, type AlertForm as AlertValues, type AlertListOutcome, type AlertOutcome,
} from './alertsApi.ts';
import { AlertForm } from './AlertForm.tsx';
import { AlertList } from './AlertList.tsx';
import type { Airport } from './airportsApi.ts';

// Starting values: a route and dates inside the fictional seed data.
const EMPTY: AlertValues = {
  origin: 'MNL', destination: 'SIN', departFrom: '2027-01-05', departTo: '2027-01-12',
  passengers: '1', maxPoints: '', cabin: '',
};

const routeOf = (a: { origin: string; destination: string }) =>
  `${a.origin.toUpperCase()} → ${a.destination.toUpperCase()}`;

// airports: the From/To dropdown list, loaded once by App (null = not loaded: plain inputs instead).
export function Alerts({ airports }: { airports: Airport[] | null }) {
  const [list, setList] = useState<AlertListOutcome | { kind: 'loading' }>({ kind: 'loading' });
  const [form, setForm] = useState<AlertValues>(EMPTY);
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

  function onSubmit() {
    run(
      () => (editingId === null ? createAlert(form) : updateAlert(editingId, form)),
      editingId === null ? `Alert created: ${routeOf(form)}.` : `Changes saved: ${routeOf(form)}.`,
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

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY);
    setOutcome(null);
  }

  function askDelete(a: Alert) {
    setNotice(null);
    setRefocusId(null);
    setConfirmingId(a.id);
  }

  function cancelDelete() {
    setRefocusId(confirmingId); // the row's normal buttons come back; the effect above focuses its Delete again
    setConfirmingId(null);
  }

  return (
    // Drawn by App only when logged in; the API also refuses alert requests without a login (401).
    <div>
      <AlertForm ref={formRef} form={form} airports={airports} editing={editingId !== null} busy={busy}
        errors={outcome?.kind === 'invalid' ? outcome.errors : {}}
        onChange={setForm} onSubmit={onSubmit} onCancelEdit={cancelEdit} />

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
          <AlertList alerts={list.alerts} busy={busy} confirmingId={confirmingId}
            onToggleActive={(a) => run(() => setAlertActive(a.id, !a.active), `Alert ${a.active ? 'paused' : 'resumed'}: ${routeOf(a)}.`)}
            onEdit={startEdit}
            onAskDelete={askDelete}
            onConfirmDelete={(a) => run(() => deleteAlert(a.id), `Alert deleted: ${routeOf(a)}.`)}
            onCancelDelete={cancelDelete} />
        )}
      </div>
    </div>
  );
}
