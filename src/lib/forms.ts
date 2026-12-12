// Form definitions shared by the browser form component and the API route.
// One definition drives rendering, client-side validation and server-side
// validation, so the two can never drift.

export type FieldType = 'text' | 'email' | 'number' | 'date' | 'textarea' | 'select';

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: string[];
  defaultValue?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  width?: 'full' | 'half';
};

export type SubmissionType = 'quote' | 'sample' | 'supplier' | 'investor' | 'inquiry';

export type FormDef = {
  kind: string;
  type: SubmissionType;
  title: string;
  intro: string;
  submitLabel: string;
  afterSubmit: string[];
  groups: { label: string; fields: Field[] }[];
  /** Field holding the submitter's email (for confirmations and status lookup). */
  emailField: string;
  nameField?: string;
  orgField?: string;
};

const name = (placeholder = 'Jane Doe'): Field => ({
  name: 'name',
  label: 'Full name',
  type: 'text',
  required: true,
  placeholder,
  maxLength: 120,
});
const email = (placeholder = 'jane.doe@yourcompany.com', fieldName = 'email'): Field => ({
  name: fieldName,
  label: 'Work email',
  type: 'email',
  required: true,
  placeholder,
  maxLength: 200,
});
const message = (placeholder = 'How can we help?'): Field => ({
  name: 'message',
  label: 'Message',
  type: 'textarea',
  required: true,
  placeholder,
  maxLength: 4000,
  width: 'full',
});
const notes = (placeholder: string, label = 'Notes (optional)'): Field => ({
  name: 'notes',
  label,
  type: 'textarea',
  placeholder,
  maxLength: 4000,
  width: 'full',
});
const quantity = (placeholder = '500'): Field => ({
  name: 'quantity',
  label: 'Quantity',
  type: 'number',
  required: true,
  placeholder,
  min: 1,
  max: 10_000_000,
});

const QUOTE_AFTER = [
  'You get an email confirmation with a reference number straight away.',
  'Our team checks fit, availability, documentation, and your delivery window.',
  'You receive a formal quote, lead time, and packaging options within one business day.',
  'Track progress any time at /status with your reference and email.',
];
const INQUIRY_AFTER = [
  'You get an email confirmation with a reference number straight away.',
  'The team that owns the decision reads it and replies within one business day.',
];

export const SAMPLE_SHIP_BUSINESS_DAYS = 2;

export const MATERIALS_DEFENSE = [
  'CRES 300-Series Stainless',
  'Alloy Steel w/ Cadmium',
  'Titanium — Grade 5 / Grade 9',
  'Inconel 718 / A-286',
];
export const MATERIALS_COMMERCIAL = [
  'Carbon Steel — Zinc-Plated',
  'Stainless Steel — 300 Series',
  'Stainless Steel — 410 Series',
  'Brass',
];

export const FORMS: Record<string, FormDef> = {
  sample: {
    kind: 'sample',
    type: 'sample',
    title: 'Material sample request',
    intro: `Samples ship ahead of a formal quote. We aim to ship within ${SAMPLE_SHIP_BUSINESS_DAYS} business days of your request, with tracking emailed to you.`,
    submitLabel: 'Request sample',
    afterSubmit: [
      'You get an email confirmation with a reference number straight away.',
      `We review the request and aim to ship within ${SAMPLE_SHIP_BUSINESS_DAYS} business days.`,
      'Tracking and the sample cert chain are emailed to you when it ships.',
      'Check progress any time at /status with your reference and email.',
    ],
    emailField: 'email',
    nameField: 'name',
    orgField: 'organization',
    groups: [
      {
        label: 'Contact',
        fields: [
          name(),
          email(),
          {
            name: 'organization',
            label: 'Organization (optional)',
            type: 'text',
            placeholder: 'Acme Defense Systems',
            maxLength: 160,
          },
          {
            name: 'cageCode',
            label: 'CAGE code (optional)',
            type: 'text',
            placeholder: '5-character CAGE',
            maxLength: 5,
          },
        ],
      },
      {
        label: 'Sample',
        fields: [
          {
            name: 'partDescription',
            label: 'Part description',
            type: 'textarea',
            required: true,
            placeholder: 'MS35307 socket cap screw, #10-32 x 3/4", or your drawing / part number',
            maxLength: 2000,
            width: 'full',
          },
          {
            name: 'materialGrade',
            label: 'Material grade',
            type: 'select',
            required: true,
            options: [...MATERIALS_DEFENSE, ...MATERIALS_COMMERCIAL, 'Other / specify in notes'],
          },
          {
            name: 'quantity',
            label: 'Sample quantity',
            type: 'number',
            required: true,
            placeholder: '10',
            min: 1,
            max: 100,
            help: 'Up to 100 pieces per sample request.',
          },
        ],
      },
      {
        label: 'Ship to',
        fields: [
          {
            name: 'shipLine1',
            label: 'Address line 1',
            type: 'text',
            required: true,
            maxLength: 200,
            width: 'full',
          },
          {
            name: 'shipLine2',
            label: 'Address line 2 (optional)',
            type: 'text',
            maxLength: 200,
            width: 'full',
          },
          { name: 'shipCity', label: 'City', type: 'text', required: true, maxLength: 100 },
          {
            name: 'shipState',
            label: 'State / region',
            type: 'text',
            required: true,
            maxLength: 100,
          },
          {
            name: 'shipPostal',
            label: 'ZIP / postal code',
            type: 'text',
            required: true,
            maxLength: 20,
          },
          {
            name: 'shipCountry',
            label: 'Country',
            type: 'text',
            required: true,
            defaultValue: 'United States',
            maxLength: 80,
          },
          notes('Program, inspection requirements, receiving hours…'),
        ],
      },
    ],
  },
  rfq: {
    kind: 'rfq',
    type: 'quote',
    title: 'Request a formal quote',
    intro: 'These details give our team enough context to start the availability and lead-time check.',
    submitLabel: 'Send RFQ request',
    afterSubmit: QUOTE_AFTER,
    emailField: 'email',
    groups: [
      {
        label: 'Request details',
        fields: [
          {
            name: 'partNumber',
            label: 'Part number',
            type: 'text',
            required: true,
            placeholder: 'AN3-7A, MS21042-3, or your internal part ID',
            help: 'Manufacturer part number, NSN, or internal identifier.',
            maxLength: 200,
          },
          { ...quantity(), help: 'Whole units required.' },
          {
            name: 'deliveryDate',
            label: 'Target delivery date',
            type: 'date',
            required: true,
            help: 'When should the parts be ready to ship?',
          },
          {
            ...email('buyer@yourcompany.com'),
            label: 'Contact email',
            help: 'We’ll send the confirmation and quote follow-up here.',
          },
          {
            name: 'path',
            label: 'Procurement path (optional)',
            type: 'select',
            options: ['Spot', 'Blanket Purchase Order', 'Long-Term Agreement'],
          },
          notes('Specs, drawing revision, certifications required…'),
        ],
      },
    ],
  },
  dfars: {
    kind: 'dfars',
    type: 'quote',
    title: 'DFARS-compliant intake',
    intro: 'All fields below are required unless marked optional.',
    submitLabel: 'Submit quote request',
    afterSubmit: QUOTE_AFTER,
    emailField: 'email',
    nameField: 'name',
    orgField: 'organization',
    groups: [
      {
        label: 'Procurement details',
        fields: [
          name(),
          email('jane.doe@contractor.gov'),
          {
            name: 'organization',
            label: 'Organization / Contracting Office',
            type: 'text',
            required: true,
            placeholder: 'U.S. Army Contracting Command — Rock Island',
            maxLength: 160,
          },
          {
            name: 'cageCode',
            label: 'CAGE code',
            type: 'text',
            required: true,
            placeholder: '5-character CAGE',
            help: 'Defense contractor identifier.',
            maxLength: 5,
          },
          {
            name: 'nsn',
            label: 'NSN (optional)',
            type: 'text',
            placeholder: '5305-00-123-4567',
            help: 'NATO Stock Number, if known.',
            maxLength: 20,
          },
          {
            name: 'fastenerType',
            label: 'Fastener type',
            type: 'select',
            required: true,
            options: ['Bolts', 'Screws', 'Nuts', 'Washers', 'Studs', 'Rivets'],
          },
          {
            name: 'endUse',
            label: 'Intended end use',
            type: 'select',
            required: true,
            options: [
              'Ground Vehicle',
              'Aerospace',
              'Shipboard / Marine',
              'Weapons / Munitions',
              'Communications / Electronics',
              'Other',
            ],
          },
          quantity(),
          { name: 'targetDeliveryDate', label: 'Target delivery date', type: 'date', required: true },
          notes(
            'Material grade, MIL-SPEC reference, plating, packaging, FOB...',
            'Additional specifications / notes',
          ),
        ],
      },
    ],
  },
  commercial: {
    kind: 'commercial',
    type: 'quote',
    title: 'Commercial intake',
    intro: 'All fields below are required unless marked optional.',
    submitLabel: 'Submit product inquiry',
    afterSubmit: QUOTE_AFTER,
    emailField: 'email',
    nameField: 'name',
    orgField: 'company',
    groups: [
      {
        label: 'Part details',
        fields: [
          name(),
          email(),
          {
            name: 'company',
            label: 'Company (optional)',
            type: 'text',
            placeholder: 'Acme Manufacturing Inc.',
            maxLength: 160,
          },
          {
            name: 'application',
            label: 'Application',
            type: 'select',
            required: true,
            options: [
              'Industrial machinery',
              'Automotive',
              'Construction',
              'Agriculture',
              'Energy / utilities',
              'Consumer products',
              'Other',
            ],
          },
          {
            name: 'material',
            label: 'Material family',
            type: 'select',
            required: true,
            options: MATERIALS_COMMERCIAL,
          },
          {
            name: 'threadSpec',
            label: 'Thread spec',
            type: 'text',
            required: true,
            placeholder: '1/4-20 UNC',
            help: 'e.g. 1/4-20 UNC, M8 × 1.25, 3/8-16 UNF.',
            maxLength: 60,
          },
          {
            name: 'size',
            label: 'Size / length',
            type: 'text',
            required: true,
            placeholder: '1/2" hex',
            help: 'Nominal diameter and length or head callout.',
            maxLength: 60,
          },
          {
            name: 'finish',
            label: 'Finish',
            type: 'select',
            required: true,
            options: [
              'Zinc (clear or yellow)',
              'Black oxide',
              'Hot-dip galvanized',
              'Stainless — passivated',
              'Plain (no finish)',
              'Other / specify in notes',
            ],
          },
          quantity(),
          { name: 'targetDeliveryDate', label: 'Target delivery date', type: 'date', required: true },
          notes('Packaging, FOB, certification paperwork, special tolerances...'),
        ],
      },
    ],
  },
  berry: {
    kind: 'berry',
    type: 'inquiry',
    title: 'Berry compliance statement request',
    intro: 'Tell us the program, the end-product, the expected lot size, and the delivery window.',
    submitLabel: 'Request statement',
    afterSubmit: [
      'You get an email confirmation with a reference number straight away.',
      'Within one business day: the statement template, the component-percentage test we will run, and the documentation chain for your shipment.',
    ],
    emailField: 'email',
    nameField: 'name',
    orgField: 'organization',
    groups: [
      {
        label: 'Program',
        fields: [
          name(),
          email(),
          {
            name: 'organization',
            label: 'Organization',
            type: 'text',
            required: true,
            maxLength: 160,
          },
          {
            name: 'program',
            label: 'Program',
            type: 'text',
            required: true,
            placeholder: 'Program or contract name',
            maxLength: 160,
          },
          {
            name: 'endProduct',
            label: 'End-product (NSN or nomenclature)',
            type: 'text',
            required: true,
            placeholder: 'Army Combat Uniform trouser, NSN …',
            maxLength: 200,
          },
          {
            name: 'lotSize',
            label: 'Expected lot size',
            type: 'number',
            required: true,
            min: 1,
            max: 10_000_000,
          },
          {
            name: 'deliveryWindow',
            label: 'Target delivery window',
            type: 'text',
            required: true,
            placeholder: 'Q2 2027',
            maxLength: 80,
          },
          notes('Closure types, specialty-metals content, COTS questions…'),
        ],
      },
    ],
  },
  defense: {
    kind: 'defense',
    type: 'inquiry',
    title: 'Defense Team intake',
    intro: 'Tell us the program, the procurement vehicle, and the timeline.',
    submitLabel: 'Send message',
    afterSubmit: INQUIRY_AFTER,
    emailField: 'email',
    nameField: 'name',
    orgField: 'organization',
    groups: [
      {
        label: 'Your message',
        fields: [
          name(),
          email(),
          {
            name: 'organization',
            label: 'Organization (optional)',
            type: 'text',
            maxLength: 160,
          },
          message('Program, procurement vehicle, timeline…'),
        ],
      },
    ],
  },
  general: {
    kind: 'general',
    type: 'inquiry',
    title: 'General / B2B inquiry',
    intro: 'Your message lands in the shared inbox and routes to the team that can answer.',
    submitLabel: 'Send message',
    afterSubmit: INQUIRY_AFTER,
    emailField: 'email',
    nameField: 'name',
    orgField: 'company',
    groups: [
      {
        label: 'Your message',
        fields: [
          name(),
          email(),
          { name: 'company', label: 'Company (optional)', type: 'text', maxLength: 160 },
          message(),
        ],
      },
    ],
  },
  press: {
    kind: 'press',
    type: 'inquiry',
    title: 'Media enquiry',
    intro: 'Interview requests, briefings, and asset requests.',
    submitLabel: 'Send enquiry',
    afterSubmit: INQUIRY_AFTER,
    emailField: 'email',
    nameField: 'name',
    orgField: 'outlet',
    groups: [
      {
        label: 'Your enquiry',
        fields: [
          name(),
          email(),
          { name: 'outlet', label: 'Publication / outlet', type: 'text', maxLength: 160 },
          message('Topic, deadline, and what you need from us'),
        ],
      },
    ],
  },
  'supplier-review': {
    kind: 'supplier-review',
    type: 'inquiry',
    title: 'Supplier review request',
    intro: 'Tell us the program, the end-product, and the procurement vehicle.',
    submitLabel: 'Request review',
    afterSubmit: INQUIRY_AFTER,
    emailField: 'email',
    nameField: 'name',
    orgField: 'organization',
    groups: [
      {
        label: 'Your program',
        fields: [
          name(),
          email(),
          { name: 'organization', label: 'Organization', type: 'text', required: true, maxLength: 160 },
          message('Program, end-product (NSN or nomenclature), procurement vehicle…'),
        ],
      },
    ],
  },
  'supplier-apply': {
    kind: 'supplier-apply',
    type: 'supplier',
    title: 'Supplier profile',
    intro:
      'Short, specific answers are best. If a compliance status is still being verified, choose “In progress” or “Not yet determined” and add context in the notes.',
    submitLabel: 'Submit supplier profile',
    afterSubmit: [
      'You get an email confirmation with a reference number straight away.',
      'We compare your capability to current sourcing needs and reply with next steps.',
      'Check progress any time at /suppliers/status with your reference and email.',
    ],
    emailField: 'contactEmail',
    nameField: 'contactName',
    orgField: 'companyName',
    groups: [
      {
        label: 'Company details',
        fields: [
          {
            name: 'companyName',
            label: 'Company name',
            type: 'text',
            required: true,
            placeholder: 'Your manufacturing company',
            maxLength: 160,
          },
          {
            name: 'contactName',
            label: 'Contact name',
            type: 'text',
            required: true,
            maxLength: 120,
          },
          email('supplier@example.com', 'contactEmail'),
          {
            name: 'capabilities',
            label: 'Manufacturing capabilities',
            type: 'textarea',
            required: true,
            placeholder:
              'Cold heading, roll threading, zipper / closure production, specialty alloy finishing, inspection…',
            help: 'Include materials, process types, part sizes, and notable certifications.',
            maxLength: 4000,
            width: 'full',
          },
          {
            name: 'geographicOrigin',
            label: 'Geographic origin',
            type: 'text',
            required: true,
            placeholder: 'City, state, country, and any relevant source geography',
            maxLength: 200,
            width: 'full',
          },
          {
            name: 'sampleLeadTime',
            label: 'Sample lead time you can hold',
            type: 'select',
            required: true,
            options: ['Same day', '1–2 business days', '3–5 business days', '1–2 weeks', 'Longer'],
            help: 'How quickly you can ship a sample once we send a request.',
          },
        ],
      },
      {
        label: 'Compliance readiness',
        fields: ['berryStatus', 'dfarsStatus', 'itarStatus'].map((n) => ({
          name: n,
          label: `${n.replace('Status', '').toUpperCase().replace('BERRY', 'Berry')} status`,
          type: 'select' as const,
          required: true,
          defaultValue: 'Not yet determined',
          options: ['Compliant / current', 'In progress', 'Not compliant', 'Not applicable', 'Not yet determined'],
        })),
      },
      {
        label: 'Anything else',
        fields: [notes('Lead times, minimums, quality systems, or qualification context…')],
      },
    ],
  },
  nda: {
    kind: 'nda',
    type: 'investor',
    title: 'NDA request details',
    intro: 'Provide firm details so we can route the agreement to the right legal contact.',
    submitLabel: 'Submit NDA request',
    afterSubmit: [
      'You get an email confirmation with a reference number straight away.',
      'We countersign standard institutional NDAs within one business day.',
    ],
    emailField: 'email',
    nameField: 'name',
    orgField: 'representingFirm',
    groups: [
      {
        label: 'NDA request',
        fields: [
          name(),
          email('jane.doe@capitalfund.com'),
          { name: 'title', label: 'Title (optional)', type: 'text', placeholder: 'Managing Partner', maxLength: 120 },
          {
            name: 'representingFirm',
            label: 'Representing firm',
            type: 'text',
            required: true,
            placeholder: 'Capital Fund LP',
            maxLength: 160,
          },
          {
            name: 'fundStage',
            label: 'Fund stage',
            type: 'text',
            required: true,
            placeholder: 'Series A / growth / allocator…',
            maxLength: 120,
          },
          { name: 'checkSize', label: 'Check size', type: 'text', required: true, placeholder: '$5M–$15M', maxLength: 60 },
          {
            name: 'timeline',
            label: 'Investment timeline',
            type: 'textarea',
            required: true,
            placeholder: 'When you aim to close and your role in the syndicate',
            maxLength: 2000,
            width: 'full',
          },
        ],
      },
    ],
  },
  'data-room': {
    kind: 'data-room',
    type: 'investor',
    title: 'Data room access request',
    intro: 'Qualified prospective lead investors receive a redacted data room on mutual NDA execution.',
    submitLabel: 'Request access',
    afterSubmit: [
      'You get an email confirmation with a reference number straight away.',
      'We reply within one business day with the NDA and, once countersigned, the access link.',
    ],
    emailField: 'email',
    nameField: 'name',
    orgField: 'firm',
    groups: [
      {
        label: 'Your firm',
        fields: [
          name(),
          email('jane.doe@capitalfund.com'),
          { name: 'firm', label: 'Firm', type: 'text', required: true, maxLength: 160 },
          {
            name: 'message',
            label: 'Message (optional)',
            type: 'textarea',
            maxLength: 2000,
            width: 'full',
          },
        ],
      },
    ],
  },
};

export const REF_PREFIX: Record<SubmissionType, string> = {
  quote: 'RFQ',
  sample: 'SMP',
  supplier: 'SUP',
  investor: 'INV',
  inquiry: 'MSG',
};

export function allFields(def: FormDef): Field[] {
  return def.groups.flatMap((g) => g.fields);
}

export type ValidationResult =
  | { ok: true; data: Record<string, string | number> }
  | { ok: false; errors: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validate untrusted input against a form definition. Unknown keys are dropped. */
export function validate(def: FormDef, input: Record<string, unknown>): ValidationResult {
  const errors: Record<string, string> = {};
  const data: Record<string, string | number> = {};
  for (const f of allFields(def)) {
    const raw = input[f.name];
    const str = typeof raw === 'string' ? raw.trim() : typeof raw === 'number' ? String(raw) : '';
    if (!str) {
      if (f.required) errors[f.name] = `${f.label.replace(/ \(optional\)$/, '')} is required.`;
      continue;
    }
    if (f.maxLength && str.length > f.maxLength) {
      errors[f.name] = `Keep this under ${f.maxLength} characters.`;
      continue;
    }
    if (f.type === 'email' && !EMAIL_RE.test(str)) {
      errors[f.name] = 'Enter a valid email address.';
      continue;
    }
    if (f.type === 'number') {
      const n = Number(str);
      if (!Number.isInteger(n)) {
        errors[f.name] = 'Enter a whole number.';
        continue;
      }
      if (f.min !== undefined && n < f.min) {
        errors[f.name] = `Must be at least ${f.min}.`;
        continue;
      }
      if (f.max !== undefined && n > f.max) {
        errors[f.name] = `Must be ${f.max.toLocaleString('en-US')} or less.`;
        continue;
      }
      data[f.name] = n;
      continue;
    }
    if (f.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      errors[f.name] = 'Enter a valid date.';
      continue;
    }
    if (f.type === 'select' && f.options && !f.options.includes(str)) {
      errors[f.name] = 'Choose one of the listed options.';
      continue;
    }
    if (f.name === 'cageCode' && !/^[A-Za-z0-9]{5}$/.test(str)) {
      errors[f.name] = 'A CAGE code is exactly 5 letters or digits.';
      continue;
    }
    data[f.name] = str;
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

/** Add N business days (Mon–Fri) to a date, in US Central time terms. */
export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from.getTime());
  let added = 0;
  while (added < days) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  // Ship by end of that business day, 5pm Central (23:00 UTC standard time).
  d.setUTCHours(23, 0, 0, 0);
  return d;
}
