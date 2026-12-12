import type { Metadata } from 'next';
import { IntakeForm } from '@/components/IntakeForm';

export const metadata: Metadata = {
  title: 'Request a Quote',
  description:
    'Send Redoubt Fastener Co. a part number, quantity, target delivery date, and contact email for a clear RFQ response from our procurement team.',
  alternates: { canonical: '/rfq' },
};

const STEPS = [
  ['You name the part', 'Give us the manufacturer part number, NSN, or internal identifier and the quantity you need.'],
  ['We check the path', 'Our team reviews fit, availability, documentation, and the requested delivery window.'],
  ['You get a clear reply', 'We follow up by email with next steps, lead time, and pricing within one business day.'],
];

export default function RfqPage() {
  return (
    <main id="main">
      <section className="hero">
        <div className="container">
          <p className="eyebrow">RFQ intake · structured handoff</p>
          <h1>Give us the part. We’ll give you a clear path to quote.</h1>
          <p className="lede">
            Start with the identifier your production line already uses. Add the quantity and the delivery window, and
            Redoubt’s procurement team will take it from there.
          </p>
          <ul className="chips">
            <li>One-business-day response target</li>
            <li>Commercial + defense sourcing</li>
          </ul>
        </div>
      </section>
      <section className="section">
        <div className="container stack">
          <p className="kicker">The handoff</p>
          <h2>From part number to response.</h2>
          <ol className="steps steps-row">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="step">
                <span className="step-n">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{t}</h3>
                  <p className="muted">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section section-muted" id="form">
        <div className="container split">
          <div>
            <p className="kicker">Start with the essentials</p>
            <h2>A better first reply starts with four useful details.</h2>
            <p className="muted">
              No long intake packet. Give us the part number, quantity, target delivery date, and the inbox where you want
              the response. We’ll confirm the request by email straight away, then follow up with availability, lead time,
              and pricing.
            </p>
            <p className="muted">
              Already sent one? <a href="/rfq/status">Check your RFQ status</a>.
            </p>
          </div>
          <IntakeForm kind="rfq" />
        </div>
      </section>
    </main>
  );
}
