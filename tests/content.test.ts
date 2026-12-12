import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allSlugs, getPage } from '../src/lib/content.ts';
import { FORMS } from '../src/lib/forms.ts';

test('every content page parses, has a title and description', () => {
  const slugs = allSlugs();
  assert.ok(slugs.length >= 25);
  for (const s of slugs) {
    const p = getPage(s);
    assert.ok(p, s);
    assert.ok(p.meta.title, `${s} title`);
    assert.ok(p.meta.description.length > 40, `${s} description`);
    for (const sec of p.sections) {
      for (const b of sec.blocks) {
        if (b.kind === 'form') assert.ok(FORMS[b.form], `${s}: unknown form ${b.form}`);
        if (b.kind === 'html') assert.doesNotMatch(b.html, /\{\{/, `${s}: unparsed block tag`);
      }
    }
  }
});

test('internal links point at real pages', () => {
  const known = new Set([
    ...allSlugs().map((s) => `/${s}`),
    '/rfq', '/status', '/rfq/status', '/suppliers/apply', '/suppliers/status',
    '/dfars-checklist.pdf', '/datasheets/cres-300.pdf', '/datasheets/alloy-cad.pdf', '/datasheets/titanium.pdf', '/datasheets/inconel.pdf',
  ]);
  const bad: string[] = [];
  for (const s of allSlugs()) {
    const p = getPage(s)!;
    const html = JSON.stringify(p);
    for (const m of html.matchAll(/href=\\"(\/[^"#?\\]*)/g)) if (!known.has(m[1] === '/' ? '/' : m[1].replace(/\/$/, ''))) bad.push(`${s} -> ${m[1]}`);
    for (const c of p.meta.cta) {
      const path = c.href.split(/[#?]/)[0];
      if (path.startsWith('/') && !known.has(path)) bad.push(`${s} cta -> ${c.href}`);
    }
  }
  assert.deepEqual(bad, []);
});
