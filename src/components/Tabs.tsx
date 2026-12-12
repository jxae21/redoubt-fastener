'use client';

import { type KeyboardEvent, useId, useState } from 'react';
import type { Item } from '@/lib/content';

export function Tabs({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = (active + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    setActive(next);
    document.getElementById(`${id}-t${next}`)?.focus();
  };
  return (
    <div className="tabs">
      <div className="tab-list" role="tablist" onKeyDown={onKey}>
        {items.map((it, i) => (
          <button
            key={it.title}
            id={`${id}-t${i}`}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls={`${id}-p${i}`}
            tabIndex={i === active ? 0 : -1}
            className={`tab ${i === active ? 'is-active' : ''}`}
            onClick={() => setActive(i)}
          >
            {it.title}
          </button>
        ))}
      </div>
      {items.map((it, i) => (
        <div
          key={it.title}
          id={`${id}-p${i}`}
          role="tabpanel"
          aria-labelledby={`${id}-t${i}`}
          hidden={i !== active}
          className="card tab-panel"
        >
          <h3>{it.title}</h3>
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: trusted, repo-authored markdown */}
          <div className="prose" dangerouslySetInnerHTML={{ __html: it.html }} />
        </div>
      ))}
    </div>
  );
}
