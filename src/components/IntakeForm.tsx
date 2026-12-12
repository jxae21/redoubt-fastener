'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { allFields, type Field, FORMS, validate } from '@/lib/forms';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const PATH_PARAM: Record<string, string> = {
  spot: 'Spot',
  bpo: 'Blanket Purchase Order',
  lta: 'Long-Term Agreement',
};

function FieldInput({ f, error, defaultValue }: { f: Field; error?: string; defaultValue?: string }) {
  const id = `f-${f.name}`;
  const common = {
    id,
    name: f.name,
    required: f.required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-err` : f.help ? `${id}-help` : undefined,
    defaultValue: defaultValue ?? f.defaultValue,
  };
  return (
    <div className={`field ${f.width === 'full' || f.type === 'textarea' ? 'field-full' : ''}`}>
      <label htmlFor={id}>
        {f.label}
        {f.required && <span className="req" aria-hidden> *</span>}
      </label>
      {f.type === 'textarea' ? (
        <textarea {...common} rows={4} placeholder={f.placeholder} maxLength={f.maxLength} />
      ) : f.type === 'select' ? (
        <select {...common} defaultValue={common.defaultValue ?? ''}>
          <option value="" disabled={f.required}>
            {f.required ? 'Select…' : '—'}
          </option>
          {f.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...common}
          type={f.type}
          placeholder={f.placeholder}
          maxLength={f.maxLength}
          min={f.type === 'number' ? f.min : f.type === 'date' ? new Date().toISOString().slice(0, 10) : undefined}
          max={f.max}
          step={f.type === 'number' ? 1 : undefined}
          inputMode={f.type === 'number' ? 'numeric' : undefined}
          autoComplete={f.type === 'email' ? 'email' : f.name === 'name' ? 'name' : undefined}
        />
      )}
      {error ? (
        <p className="field-error" id={`${id}-err`}>
          {error}
        </p>
      ) : f.help ? (
        <p className="field-help" id={`${id}-help`}>
          {f.help}
        </p>
      ) : null}
    </div>
  );
}

function Inner({ kind }: { kind: string }) {
  const def = FORMS[kind];
  const params = useSearchParams();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [done, setDone] = useState<{ ref: string; shipBy: string | null } | null>(null);

  if (!def) return null;

  const prefill: Record<string, string> = {};
  const p = params.get('path');
  if (p && PATH_PARAM[p]) prefill.path = PATH_PARAM[p];
  const part = params.get('part');
  if (part && kind === 'rfq') prefill.partNumber = part.slice(0, 200);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFail(null);
    const fd = new FormData(e.currentTarget);
    const input: Record<string, string> = {};
    for (const [k, v] of fd.entries()) if (typeof v === 'string') input[k] = v;
    const local = validate(def, input);
    if (!local.ok) {
      setErrors(local.errors);
      const first = Object.keys(local.errors)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, ...input }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ref?: string;
        shipBy?: string | null;
        errors?: Record<string, string>;
        error?: string;
      };
      if (res.ok && body.ref) {
        setDone({ ref: body.ref, shipBy: body.shipBy ?? null });
        window.gtag?.('event', 'generate_lead', { form_kind: kind, lead_type: def.type });
        if (def.type === 'sample') window.gtag?.('event', 'sample_request', { form_kind: kind });
        if (def.type === 'quote') window.gtag?.('event', 'quote_request', { form_kind: kind });
        return;
      }
      if (body.errors) setErrors(body.errors);
      setFail(body.error ?? 'Something went wrong. Please check the highlighted fields and try again.');
    } catch {
      setFail('Network error — your request was not sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="form-card form-done" role="status">
        <p className="kicker">Request received</p>
        <h3>Thanks — your reference is {done.ref}</h3>
        <p>
          A confirmation email is on its way.
          {done.shipBy
            ? ` Ship-by target: ${new Date(done.shipBy).toLocaleString('en-US', {
                timeZone: 'America/Chicago',
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
              })} Central — tracking is emailed as soon as it ships.`
            : ' We reply within one business day.'}
        </p>
        <p>
          <Link className="btn btn-outline" href={`/status?ref=${encodeURIComponent(done.ref)}`}>
            Check status
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form className="form-card" onSubmit={onSubmit} noValidate>
      <p className="kicker">{def.title}</p>
      <p className="muted">{def.intro}</p>
      {def.groups.map((g) => (
        <fieldset key={g.label}>
          <legend>{g.label}</legend>
          <div className="field-grid">
            {g.fields.map((f) => (
              <FieldInput key={f.name} f={f} error={errors[f.name]} defaultValue={prefill[f.name]} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="hp" aria-hidden>
        <label htmlFor={`hp-${kind}`}>Website</label>
        <input id={`hp-${kind}`} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <details className="after">
        <summary>What happens after you submit?</summary>
        <ul>
          {def.afterSubmit.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </details>
      {fail && (
        <p className="form-fail" role="alert">
          {fail}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Sending…' : def.submitLabel}
      </button>
      <p className="field-help">
        Submitting opens a conversation; it does not commit you to an order. See our <Link href="/privacy">privacy policy</Link>.
      </p>
    </form>
  );
}

export function IntakeForm({ kind }: { kind: string }) {
  return (
    <Suspense fallback={<div className="form-card" />}>
      <Inner kind={kind} />
    </Suspense>
  );
}

export const _fields = allFields; // re-export for tests
