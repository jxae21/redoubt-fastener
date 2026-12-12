import { NextResponse } from 'next/server';
import { currentAdmin } from '@/lib/auth';
import { addEvent, getByRef, STATUS_LABEL, type Status, updateSubmission } from '@/lib/db';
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
  const updated = await updateSubmission(ref, {
    status,
    carrier,
    tracking,
    internalNotes: clean(body.internalNotes, 4000),
  });
  if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  let emailed = false;
  if (status && status !== existing.status) {
    await addEvent(ref, status, `by ${admin}`);
    if (body.notify !== false) emailed = await notifyStatusChange(updated, status);
  }
  if (carrier !== undefined || tracking !== undefined) {
    if (carrier !== existing.carrier || tracking !== existing.tracking)
      await addEvent(ref, 'tracking_updated', `${carrier ?? ''} ${tracking ?? ''}`.trim());
  }
  return NextResponse.json({ ok: true, emailed });
}
