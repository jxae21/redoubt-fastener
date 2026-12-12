import { NextResponse } from 'next/server';
import { hasDb } from '@/lib/db';
import { clientIp, sameOrigin } from '@/lib/request';
import { createSubmission } from '@/lib/submissions';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  if (!hasDb()) {
    console.error('[submit] Blob store is not connected (BLOB_READ_WRITE_TOKEN missing)');
    return NextResponse.json({ error: 'The form is temporarily unavailable. Please try again shortly.' }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const kind = typeof body.kind === 'string' ? body.kind : '';
  try {
    const r = await createSubmission(kind, body, clientIp(req));
    if (!r.ok) return NextResponse.json({ errors: r.errors, error: r.error }, { status: r.status });
    return NextResponse.json({ ref: r.ref, shipBy: r.shipBy }, { status: 201 });
  } catch (e) {
    console.error('[submit] failed', e);
    return NextResponse.json({ error: 'Something went wrong saving your request. Please try again.' }, { status: 500 });
  }
}
