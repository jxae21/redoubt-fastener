import { NextResponse } from 'next/server';
import { hasDb, overdueSamples } from '@/lib/db';
import { button, layout, notifyTo, SITE_URL, sendEmail, table } from '@/lib/email';
import { fmtDate } from '@/lib/submissions';

export const runtime = 'nodejs';

// Daily (see vercel.json). Emails the team a list of sample requests that are
// overdue or due within 24 hours. Harmless if triggered by anyone else: it only
// ever emails the configured internal addresses.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  if (!hasDb() || notifyTo().length === 0) return NextResponse.json({ skipped: true });
  const due = await overdueSamples();
  if (due.length === 0) return NextResponse.json({ due: 0 });
  const now = Date.now();
  const overdue = due.filter((s) => s.ship_by && new Date(s.ship_by).getTime() < now).length;
  await sendEmail({
    to: notifyTo(),
    subject: `${overdue ? `${overdue} sample(s) OVERDUE · ` : ''}${due.length} sample(s) due to ship`,
    html: layout(
      'Samples due to ship',
      `${due
        .map((s) =>
          table([
            ['Reference', s.ref],
            ['Ship by', `${fmtDate(s.ship_by)} Central${s.ship_by && new Date(s.ship_by).getTime() < now ? ' — OVERDUE' : ''}`],
            ['Customer', `${s.name ?? ''}${s.org ? ` · ${s.org}` : ''}`],
            ['Part', s.data.partDescription],
            ['Material', s.data.materialGrade],
            ['Qty', s.data.quantity],
            ['Status', s.status],
          ]),
        )
        .join('')}${button(`${SITE_URL}/admin`, 'Open fulfilment queue')}`,
    ),
  });
  return NextResponse.json({ due: due.length, overdue });
}
