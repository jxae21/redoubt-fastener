import type { Metadata } from 'next';
import { StatusLookup } from '@/components/StatusLookup';

export const metadata: Metadata = {
  title: 'Check Request Status',
  description: 'Check the status of a Redoubt Fastener Co. quote, sample request, supplier application, or inquiry using its reference and your email.',
  alternates: { canonical: '/status' },
};

export default function StatusPage() {
  return (
    <main id="main">
      <section className="hero">
        <div className="container">
          <p className="eyebrow">Request follow-up</p>
          <h1>Check your request status.</h1>
          <p className="lede">
            Use the reference from your confirmation email (RFQ-, SMP-, SUP-, INV- or MSG-) and the email address you
            submitted with. No account is required.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container narrow">
          <StatusLookup placeholder="SMP-ABC123" />
        </div>
      </section>
    </main>
  );
}
