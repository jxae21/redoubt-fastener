import 'server-only';
import { randomBytes } from 'node:crypto';
import { BlobNotFoundError, get, list, put } from '@vercel/blob';

// Storage: a PRIVATE Vercel Blob store connected to the project (Vercel injects
// BLOB_READ_WRITE_TOKEN / BLOB_STORE_ID). Every request is one JSON document at
// submissions/<REF>.json holding the record and its history. Private blobs
// require authentication for every read, so nothing here is publicly reachable.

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

export const CLOSED: Status[] = ['shipped', 'delivered', 'closed', 'declined'];

export type SubmissionEvent = { at: string; action: string; detail: string | null };

export type Submission = {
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
  ip_hash: string;
  created_at: string;
  updated_at: string;
  events: SubmissionEvent[];
};

export function hasDb(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

const path = (ref: string) => `submissions/${ref}.json`;

async function readJson<T>(pathname: string): Promise<T | null> {
  try {
    const r = await get(pathname, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return JSON.parse(await new Response(r.stream).text()) as T;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    throw e;
  }
}

async function writeJson(pathname: string, value: unknown, overwrite: boolean): Promise<void> {
  await put(pathname, JSON.stringify(value), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: overwrite,
    cacheControlMaxAge: 60,
  });
}

/** A stable random signing secret kept in the store itself (created once). */
let secretCache: string | null = null;
export async function storeSecret(): Promise<string> {
  if (secretCache) return secretCache;
  const existing = await readJson<{ secret: string }>('config/auth-secret.json');
  if (existing?.secret) return (secretCache = existing.secret);
  const secret = randomBytes(32).toString('hex');
  try {
    await writeJson('config/auth-secret.json', { secret }, false);
    secretCache = secret;
  } catch {
    // Another request created it first — use theirs.
    const again = await readJson<{ secret: string }>('config/auth-secret.json');
    if (!again?.secret) throw new Error('Could not establish signing secret');
    secretCache = again.secret;
  }
  return secretCache;
}

export async function getByRef(ref: string): Promise<Submission | null> {
  if (!/^[A-Z]{3}-[A-Z0-9]{6}$/.test(ref)) return null;
  return readJson<Submission>(path(ref));
}

export async function getEvents(ref: string): Promise<SubmissionEvent[]> {
  return (await getByRef(ref))?.events ?? [];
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
  const now = new Date().toISOString();
  const rec: Submission = {
    ref: s.ref,
    kind: s.kind,
    type: s.type,
    email: s.email,
    name: s.name,
    org: s.org,
    data: s.data,
    status: 'received',
    ship_by: s.shipBy ? s.shipBy.toISOString() : null,
    carrier: null,
    tracking: null,
    internal_notes: null,
    ip_hash: s.ipHash,
    created_at: now,
    updated_at: now,
    events: [{ at: now, action: 'received', detail: null }],
  };
  await writeJson(path(s.ref), rec, false);
  // Tiny marker used only for rate limiting by network.
  await put(`rate/${s.ipHash}/${Date.now()}`, '1', { access: 'private', addRandomSuffix: true });
}

export async function recentCountForIp(ipHash: string, minutes: number): Promise<number> {
  const cutoff = Date.now() - minutes * 60_000;
  const { blobs } = await list({ prefix: `rate/${ipHash}/`, limit: 100 });
  return blobs.filter((b) => new Date(b.uploadedAt).getTime() > cutoff).length;
}

export async function listSubmissions(filter: { type?: string; open?: boolean }): Promise<Submission[]> {
  const paths: string[] = [];
  let cursor: string | undefined;
  do {
    const r = await list({ prefix: 'submissions/', limit: 1000, cursor });
    paths.push(...r.blobs.map((b) => b.pathname));
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor && paths.length < 2000);

  const all: Submission[] = [];
  for (let i = 0; i < paths.length; i += 25) {
    const batch = await Promise.all(paths.slice(i, i + 25).map((p) => readJson<Submission>(p)));
    for (const s of batch) if (s) all.push(s);
  }
  const type = filter.type && filter.type !== 'all' ? filter.type : null;
  const rows = all.filter((s) => (!type || s.type === type) && (!filter.open || !CLOSED.includes(s.status)));
  const openSample = (s: Submission) => (s.type === 'sample' && !CLOSED.includes(s.status) ? 0 : 1);
  return rows
    .sort(
      (a, b) =>
        openSample(a) - openSample(b) ||
        (a.ship_by ?? '9').localeCompare(b.ship_by ?? '9') ||
        b.created_at.localeCompare(a.created_at),
    )
    .slice(0, 500);
}

export async function updateSubmission(
  ref: string,
  patch: { status?: Status; carrier?: string | null; tracking?: string | null; internalNotes?: string | null },
  event?: { action: string; detail: string | null },
): Promise<Submission | null> {
  const s = await getByRef(ref);
  if (!s) return null;
  const now = new Date().toISOString();
  if (patch.status) s.status = patch.status;
  if (patch.carrier !== undefined) s.carrier = patch.carrier;
  if (patch.tracking !== undefined) s.tracking = patch.tracking;
  if (patch.internalNotes !== undefined) s.internal_notes = patch.internalNotes;
  s.updated_at = now;
  if (event) s.events.push({ at: now, ...event });
  await writeJson(path(ref), s, true);
  return s;
}

export async function overdueSamples(): Promise<Submission[]> {
  const soon = Date.now() + 86_400_000;
  return (await listSubmissions({ type: 'sample', open: true })).filter(
    (s) => s.ship_by && new Date(s.ship_by).getTime() < soon,
  );
}
