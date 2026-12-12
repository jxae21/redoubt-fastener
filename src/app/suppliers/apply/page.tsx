import type { Metadata } from 'next';
import { IntakeForm } from '@/components/IntakeForm';

export const metadata: Metadata = {
  title: 'Apply as a Supplier',
  description: 'Share your manufacturing capabilities and Berry, DFARS, and ITAR readiness with Redoubt Fastener Co. for supplier qualification.',
  alternates: { canonical: '/suppliers/apply' },
};

const SIGNALS = [
  ['Capability first', 'Tell us where your process is strongest: melt-stock, heading, threading, finishing, closures, or a specialized operation.'],
  ['Origin documented', 'Share the geography behind your production and material flow so the source chain can be evaluated early.'],
  ['Speed matters', 'We promise buyers fast samples. Tell us how quickly you can ship one — drop-ship partners are welcome.'],
];

export default function SupplierApplyPage() {
  return (
    <main id="main">
      <section className="hero">
        <div className="container">
          <p className="eyebrow">Supplier qualification · structured intake</p>
          <h1>Put your capability on the qualified-source map.</h1>
          <p className="lede">
            Redoubt is building a dependable US-source fastener network for commercial and defense work. Give us the
            operating details behind your line, and our team will assess where your capability fits the next lot.
          </p>
          <ul className="chips">
            <li>Berry · DFARS · ITAR readiness</li>
            <li>Capability-led review</li>
          </ul>
        </div>
      </section>
      <section className="section">
        <div className="container stack">
          <p className="kicker">The useful signals</p>
          <h2>Start with the facts your qualification team already tracks.</h2>
          <div className="grid grid-3">
            {SIGNALS.map(([t, d]) => (
              <div key={t} className="feature">
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted" id="apply">
        <div className="container narrow">
          <IntakeForm kind="supplier-apply" />
        </div>
      </section>
    </main>
  );
}
