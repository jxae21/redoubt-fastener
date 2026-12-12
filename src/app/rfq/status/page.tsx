import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusLookup } from '@/components/StatusLookup';

export const metadata: Metadata = {
  title: 'Check RFQ Status',
  description: 'Securely check the review status and submission date for a Redoubt Fastener Co. RFQ using its reference and buyer email.',
  alternates: { canonical: '/rfq/status' },
};

export default function RfqStatusPage() {
  return (
    <main id="main">
      <section className="hero">
        <div className="container">
          <p className="eyebrow">Buyer follow-up</p>
          <h1>Check your RFQ status.</h1>
          <p className="lede">
            Use the reference from your confirmation email and the buyer email used to submit it. No account is required.
          </p>
          <p>
            <Link href="/rfq">← Back to RFQ</Link>
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container narrow">
          <StatusLookup refLabel="RFQ reference" placeholder="RFQ-ABC123" />
        </div>
      </section>
    </main>
  );
}
