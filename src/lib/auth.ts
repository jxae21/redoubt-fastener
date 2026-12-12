import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { notifyTo } from './email';

// Admin access is passwordless: an emailed, signed, single-purpose link.
// Only addresses listed in NOTIFY_EMAIL can sign in. The signing secret is
// AUTH_SECRET if set, otherwise derived from the database URL (which is
// already a server-only secret), so no extra secret has to be configured.

export const ADMIN_COOKIE = 'rdt_admin';
const LINK_TTL_MS = 30 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function secret(): string {
  const s = process.env.AUTH_SECRET || process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!s) throw new Error('No signing secret available');
  return createHash('sha256').update(`redoubt-admin:${s}`).digest('hex');
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function token(purpose: 'link' | 'session', email: string, ttl: number): string {
  const exp = Date.now() + ttl;
  const payload = `${purpose}|${email.toLowerCase()}|${exp}`;
  return Buffer.from(`${payload}|${sign(payload)}`).toString('base64url');
}

function verify(purpose: 'link' | 'session', tok: string | undefined): string | null {
  if (!tok) return null;
  let decoded: string;
  try {
    decoded = Buffer.from(tok, 'base64url').toString('utf8');
  } catch {
    return null;
  }
  const parts = decoded.split('|');
  if (parts.length !== 4) return null;
  const [p, email, exp, sig] = parts;
  if (p !== purpose) return null;
  if (!safeEqual(sig, sign(`${p}|${email}|${exp}`))) return null;
  if (Number(exp) < Date.now()) return null;
  if (!isAdminEmail(email)) return null;
  return email;
}

export function isAdminEmail(email: string): boolean {
  return notifyTo()
    .map((e) => e.toLowerCase())
    .includes(email.trim().toLowerCase());
}

export function makeLoginLinkToken(email: string): string {
  return token('link', email, LINK_TTL_MS);
}

export function verifyLoginLinkToken(tok: string | undefined): string | null {
  return verify('link', tok);
}

export function makeSessionToken(email: string): string {
  return token('session', email, SESSION_TTL_MS);
}

export const SESSION_MAX_AGE_S = SESSION_TTL_MS / 1000;

/** The signed-in admin's email, or null. */
export async function currentAdmin(): Promise<string | null> {
  const jar = await cookies();
  return verify('session', jar.get(ADMIN_COOKIE)?.value);
}
