import { NextResponse } from 'next/server';
import { isAdminEmail, makeLoginLinkToken } from '@/lib/auth';
import { button, layout, SITE_URL, sendEmail } from '@/lib/email';
import { sameOrigin } from '@/lib/request';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { email?: unknown };
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  // Same response whether or not the address is an admin, so the list can't be probed.
  if (email && isAdminEmail(email)) {
    const link = `${SITE_URL}/admin/verify?token=${encodeURIComponent(await makeLoginLinkToken(email))}`;
    await sendEmail({
      to: email,
      subject: 'Your Redoubt admin sign-in link',
      html: layout('Sign in to Redoubt admin', `<p>This link signs you in and expires in 30 minutes.</p>${button(link, 'Sign in')}<p style="font-size:13px;color:#71717a">If you did not ask for this, ignore this email.</p>`),
    });
  }
  return NextResponse.json({ ok: true });
}
