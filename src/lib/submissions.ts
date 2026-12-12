import 'server-only';
import { createHash, randomInt } from 'node:crypto';
import {
  getByRef,
  insertSubmission,
  recentCountForIp,
  STATUS_LABEL,
  type Status,
  type Submission,
} from './db';
import { button, esc, layout, notifyTo, SITE_URL, sendEmail, table } from './email';
import {
  addBusinessDays,
  allFields,
  FORMS,
  type FormDef,
  REF_PREFIX,
  SAMPLE_SHIP_BUSINESS_DAYS,
  validate,
} from './forms';

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

export function makeRef(prefix: string): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `${prefix}-${s}`;
}

export function hashIp(ip: string): string {
  return createHash('sha256').update(`rdt-ip:${ip}`).digest('hex').slice(0, 32);
}

export function fmtDate(d: Date | string | null): string {
  if (!d) return '';
  return new Date(d).toLocaleString('en-US', {
    timeZone: 'America/Chicago',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function fieldRows(def: FormDef, data: Record<string, string | number>): [string, unknown][] {
  return allFields(def)
    .filter((f) => data[f.name] !== undefined)
    .map((f) => [f.label.replace(/ \(optional\)$/, ''), data[f.name]]);
}

export type CreateResult =
  | { ok: true; ref: string; shipBy: string | null; emailed: boolean }
  | { ok: false; status: number; errors?: Record<string, string>; error?: string };

export async function createSubmission(
  kind: string,
  input: Record<string, unknown>,
  ip: string,
): Promise<CreateResult> {
  const def = FORMS[kind];
  if (!def) return { ok: false, status: 400, error: 'Unknown form.' };

  // Honeypot: real people never see or fill this field.
  if (typeof input.website === 'string' && input.website.trim()) {
    return { ok: true, ref: makeRef(REF_PREFIX[def.type]), shipBy: null, emailed: false };
  }

  const v = validate(def, input);
  if (!v.ok) return { ok: false, status: 400, errors: v.errors };

  const ipHash = hashIp(ip);
  if ((await recentCountForIp(ipHash, 10)) >= 8) {
    return { ok: false, status: 429, error: 'Too many submissions from your network. Please try again in a few minutes.' };
  }

  const data = v.data;
  const email = String(data[def.emailField]);
  const name = def.nameField ? String(data[def.nameField] ?? '') || null : null;
  const org = def.orgField ? String(data[def.orgField] ?? '') || null : null;
  const shipBy = def.type === 'sample' ? addBusinessDays(new Date(), SAMPLE_SHIP_BUSINESS_DAYS) : null;

  let ref = makeRef(REF_PREFIX[def.type]);
  for (let i = 0; i < 3 && (await getByRef(ref)); i++) ref = makeRef(REF_PREFIX[def.type]);

  await insertSubmission({ ref, kind, type: def.type, email, name, org, data, shipBy, ipHash });

  const rows = fieldRows(def, data);
  const statusUrl = `${SITE_URL}/status?ref=${encodeURIComponent(ref)}`;

  const customerHtml = layout(
    `We received your ${def.title.toLowerCase()} — ${ref}`,
    `<p>Hi${name ? ` ${esc(name.split(' ')[0])}` : ''},</p>
<p>Thanks — your request reached our team. Your reference is <strong>${esc(ref)}</strong>.</p>
${
  shipBy
    ? `<p><strong>Ship-by target: ${esc(fmtDate(shipBy))} (Central).</strong> We email tracking and the sample cert chain as soon as it ships.</p>`
    : '<p>We reply within one business day.</p>'
}
${button(statusUrl, 'Check status')}
<p style="font-size:13px;color:#71717a">You can look up this request any time at ${esc(SITE_URL)}/status with your reference and this email address.</p>
${table(rows)}
<p style="font-size:13px;color:#71717a">A form submission is a request for quotation or follow-up, not a binding order.</p>`,
  );

  const internalHtml = layout(
    `New ${def.title} — ${ref}`,
    `${shipBy ? `<p style="background:#fef3c7;padding:10px 12px;border-radius:6px"><strong>Sample — ship by ${esc(fmtDate(shipBy))} Central.</strong></p>` : ''}
<p><strong>${esc(name ?? '')}</strong>${org ? ` · ${esc(org)}` : ''} · <a href="mailto:${esc(email)}">${esc(email)}</a></p>
${table(rows)}
${button(`${SITE_URL}/admin/${encodeURIComponent(ref)}`, 'Open in admin')}
<p style="font-size:13px;color:#71717a">Reply to this email to answer the customer directly.</p>`,
  );

  const [customerSent] = await Promise.all([
    sendEmail({
      to: email,
      subject: `Received: ${def.title} (${ref})`,
      html: customerHtml,
      replyTo: notifyTo()[0],
    }),
    notifyTo().length
      ? sendEmail({
          to: notifyTo(),
          subject: `${shipBy ? '[SAMPLE · ship by ' + fmtDate(shipBy) + '] ' : ''}New ${def.title} — ${ref}${org ? ` — ${org}` : ''}`,
          html: internalHtml,
          replyTo: email,
        })
      : Promise.resolve(false),
  ]);

  return { ok: true, ref, shipBy: shipBy ? shipBy.toISOString() : null, emailed: customerSent };
}

/** Email the customer when an admin moves their request forward. */
export async function notifyStatusChange(s: Submission, status: Status): Promise<boolean> {
  const def = FORMS[s.kind];
  const statusUrl = `${SITE_URL}/status?ref=${encodeURIComponent(s.ref)}`;
  const label = STATUS_LABEL[status];
  let body = `<p>Your request <strong>${esc(s.ref)}</strong> is now: <strong>${esc(label)}</strong>.</p>`;
  if (status === 'shipped') {
    body = `<p>Your sample <strong>${esc(s.ref)}</strong> has shipped.</p>${table([
      ['Carrier', s.carrier],
      ['Tracking number', s.tracking],
    ])}<p>The sample cert chain travels with the package.</p>`;
  }
  return sendEmail({
    to: s.email,
    subject: `${label}: ${def?.title ?? 'your request'} (${s.ref})`,
    html: layout(`${def?.title ?? 'Request'} — ${label}`, `${body}${button(statusUrl, 'View status')}`),
    replyTo: notifyTo()[0],
  });
}
