import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  async redirects() {
    return [
      // Old URLs from the previous site, so existing links and bookmarks keep working.
      { source: '/api/pdf/dfars-checklist', destination: '/dfars-checklist.pdf', permanent: true },
      { source: '/api/pdf/press-kit', destination: '/press', permanent: true },
      { source: '/resources/datasheets/:name.html', destination: '/datasheets/:name.pdf', permanent: true },
      { source: '/resources/installation-prep/:name.html', destination: '/technical-resources/:name', permanent: true },
      { source: '/case-studies/:slug', destination: '/case-studies', permanent: false },
      { source: '/login', destination: '/data-room', permanent: true },
      { source: '/signup', destination: '/investors#contact', permanent: true },
    ];
  },
};

export default config;
