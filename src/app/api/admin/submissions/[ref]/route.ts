import { NextResponse } from 'next/server';
import { currentAdmin } from '@/lib/auth';
import { getByRef, STATUS_LABEL, type Status, updateSubmission } from '@/lib/db';
import { sameOrigin } from '@/lib/request';
import { notifyStatusChange } from '@/lib/submissions';

export const runtime = 'nodejs';

const STATUSES = Object.keys(STATUS_LABEL) as Status[];

export async function PATCH(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: 'Sign in again.' }, { status: 401 });
  const { ref } = await params;
  const existing = await getByRef(ref);
  if (!existing) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as {
    status?: string;
    carrier?: string;
    tracking?: string;
    internalNotes?: string;
    notify?: boolean;
  };
  const status = body.status && STATUSES.includes(body.status as Status) ? (body.status as Status) : undefined;
  const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) || null : undefined);
  const carrier = clean(body.carrier, 60);
  const tracking = clean(body.tracking, 80);
  if (status === 'shipped' && !(tracking ?? existing.tracking)) {
    return NextResponse.json({ errors: { tracking: 'Add the tracking number before marking as shipped.' } }, { status: 400 });
  }
  const statusChanged = Boolean(status && status !== existing.status);
  const trackingChanged =
    (carrier !== undefined && carrier !== existing.carrier) || (tracking !== undefined && tracking !== existing.tracking);
  let updated = await updateSubmission(
    ref,
    { status, carrier, tracking, internalNotes: clean(body.internalNotes, 4000) },
    statusChanged ? { action: status as Status, detail: `by ${admin}` } : undefined,
  );
  if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  if (trackingChanged) {
    updated =
      (await updateSubmission(ref, {}, { action: 'tracking_updated', detail: `${carrier ?? ''} ${tracking ?? ''}`.trim() })) ??
      updated;
  }

  let emailed = false;
  if (statusChanged && body.notify !== false) emailed = await notifyStatusChange(updated, status as Status);
  return NextResponse.json({ ok: true, emailed });
}
