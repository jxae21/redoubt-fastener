import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/auth';
import { hasDb, listSubmissions, STATUS_LABEL, type Status } from '@/lib/db';
import { emailConfigured } from '@/lib/email';
import { FORMS } from '@/lib/forms';
import { fmtDate } from '@/lib/submissions';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const TYPES = [
  ['open', 'Open'],
  ['sample', 'Samples'],
  ['quote', 'Quotes'],
  ['supplier', 'Suppliers'],
  ['investor', 'Investors'],
  ['inquiry', 'Messages'],
  ['all', 'All'],
];

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const admin = await currentAdmin();
  if (!admin) redirect('/admin/login');
  const { view = 'open' } = await searchParams;
  if (!hasDb()) return <main className="section container">Database not configured.</main>;
  const rows = await listSubmissions(view === 'open' ? { open: true } : { type: view });
  const now = Date.now();
  return (
    <main id="main" className="section">
      <div className="container stack">
        <div className="admin-head">
          <div>
            <p className="kicker">Fulfilment queue</p>
            <h1>Requests</h1>
          </div>
          <form action="/api/admin/logout" method="post">
            <span className="muted">{admin} · </span>
            <button className="link-btn" type="submit">
              Sign out
            </button>
          </form>
        </div>
        {!emailConfigured() && (
          <p className="form-fail">Email is not configured (RESEND_API_KEY) — customers are not getting confirmations.</p>
        )}
        <nav className="chips" aria-label="Filter">
          {TYPES.map(([v, l]) => (
            <Link key={v} href={`/admin?view=${v}`} className={`chip ${v === view ? 'is-active' : ''}`}>
              {l}
            </Link>
          ))}
        </nav>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Type</th>
                <th>From</th>
                <th>Status</th>
                <th>Ship by</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    Nothing here.
                  </td>
                </tr>
              )}
              {rows.map((r) => {
                const open = !['shipped', 'delivered', 'closed', 'declined'].includes(r.status);
                const late = r.ship_by && open && new Date(r.ship_by).getTime() < now;
                const soon = r.ship_by && open && !late && new Date(r.ship_by).getTime() < now + 86400000;
                return (
                  <tr key={r.ref} className={late ? 'row-late' : soon ? 'row-soon' : ''}>
                    <td>
                      <Link href={`/admin/${r.ref}`}>{r.ref}</Link>
                    </td>
                    <td>{FORMS[r.kind]?.title ?? r.kind}</td>
                    <td>
                      {r.name ?? r.email}
                      {r.org ? <span className="muted"> · {r.org}</span> : null}
                    </td>
                    <td>{STATUS_LABEL[r.status as Status] ?? r.status}</td>
                    <td>{r.ship_by ? `${fmtDate(r.ship_by)}${late ? ' · LATE' : ''}` : '—'}</td>
                    <td>{fmtDate(r.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
