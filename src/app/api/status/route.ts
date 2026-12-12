import { NextResponse } from 'next/server';
import { getByRef, getEvents, hasDb, STATUS_LABEL, type Status } from '@/lib/db';
import { FORMS } from '@/lib/forms';
import { sameOrigin } from '@/lib/request';

export const runtime = 'nodejs';

const EVENT_LABEL: Record<string, string> = {
  received: 'Request received',
  in_review: 'In review',
  quoted: 'Quote sent',
  approved: 'Approved',
  shipped: 'Shipped',
  delivered: 'Delivered',
  closed: 'Closed',
  declined: 'Declined',
};

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  if (!hasDb()) return NextResponse.json({ error: 'Status lookup is temporarily unavailable.' }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { ref?: unknown; email?: unknown };
  const ref = typeof body.ref === 'string' ? body.ref.trim().toUpperCase() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const notFound = NextResponse.json(
    { error: 'We could not find a request matching that reference and email.' },
    { status: 404 },
  );
  if (!/^[A-Z]{3}-[A-Z0-9]{6}$/.test(ref) || !email) return notFound;
  const s = await getByRef(ref);
  if (!s || s.email.toLowerCase() !== email) return notFound;
  const events = (await getEvents(ref))
    .filter((e) => EVENT_LABEL[e.action])
    .map((e) => ({ at: e.at, label: EVENT_LABEL[e.action] }));
  return NextResponse.json({
    ref: s.ref,
    title: FORMS[s.kind]?.title ?? 'Request',
    status: s.status,
    statusLabel: STATUS_LABEL[s.status as Status] ?? s.status,
    submittedAt: s.created_at,
    shipBy: s.type === 'sample' ? s.ship_by : null,
    carrier: s.carrier,
    tracking: s.tracking,
    events,
  });
}
