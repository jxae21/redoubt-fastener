export type NavLink = { label: string; href: string; desc?: string };
export type NavGroup = { label: string; href?: string; items?: NavLink[] };

export const NAV: NavGroup[] = [
  { label: 'Products', href: '/products' },
  {
    label: 'Defense',
    items: [
      { label: 'DFARS fasteners', href: '/dfars-fasteners', desc: 'Specialty-metals catalog and quote intake' },
      { label: 'Berry compliance', href: '/berry-compliance', desc: 'When Berry attaches and how to read a statement' },
      { label: 'Berry qualification', href: '/berry-compliance/qualification', desc: 'Roadmap from US melt-stock to prime-ready' },
      { label: 'DPA Title III', href: '/dpa-title-iii', desc: 'Domestic industrial-base expansion' },
      { label: 'Certifications', href: '/certifications', desc: 'Every clause we ship against, with status' },
    ],
  },
  {
    label: 'Buying',
    items: [
      { label: 'How to buy', href: '/how-to-buy', desc: 'Registration, RFQ, MOQ, payment' },
      { label: 'Procurement workflow', href: '/procurement-process', desc: 'Five stages from RFI to delivery' },
      { label: 'Procurement paths', href: '/pricing', desc: 'Spot, BPO, and long-term agreements' },
      { label: 'Procurement FAQ', href: '/faq', desc: 'Answers before you buy' },
      { label: 'Check request status', href: '/status', desc: 'Look up a quote, sample, or application' },
    ],
  },
  {
    label: 'Resources',
    items: [
      { label: 'Technical resources', href: '/technical-resources', desc: 'Datasheets, torque tables, install guides' },
      { label: 'Glossary', href: '/glossary', desc: 'Defense procurement terminology' },
      { label: 'Suppliers', href: '/suppliers', desc: 'US-source vendor roster' },
      { label: 'Apply as a supplier', href: '/suppliers/apply', desc: 'Put your capability on the map' },
    ],
  },
  {
    label: 'Company',
    items: [
      { label: 'Investors', href: '/investors', desc: 'Series A briefing' },
      { label: 'Series A FAQ', href: '/investors/faq', desc: 'Diligence questions answered' },
      { label: 'Team', href: '/team', desc: 'Leadership' },
      { label: 'Case studies', href: '/case-studies', desc: 'How an engagement runs' },
      { label: 'Press', href: '/press', desc: 'Media contact and boilerplate' },
      { label: 'Contact', href: '/contact', desc: 'Route your message to the right team' },
    ],
  },
];

export const FOOTER: { label: string; links: NavLink[] }[] = [
  {
    label: 'Catalog',
    links: [
      { label: 'Commercial products', href: '/products' },
      { label: 'DFARS fasteners', href: '/dfars-fasteners' },
      { label: 'Request a sample', href: '/dfars-fasteners#sample' },
      { label: 'Request a quote', href: '/rfq' },
    ],
  },
  {
    label: 'Compliance',
    links: [
      { label: 'Berry compliance', href: '/berry-compliance' },
      { label: 'Certifications', href: '/certifications' },
      { label: 'DPA Title III', href: '/dpa-title-iii' },
      { label: 'Suppliers', href: '/suppliers' },
    ],
  },
  {
    label: 'Buying',
    links: [
      { label: 'How to buy', href: '/how-to-buy' },
      { label: 'Procurement paths', href: '/pricing' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Check request status', href: '/status' },
    ],
  },
  {
    label: 'Company',
    links: [
      { label: 'Investors', href: '/investors' },
      { label: 'Press', href: '/press' },
      { label: 'Contact', href: '/contact' },
      { label: 'Terms', href: '/terms' },
      { label: 'Privacy', href: '/privacy' },
    ],
  },
];
