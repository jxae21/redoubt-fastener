# Redoubt Fastener Co. — redoubtfastener.com

Next.js 16 site. Marketing pages are markdown in `content/`; every form saves to a private Vercel Blob store, emails the customer a confirmation with a reference number, and emails the team. `/admin` is the fulfilment queue (sign in by emailed link).

## How it works

| Piece | Where |
|---|---|
| Page content | `content/*.md` (block syntax documented at the top of `src/lib/content.ts`) |
| Forms (fields, validation) | `src/lib/forms.ts` — one definition drives the browser form and the API |
| Submissions | `POST /api/submit` → `submissions/<REF>.json` in the private Blob store → confirmation + team emails |
| Status lookup | `/status`, `/rfq/status`, `/suppliers/status` (reference + email) |
| Admin queue | `/admin` — samples sorted by ship-by deadline (2 business days); marking *Shipped* emails tracking to the customer |
| Daily reminder | Vercel Cron → `/api/cron/overdue` (weekdays 14:00 UTC) emails samples due/overdue |
| Analytics | GA4 `G-F2Z3PRXPSK`; events `generate_lead`, `sample_request`, `quote_request` |
| PDFs | `public/` — regenerate with `python3 tools/pdfs.py public` |

## Environment (Vercel)

See `.env.example`. `BLOB_READ_WRITE_TOKEN` comes from connecting a **private** Blob store to the project; `RESEND_API_KEY` from the Resend integration; `NOTIFY_EMAIL` is who gets notified and who can sign in to `/admin`.

## Develop

```
npm install
npm run dev
npm test
npm run build
```
