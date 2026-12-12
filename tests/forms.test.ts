import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addBusinessDays, FORMS, validate } from '../src/lib/forms.ts';

test('every form has its email field defined', () => {
  for (const def of Object.values(FORMS)) {
    const names = def.groups.flatMap((g) => g.fields.map((f) => f.name));
    assert.ok(names.includes(def.emailField), `${def.kind} lacks ${def.emailField}`);
    assert.equal(new Set(names).size, names.length, `${def.kind} has duplicate field names`);
  }
});

test('sample validation catches missing and bad values', () => {
  const r = validate(FORMS.sample, { name: 'A', email: 'nope', quantity: '1000' });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.match(r.errors.email, /valid email/);
    assert.match(r.errors.quantity, /100 or less/);
    assert.ok(r.errors.partDescription);
    assert.ok(r.errors.shipLine1);
  }
});

test('valid sample passes and drops unknown keys', () => {
  const r = validate(FORMS.sample, {
    name: 'Jane Doe',
    email: 'jane@acme.com',
    partDescription: 'MS35307 #10-32',
    materialGrade: 'Brass',
    quantity: '10',
    shipLine1: '1 Main St',
    shipCity: 'Chicago',
    shipState: 'IL',
    shipPostal: '60601',
    shipCountry: 'United States',
    evil: '<script>',
    cageCode: '1ABC2',
  });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.data.quantity, 10);
    assert.equal('evil' in r.data, false);
  }
});

test('cage code must be 5 chars', () => {
  const r = validate(FORMS.dfars, { cageCode: '123' });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.errors.cageCode, /5 letters/);
});

test('select values must be from the list', () => {
  const r = validate(FORMS.commercial, { application: 'Rockets' });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.errors.application, /listed options/);
});

test('business days skip weekends', () => {
  // Friday 2026-12-11 10:00 UTC -> Tuesday 2026-12-15
  const d = addBusinessDays(new Date('2026-12-11T10:00:00Z'), 2);
  assert.equal(d.toISOString().slice(0, 10), '2026-12-15');
  // Monday -> Wednesday
  assert.equal(addBusinessDays(new Date('2026-12-14T10:00:00Z'), 2).toISOString().slice(0, 10), '2026-12-16');
  // Saturday -> Tuesday
  assert.equal(addBusinessDays(new Date('2026-12-12T10:00:00Z'), 2).toISOString().slice(0, 10), '2026-12-15');
});
