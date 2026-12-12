import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { UpdateForm } from '@/components/admin/UpdateForm';
import { currentAdmin } from '@/lib/auth';
import { getByRef, getEvents, STATUS_LABEL, type Status } from '@/lib/db';
import { allFields, FORMS } from '@/lib/forms';
import { fmtDate } from '@/lib/submissions';

export const metadata: Metadata = { title: 'Request', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminDetail({ params }: { params: Promise<{ ref: string }> }) {
  const admin = await currentAdmin();
  const { ref } = await params;
  if (!admin) redirect('/admin/login');
  const s = await getByRef(ref);
  if (!s) notFound();
  const events = await getEvents(ref);
  const def = FORMS[s.kind];
  const fields = def ? allFields(def) : [];
  return (
    <main id="main" className="section">
      <div className="container stack">
        <p>
          <Link href="/admin">← Queue</Link>
        </p>
        <p className="kicker">{def?.title ?? s.kind}</p>
        <h1>
          {s.ref} · {STATUS_LABEL[s.status as Status] ?? s.status}
        </h1>
        {s.ship_by && (
          <p className="note">
            Ship by <strong>{fmtDate(s.ship_by)} Central</strong>
          </p>
        )}
        <div className="split">
          <div className="card">
            <h3>Request</h3>
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <td>Email</td>
                    <td>
                      <a href={`mailto:${s.email}?subject=${encodeURIComponent(`Re: ${s.ref}`)}`}>{s.email}</a>
                    </td>
                  </tr>
                  {fields
                    .filter((f) => s.data[f.name] !== undefined && f.name !== def?.emailField)
                    .map((f) => (
                      <tr key={f.name}>
                        <td>{f.label.replace(/ \(optional\)$/, '')}</td>
                        <td style={{ whiteSpace: 'pre-wrap' }}>{String(s.data[f.name])}</td>
                      </tr>
                    ))}
                  <tr>
                    <td>Received</td>
                    <td>{fmtDate(s.created_at)} Central</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <h3>History</h3>
            <ol className="history">
              {events.map((e) => (
                <li key={e.at + e.action}>
                  <span className="muted">{fmtDate(e.at)}</span> — {e.action}
                  {e.detail ? <span className="muted"> ({e.detail})</span> : null}
                </li>
              ))}
            </ol>
          </div>
          <UpdateForm
            refId={s.ref}
            type={s.type}
            status={s.status}
            carrier={s.carrier}
            tracking={s.tracking}
            notes={s.internal_notes}
          />
        </div>
      </div>
    </main>
  );
}
