import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import { SiteNav } from '@/components/SiteNav';
import { FOOTER } from '@/lib/nav';
import './globals.css';

const GA_ID = 'G-F2Z3PRXPSK';
const SITE = 'https://redoubtfastener.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Redoubt Fastener Co.', template: '%s · Redoubt Fastener Co.' },
  description: 'DFARS-compliant fasteners for defense primes, DoD contracting offices, and federal integrators — traceable from melt to delivery.',
  applicationName: 'Redoubt Fastener Co.',
  openGraph: { type: 'website', siteName: 'Redoubt Fastener Co.' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#120d0d' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
};

// Runs before paint so the saved theme never flashes.
const THEME_INIT = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static theme bootstrap */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <SiteNav />
        {children}
        <footer className="site-footer">
          <div className="container footer-grid">
            <div>
              <p className="brand">Redoubt Fastener Co.</p>
              <p className="muted">Chicago · Est. 2024. DFARS-compliant and commercial fastener systems, traceable from melt to delivery.</p>
              <p>
                <Link href="/dfars-fasteners#sample" className="btn btn-primary btn-sm">
                  Request a sample
                </Link>
              </p>
            </div>
            {FOOTER.map((col) => (
              <div key={col.label}>
                <p className="kicker">{col.label}</p>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href}>{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="container footer-base muted">
            © {new Date().getFullYear()} Redoubt Fastener Co. Specifications, MOQ, and lead times are illustrative and confirmed in a written quote.
          </div>
        </footer>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
        <Script id="ga-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}
        </Script>
      </body>
    </html>
  );
}
