'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { NAV } from '@/lib/nav';

function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* storage unavailable */
    }
  };
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label="Toggle light / dark theme">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    </button>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const ref = useRef<HTMLElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: close menus on navigation
  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(null);
        setMobile(false);
      }
    };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <header className="site-header" ref={ref}>
      <div className="container nav-row">
        <Link href="/" className="brand">
          Redoubt Fastener Co.
        </Link>
        <nav className={`nav-main ${mobile ? 'is-open' : ''}`} aria-label="Main">
          {NAV.map((g) =>
            g.items ? (
              <div key={g.label} className="nav-group">
                <button
                  type="button"
                  className="nav-link"
                  aria-expanded={open === g.label}
                  onClick={() => setOpen(open === g.label ? null : g.label)}
                >
                  {g.label}
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                {open === g.label && (
                  <div className="nav-menu">
                    {g.items.map((i) => (
                      <Link key={i.href} href={i.href} className="nav-menu-item">
                        <span>{i.label}</span>
                        {i.desc && <small>{i.desc}</small>}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link key={g.label} href={g.href ?? '/'} className="nav-link">
                {g.label}
              </Link>
            ),
          )}
          <div className="nav-cta-mobile">
            <Link href="/rfq" className="btn btn-primary">
              Request a Quote
            </Link>
            <Link href="/dfars-fasteners#sample" className="btn btn-outline">
              Request Sample
            </Link>
          </div>
        </nav>
        <div className="nav-actions">
          <Link href="/rfq" className="btn btn-primary btn-sm hide-sm">
            Request a Quote
          </Link>
          <Link href="/dfars-fasteners#sample" className="btn btn-primary btn-sm hide-sm">
            Request Sample
          </Link>
          <ThemeToggle />
          <button
            type="button"
            className="icon-btn show-sm"
            aria-label="Open menu"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
