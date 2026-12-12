'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';

const STATUSES: [string, string][] = [
  ['received', 'Received'],
  ['in_review', 'In review'],
  ['quoted', 'Quote sent'],
  ['approved', 'Approved'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered'],
  ['closed', 'Closed'],
  ['declined', 'Declined'],
];
const CARRIERS = ['UPS', 'FedEx', 'USPS', 'DHL', 'Other'];

export function UpdateForm(props: {
  refId: string;
  type: string;
  status: string;
  carrier: string | null;
  tracking: string | null;
  notes: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/admin/submissions/${encodeURIComponent(props.refId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: fd.get('status'),
        carrier: fd.get('carrier') ?? undefined,
        tracking: fd.get('tracking') ?? undefined,
        internalNotes: fd.get('internalNotes'),
        notify: fd.get('notify') === 'on',
      }),
    }).catch(() => null);
    setBusy(false);
    if (!res) return setErr('Network error.');
    const body = (await res.json().catch(() => ({}))) as { emailed?: boolean; error?: string; errors?: Record<string, string> };
    if (!res.ok) return setErr(body.error ?? Object.values(body.errors ?? {})[0] ?? 'Update failed.');
    setMsg(body.emailed ? 'Saved — customer emailed.' : 'Saved.');
    router.refresh();
  }

  return (
    <form className="form-card" onSubmit={onSubmit}>
      <div className="field-grid">
        <div className="field">
          <label htmlFor="u-status">Status</label>
          <select id="u-status" name="status" defaultValue={props.status}>
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        {props.type === 'sample' && (
          <>
            <div className="field">
              <label htmlFor="u-carrier">Carrier</label>
              <select id="u-carrier" name="carrier" defaultValue={props.carrier ?? ''}>
                <option value="">—</option>
                {CARRIERS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="u-tracking">Tracking number</label>
              <input id="u-tracking" name="tracking" defaultValue={props.tracking ?? ''} />
            </div>
          </>
        )}
        <div className="field field-full">
          <label htmlFor="u-notes">Internal notes (never shown to the customer)</label>
          <textarea id="u-notes" name="internalNotes" rows={3} defaultValue={props.notes ?? ''} />
        </div>
      </div>
      <label className="check">
        <input type="checkbox" name="notify" defaultChecked /> Email the customer when the status changes
      </label>
      {err && <p className="form-fail">{err}</p>}
      {msg && <p className="note">{msg}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}
