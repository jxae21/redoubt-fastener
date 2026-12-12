// Loads the markdown pages in /content and turns them into a typed block tree.
// Page files use a small block syntax on top of markdown:
//   {{section id [muted]}}             start a page section (anchor id)
//   {{kicker Text}}                    eyebrow label above a heading
//   {{cards}} ... {{/cards}}           each "### " heading becomes a card
//   {{tabs}} {{accordion}} {{faq}} {{steps}} {{timeline}} {{features}} {{glossary}}
//                                      same idea, different presentation
//   {{callout [label]}} ... {{/callout}}, {{note [label]}} ... {{/note}}
//   {{stats}} value=label lines {{/stats}}
//   {{form kind}}                      an intake form from src/lib/forms.ts
//   {{chips a, b, c}}                  a row of small tags
//   {{pill Text}}                      inline status pill (allowed inside tables)
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';

const CONTENT_DIR = path.join(process.cwd(), 'content');

export type Meta = {
  title: string;
  description: string;
  eyebrow?: string;
  h1?: string;
  lede?: string;
  cta: { label: string; href: string }[];
  badges: { value: string; label: string }[];
};

export type Item = { title: string; badge?: string; extra?: string; html: string };

export type Block =
  | { kind: 'html'; html: string }
  | { kind: 'kicker'; text: string }
  | { kind: 'form'; form: string }
  | { kind: 'chips'; items: string[] }
  | { kind: 'stats'; items: { value: string; label: string }[] }
  | { kind: 'callout' | 'note'; label?: string; html: string; title?: string }
  | {
      kind: 'cards' | 'tabs' | 'accordion' | 'faq' | 'steps' | 'timeline' | 'features' | 'glossary';
      intro: string;
      items: Item[];
    };

export type Section = { id?: string; muted: boolean; blocks: Block[] };
export type Page = { slug: string; meta: Meta; sections: Section[] };

const marked = new Marked({ gfm: true, breaks: false });

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function pillClass(text: string): string {
  const t = text.toLowerCase();
  if (/(certified|compliant|eligible|registered)/.test(t) && !/not /.test(t) && !/pending/.test(t))
    return 'pill pill-ok';
  if (/(progress|qualification|pending|tbd)/.test(t)) return 'pill pill-warn';
  return 'pill';
}

function inline(md: string): string {
  return md.replace(/\{\{pill ([^}]+)\}\}/g, (_, t: string) => `<span class="${pillClass(t)}">${t.trim()}</span>`);
}

export function mdToHtml(md: string): string {
  const html = marked.parse(inline(md)) as string;
  // Open off-site links in a new tab; keep the tag otherwise untouched.
  return html
    .replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"')
    // A paragraph made only of internal links reads as a row of buttons.
    .replace(/<p>((?:\s*<a href="\/[^"]*">[^<]+<\/a>\s*)+)<\/p>/g, (_m, links: string) => {
      let first = true;
      const btns = links.trim().replace(/<a href="/g, () => {
        const cls = first ? 'btn btn-primary' : 'btn btn-outline';
        first = false;
        return `<a class="${cls}" href="`;
      });
      return `<p class="cta-row">${btns}</p>`;
    })
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, '</table></div>');
}

function parseLinks(s: string): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [];
  for (const m of s.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) out.push({ label: m[1], href: m[2] });
  return out;
}

function parseMeta(raw: string): Meta {
  const kv: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    let v = line.slice(i + 1).trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
    kv[line.slice(0, i).trim()] = v;
  }
  return {
    title: kv.title ?? '',
    description: kv.description ?? '',
    eyebrow: kv.eyebrow,
    h1: kv.h1,
    lede: kv.lede,
    cta: kv.cta ? parseLinks(kv.cta) : [],
    badges: kv.badges
      ? kv.badges.split(';').map((b) => {
          const [value, ...rest] = b.split('=');
          return { value: value.trim(), label: rest.join('=').trim() };
        })
      : [],
  };
}

function splitItems(body: string): { intro: string; items: Item[] } {
  const parts = body.split(/^### /m);
  const intro = parts.shift() ?? '';
  const items = parts.map((p) => {
    const nl = p.indexOf('\n');
    const head = (nl === -1 ? p : p.slice(0, nl)).trim();
    const rest = nl === -1 ? '' : p.slice(nl + 1);
    const [title, badge, extra] = head.split(' | ').map((s) => s.trim());
    return { title, badge, extra, html: mdToHtml(rest.trim()) };
  });
  return { intro: intro.trim() ? mdToHtml(intro) : '', items };
}

const CONTAINERS = ['cards', 'tabs', 'accordion', 'faq', 'steps', 'timeline', 'features', 'glossary'] as const;

function parseBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  const re = /\{\{(\/?)([a-z-]+)(?: ([^}]*))?\}\}/g;
  let cursor = 0;
  let m: RegExpExecArray | null;
  const pushHtml = (md: string) => {
    if (md.trim()) blocks.push({ kind: 'html', html: mdToHtml(md) });
  };
  while ((m = re.exec(src))) {
    const [token, closing, name, arg] = m;
    if (closing || name === 'pill') continue;
    pushHtml(src.slice(cursor, m.index));
    cursor = m.index + token.length;
    if (name === 'kicker') blocks.push({ kind: 'kicker', text: (arg ?? '').trim() });
    else if (name === 'form') blocks.push({ kind: 'form', form: (arg ?? '').trim() });
    else if (name === 'chips') blocks.push({ kind: 'chips', items: (arg ?? '').split(',').map((s) => s.trim()) });
    else {
      const end = src.indexOf(`{{/${name}}}`, cursor);
      if (end === -1) throw new Error(`Unclosed {{${name}}} block`);
      const body = src.slice(cursor, end);
      cursor = end + `{{/${name}}}`.length;
      re.lastIndex = cursor;
      if ((CONTAINERS as readonly string[]).includes(name)) {
        blocks.push({ kind: name as (typeof CONTAINERS)[number], ...splitItems(body) });
      } else if (name === 'callout' || name === 'note') {
        const h = body.match(/^### (.+)$/m);
        const rest = h ? body.replace(h[0], '') : body;
        blocks.push({ kind: name, label: arg?.trim(), title: h?.[1].trim(), html: mdToHtml(rest.trim()) });
      } else if (name === 'stats') {
        blocks.push({
          kind: 'stats',
          items: body
            .split('\n')
            .filter((l) => l.includes('='))
            .map((l) => {
              const [value, ...label] = l.split('=');
              return { value: value.trim(), label: label.join('=').trim() };
            }),
        });
      } else throw new Error(`Unknown block {{${name}}}`);
    }
  }
  pushHtml(src.slice(cursor));
  return blocks;
}

export function parsePage(slug: string, raw: string): Page {
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = parseMeta(fm ? fm[1] : '');
  const body = fm ? raw.slice(fm[0].length) : raw;
  const sections: Section[] = [];
  const parts = body.split(/^\{\{section ([^}]*)\}\}\s*$/m);
  // parts = [before, arg1, body1, arg2, body2, ...]
  if (parts[0].trim()) sections.push({ muted: false, blocks: parseBlocks(parts[0]) });
  for (let i = 1; i < parts.length; i += 2) {
    const [id, ...flags] = parts[i].trim().split(/\s+/);
    sections.push({ id, muted: flags.includes('muted'), blocks: parseBlocks(parts[i + 1] ?? '') });
  }
  return { slug, meta, sections };
}

function walk(dir: string, base = ''): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else if (e.name.endsWith('.md')) out.push(rel.replace(/\.md$/, ''));
  }
  return out;
}

/** All page slugs, '' for the home page. */
export function allSlugs(): string[] {
  return walk(CONTENT_DIR).map((s) => (s === 'index' ? '' : s));
}

const cache = new Map<string, Page>();

export function getPage(slug: string): Page | null {
  if (cache.has(slug)) return cache.get(slug) ?? null;
  const file = path.join(CONTENT_DIR, `${slug || 'index'}.md`);
  if (!file.startsWith(CONTENT_DIR) || !fs.existsSync(file)) return null;
  const page = parsePage(slug, fs.readFileSync(file, 'utf8'));
  cache.set(slug, page);
  return page;
}

export { slugify };
