import Link from 'next/link';
import type { Block, Page } from '@/lib/content';
import { IntakeForm } from './IntakeForm';
import { Tabs } from './Tabs';

function Html({ html, className = 'prose' }: { html: string; className?: string }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, repo-authored markdown
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function CtaLink({ href, label, primary }: { href: string; label: string; primary?: boolean }) {
  const cls = `btn ${primary ? 'btn-primary' : 'btn-outline'}`;
  return href.startsWith('http') ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {label}
    </Link>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case 'html':
      return <Html html={b.html} />;
    case 'kicker':
      return <p className="kicker">{b.text}</p>;
    case 'form':
      return <IntakeForm kind={b.form} />;
    case 'chips':
      return (
        <ul className="chips">
          {b.items.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      );
    case 'stats':
      return (
        <div className="stats">
          {b.items.map((s) => (
            <div key={s.label} className="stat">
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      );
    case 'callout':
    case 'note':
      return (
        <div className={b.kind === 'callout' ? 'callout' : 'note'}>
          {b.label && <p className="kicker">{b.label}</p>}
          {b.title && <h3>{b.title}</h3>}
          <Html html={b.html} />
        </div>
      );
    case 'tabs':
      return (
        <>
          {b.intro && <Html html={b.intro} />}
          <Tabs items={b.items} />
        </>
      );
    case 'accordion':
    case 'faq':
      return (
        <>
          {b.intro && <Html html={b.intro} />}
          <div className="accordion">
            {b.items.map((it) => (
              <details key={it.title} className="acc-item">
                <summary>
                  <span className="acc-title">{it.title}</span>
                  {it.badge && <span className="pill">{it.badge}</span>}
                </summary>
                <Html html={it.html} />
              </details>
            ))}
          </div>
        </>
      );
    case 'steps':
      return (
        <ol className="steps">
          {b.items.map((it, i) => (
            <li key={it.title} className="step">
              <span className="step-n">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3>{it.title}</h3>
                <Html html={it.html} />
              </div>
            </li>
          ))}
        </ol>
      );
    case 'timeline':
      return (
        <ol className="steps timeline">
          {b.items.map((it, i) => (
            <li key={it.title} className="step">
              <span className="step-n">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <p className="timeline-meta">
                  {it.badge && <span className={`pill ${/progress/i.test(it.badge) ? 'pill-warn' : ''}`}>{it.badge}</span>}
                  {it.extra && <span className="muted">{it.extra}</span>}
                </p>
                <h3>{it.title}</h3>
                <Html html={it.html} />
              </div>
            </li>
          ))}
        </ol>
      );
    case 'glossary':
      return (
        <dl className="glossary">
          {b.items.map((it) => (
            <div key={it.title} className="gloss-item" id={it.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}>
              <dt>{it.title}</dt>
              <dd>
                <Html html={it.html} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case 'cards':
    case 'features':
      return (
        <>
          {b.intro && <Html html={b.intro} />}
          <div className={`grid ${b.items.length === 2 || b.items.length === 4 ? 'grid-2' : 'grid-3'}`}>
            {b.items.map((it) => (
              <div key={it.title} className={b.kind === 'features' ? 'feature' : 'card'}>
                {it.badge && <p className="kicker">{it.badge}</p>}
                <h3>{it.title}</h3>
                <Html html={it.html} />
              </div>
            ))}
          </div>
        </>
      );
  }
}

export function Hero({ page }: { page: Page }) {
  const m = page.meta;
  const isHome = page.slug === '';
  return (
    <section className={`hero ${isHome ? 'hero-home' : ''}`}>
      <div className="container">
        {m.eyebrow && <p className="eyebrow">{m.eyebrow}</p>}
        <h1>{m.h1 ?? m.title}</h1>
        {m.lede && <p className="lede">{m.lede}</p>}
        {m.cta.length > 0 && (
          <div className="cta-row">
            {m.cta.map((c, i) => (
              <CtaLink key={c.href} href={c.href} label={c.label} primary={i === 0} />
            ))}
          </div>
        )}
      </div>
      {m.badges.length > 0 && (
        <div className="badge-band">
          <div className="container badges">
            {m.badges.map((b) => (
              <div key={b.label} className="badge">
                <strong>{b.value}</strong>
                <span>{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function PageView({ page }: { page: Page }) {
  return (
    <main id="main">
      <Hero page={page} />
      {page.sections.map((s, i) => (
        <section key={s.id ?? i} id={s.id} className={`section ${s.muted ? 'section-muted' : ''}`}>
          <div className="container stack">
            {s.blocks.map((b, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static content order
              <BlockView key={j} b={b} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
