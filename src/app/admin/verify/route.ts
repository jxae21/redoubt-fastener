import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, makeSessionToken, SESSION_MAX_AGE_S, verifyLoginLinkToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const email = await verifyLoginLinkToken(url.searchParams.get('token') ?? undefined);
  if (!email) return NextResponse.redirect(new URL('/admin/login?error=expired', url));
  const res = NextResponse.redirect(new URL('/admin', url));
  res.cookies.set(ADMIN_COOKIE, await makeSessionToken(email), {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_S,
  });
  return res;
}
