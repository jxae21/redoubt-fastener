import 'server-only';
import { neon } from '@neondatabase/serverless';

// Postgres (Neon) — DATABASE_URL is injected by the Vercel ↔ Neon integration.
// Tables are created on first use so a fresh database needs no migration step.

export type Status =
  | 'received'
  | 'in_review'
  | 'quoted'
  | 'approved'
  | 'shipped'
  | 'delivered'
  | 'closed'
  | 'declined';

export const STATUS_LABEL: Record<Status, string> = {
  received: 'Received',
  in_review: 'In review',
  quoted: 'Quote sent',
  approved: 'Approved',
  shipped: 'Shipped',
  delivered: 'Delivered',
  closed: 'Closed',
  declined: 'Declined',
};

export type Submission = {
  id: number;
  ref: string;
  kind: string;
  type: string;
  email: string;
  name: string | null;
  org: string | null;
  data: Record<string, string | number>;
  status: Status;
  ship_by: string | null;
  carrier: string | null;
  tracking: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type SubmissionEvent = { at: string; action: string; detail: string | null };

let ready: Promise<void> | null = null;

export function hasDb(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

export function sql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return neon(url);
}

async function ensureSchema(): Promise<void> {
  const q = sql();
  await q`CREATE TABLE IF NOT EXISTS submissions (
    id SERIAL PRIMARY KEY,
    ref TEXT UNIQUE NOT NULL,
    kind TEXT NOT NULL,
    type TEXT NOT NULL,
    email TEXT NOT NULL,
    name TEXT,
    org TEXT,
    data JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'received',
    ship_by TIMESTAMPTZ,
    carrier TEXT,
    tracking TEXT,
    internal_notes TEXT,
    ip_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await q`CREATE INDEX IF NOT EXISTS submissions_created_idx ON submissions (created_at DESC)`;
  await q`CREATE INDEX IF NOT EXISTS submissions_iphash_idx ON submissions (ip_hash, created_at)`;
  await q`CREATE TABLE IF NOT EXISTS submission_events (
    id SERIAL PRIMARY KEY,
    ref TEXT NOT NULL,
    at TIMESTAMPTZ NOT NULL DEFAULT now(),
    action TEXT NOT NULL,
    detail TEXT
  )`;
  await q`CREATE INDEX IF NOT EXISTS submission_events_ref_idx ON submission_events (ref, at)`;
}

export async function db() {
  if (!ready) ready = ensureSchema().catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
  return sql();
}

export async function addEvent(ref: string, action: string, detail?: string | null): Promise<void> {
  const q = await db();
  await q`INSERT INTO submission_events (ref, action, detail) VALUES (${ref}, ${action}, ${detail ?? null})`;
}

export async function recentCountForIp(ipHash: string, minutes: number): Promise<number> {
  const q = await db();
  const rows = (await q`SELECT count(*)::int AS n FROM submissions
    WHERE ip_hash = ${ipHash} AND created_at > now() - make_interval(mins => ${minutes})`) as { n: number }[];
  return rows[0]?.n ?? 0;
}

export async function insertSubmission(s: {
  ref: string;
  kind: string;
  type: string;
  email: string;
  name: string | null;
  org: string | null;
  data: Record<string, string | number>;
  shipBy: Date | null;
  ipHash: string;
}): Promise<void> {
  const q = await db();
  await q`INSERT INTO submissions (ref, kind, type, email, name, org, data, ship_by, ip_hash)
    VALUES (${s.ref}, ${s.kind}, ${s.type}, ${s.email}, ${s.name}, ${s.org}, ${JSON.stringify(s.data)}::jsonb,
            ${s.shipBy ? s.shipBy.toISOString() : null}, ${s.ipHash})`;
  await addEvent(s.ref, 'received', null);
}

export async function getByRef(ref: string): Promise<Submission | null> {
  const q = await db();
  const rows = (await q`SELECT * FROM submissions WHERE ref = ${ref}`) as Submission[];
  return rows[0] ?? null;
}

export async function getEvents(ref: string): Promise<SubmissionEvent[]> {
  const q = await db();
  return (await q`SELECT at, action, detail FROM submission_events WHERE ref = ${ref} ORDER BY at ASC`) as SubmissionEvent[];
}

export async function listSubmissions(filter: { type?: string; open?: boolean }): Promise<Submission[]> {
  const q = await db();
  const type = filter.type && filter.type !== 'all' ? filter.type : null;
  const open = filter.open ?? false;
  return (await q`SELECT * FROM submissions
    WHERE (${type}::text IS NULL OR type = ${type})
      AND (${open} = false OR status NOT IN ('shipped','delivered','closed','declined'))
    ORDER BY
      CASE WHEN type = 'sample' AND status NOT IN ('shipped','delivered','closed','declined') THEN 0 ELSE 1 END,
      ship_by ASC NULLS LAST,
      created_at DESC
    LIMIT 500`) as Submission[];
}

export async function updateSubmission(
  ref: string,
  patch: { status?: Status; carrier?: string | null; tracking?: string | null; internalNotes?: string | null },
): Promise<Submission | null> {
  const q = await db();
  const rows = (await q`UPDATE submissions SET
      status = COALESCE(${patch.status ?? null}, status),
      carrier = CASE WHEN ${patch.carrier !== undefined} THEN ${patch.carrier ?? null} ELSE carrier END,
      tracking = CASE WHEN ${patch.tracking !== undefined} THEN ${patch.tracking ?? null} ELSE tracking END,
      internal_notes = CASE WHEN ${patch.internalNotes !== undefined} THEN ${patch.internalNotes ?? null} ELSE internal_notes END,
      updated_at = now()
    WHERE ref = ${ref} RETURNING *`) as Submission[];
  return rows[0] ?? null;
}

export async function overdueSamples(): Promise<Submission[]> {
  const q = await db();
  return (await q`SELECT * FROM submissions WHERE type = 'sample'
    AND status NOT IN ('shipped','delivered','closed','declined')
    AND ship_by < now() + interval '1 day'
    ORDER BY ship_by ASC`) as Submission[];
}
