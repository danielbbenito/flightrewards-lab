// The alerts table: one row per alert, with Pause/Resume, Edit and Delete.
// Delete first turns the row's buttons into "Delete this alert? Yes, delete / Cancel".
// It only draws and reports clicks; Alerts does the requests and moves keyboard focus.
import type { KeyboardEvent } from 'react';
import type { Alert } from './alertsApi.ts';

type Props = {
  alerts: Alert[];
  busy: boolean;
  confirmingId: number | null;          // the row showing the delete question (null = none)
  onToggleActive: (a: Alert) => void;   // Pause or Resume
  onEdit: (a: Alert) => void;
  onAskDelete: (a: Alert) => void;      // Delete pressed: show the question
  onConfirmDelete: (a: Alert) => void;  // Yes, delete
  onCancelDelete: () => void;           // Cancel or Escape
};

export function AlertList({ alerts, busy, confirmingId, onToggleActive, onEdit, onAskDelete, onConfirmDelete, onCancelDelete }: Props) {
  // Escape inside a row's "Delete this alert?" question = Cancel.
  function onConfirmKey(e: KeyboardEvent) {
    if (e.key === 'Escape') onCancelDelete();
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Route</th><th>Departing</th><th className="num">Passengers</th><th className="num">Max points</th>
            <th>Cabin</th><th>Status</th><th><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((a) => {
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
                    // Deleting can't be undone, so the row asks first. Alerts focuses Cancel; Escape also cancels.
                    // Different keys on the two groups: React swaps them whole instead of reusing
                    // "Yes, delete" as "Edit" (which briefly faded from red).
                    <div key="confirm" className="row-actions confirm" role="group" aria-label={`Delete ${route}?`} onKeyDown={onConfirmKey}>
                      {/* Short on purpose (fits one line); the group's aria-label gives screen readers the route. */}
                      <span className="confirm-text">Delete?</span>
                      <button className="small danger-solid" disabled={busy} onClick={() => onConfirmDelete(a)}>Yes, delete</button>
                      <button className="small cancel" disabled={busy} onClick={onCancelDelete}>Cancel</button>
                    </div>
                  ) : (
                    // aria-label: "Edit MNL → SIN" instead of five identical "Edit" buttons for a screen reader.
                    <div key="actions" className="row-actions">
                      <button className={a.active ? 'small' : 'small primary resume'} disabled={busy}
                        aria-label={`${a.active ? 'Pause' : 'Resume'} ${route}`} onClick={() => onToggleActive(a)}>
                        {a.active ? 'Pause' : 'Resume'}
                      </button>
                      <button className="small" disabled={busy} aria-label={`Edit ${route}`} onClick={() => onEdit(a)}>Edit</button>
                      <button className="small danger" disabled={busy} aria-label={`Delete ${route}`}
                        data-delete={a.id} onClick={() => onAskDelete(a)}>Delete</button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
