'use client';

import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';

type Result = {
  ref: string;
  title: string;
  status: string;
  statusLabel: string;
  submittedAt: string;
  shipBy: string | null;
  carrier: string | null;
  tracking: string | null;
  events: { at: string; label: string }[];
};

const fmt = (s: string) =>
  new Date(s).toLocaleString('en-US', {
    timeZone: 'America/Chicago',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

function Inner({ refLabel, placeholder }: { refLabel: string; placeholder: string }) {
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ref = String(fd.get('reference') ?? '').trim().toUpperCase();
    const email = String(fd.get('email') ?? '').trim();
    if (!ref || !email) {
      setErr('Enter both the reference and the email address.');
      return;
    }
    setBusy(true);
    setErr(null);
    setRes(null);
    try {
      const r = await fetch('/api/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref, email }),
      });
      const body = await r.json().catch(() => ({}));
      if (r.ok) setRes(body as Result);
      else setErr((body as { error?: string }).error ?? 'We could not find a request matching that reference and email.');
    } catch {
      setErr('Network error — please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <form className="form-card" onSubmit={onSubmit} noValidate>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="s-ref">{refLabel}</label>
            <input
              id="s-ref"
              name="reference"
              defaultValue={params.get('ref') ?? ''}
              placeholder={placeholder}
              autoCapitalize="characters"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="s-email">Email used to submit</label>
            <input id="s-email" name="email" type="email" autoComplete="email" placeholder="buyer@yourcompany.com" required />
          </div>
        </div>
        <p className="field-help">We only show the status for the exact reference and email pair you provide.</p>
        {err && (
          <p className="form-fail" role="alert">
            {err}
          </p>
        )}
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Checking…' : 'Check status'}
        </button>
      </form>
      {res && (
        <div className="card" role="status">
          <p className="kicker">{res.title}</p>
          <h3>
            {res.ref} · <span className="pill pill-ok">{res.statusLabel}</span>
          </h3>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr>
                  <td>Submitted</td>
                  <td>{fmt(res.submittedAt)} Central</td>
                </tr>
                {res.shipBy && (
                  <tr>
                    <td>Ship-by target</td>
                    <td>{fmt(res.shipBy)} Central</td>
                  </tr>
                )}
                {res.tracking && (
                  <tr>
                    <td>Tracking</td>
                    <td>
                      {res.carrier ? `${res.carrier} · ` : ''}
                      {res.tracking}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <ol className="history">
            {res.events.map((ev) => (
              <li key={ev.at + ev.label}>
                <span className="muted">{fmt(ev.at)}</span> — {ev.label}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export function StatusLookup(props: { refLabel?: string; placeholder?: string }) {
  return (
    <Suspense fallback={<div className="form-card" />}>
      <Inner refLabel={props.refLabel ?? 'Reference'} placeholder={props.placeholder ?? 'RFQ-ABC123'} />
    </Suspense>
  );
}
