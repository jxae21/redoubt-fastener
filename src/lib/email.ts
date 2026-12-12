import 'server-only';

// Transactional email through Resend's HTTP API (RESEND_API_KEY is injected
// by the Vercel ↔ Resend integration). If the key is missing the site keeps
// working: submissions are still saved and shown in /admin, and the failure is
// logged so it shows up in Vercel's function logs.

export const SITE_URL = (process.env.SITE_URL || 'https://redoubtfastener.com').replace(/\/$/, '');
const FROM = process.env.EMAIL_FROM || 'Redoubt Fastener Co. <orders@redoubtfastener.com>';

export function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
<div style="max-width:600px;margin:0 auto;padding:24px">
<div style="background:#120d0d;color:#fff;padding:16px 24px;border-radius:8px 8px 0 0;font-weight:700;letter-spacing:.01em">Redoubt Fastener Co.</div>
<div style="background:#fff;padding:24px;border-radius:0 0 8px 8px;border:1px solid #e4e4e7;border-top:0">
<h1 style="font-size:20px;margin:0 0 16px">${esc(title)}</h1>
${bodyHtml}
</div>
<p style="font-size:12px;color:#71717a;margin:16px 4px">Redoubt Fastener Co. · Chicago, IL · <a href="${SITE_URL}" style="color:#71717a">redoubtfastener.com</a></p>
</div></body></html>`;
}

export function table(rows: [string, unknown][]): string {
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:12px 0">${rows
    .filter(([, v]) => v !== undefined && v !== null && String(v) !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #f4f4f5;color:#71717a;width:40%;vertical-align:top">${esc(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #f4f4f5;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join('')}</table>`;
}

export function button(href: string, label: string): string {
  return `<p style="margin:20px 0"><a href="${esc(href)}" style="background:#e5484d;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;display:inline-block">${esc(label)}</a></p>`;
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(msg: {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[email] RESEND_API_KEY not set — skipped "${msg.subject}"`);
    return false;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: Array.isArray(msg.to) ? msg.to : [msg.to],
        subject: msg.subject,
        html: msg.html,
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      console.error(`[email] Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[email] send failed', e);
    return false;
  }
}

/** Where internal notifications go. Comma-separated list allowed. */
export function notifyTo(): string[] {
  return (process.env.NOTIFY_EMAIL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
