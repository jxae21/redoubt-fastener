import type { Metadata } from 'next';
import Link from 'next/link';
import { StatusLookup } from '@/components/StatusLookup';

export const metadata: Metadata = {
  title: 'Check Supplier Application Status',
  description: 'Check the review status of a Redoubt Fastener Co. supplier application using its reference and contact email.',
  alternates: { canonical: '/suppliers/status' },
};

export default function SupplierStatusPage() {
  return (
    <main id="main">
      <section className="hero">
        <div className="container">
          <p className="eyebrow">Supplier follow-up</p>
          <h1>Check your supplier application.</h1>
          <p className="lede">Use the SUP- reference from your confirmation email and the contact email on the application.</p>
          <p>
            <Link href="/suppliers/apply">Not applied yet? Apply as a supplier →</Link>
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container narrow">
          <StatusLookup refLabel="Application reference" placeholder="SUP-ABC123" />
        </div>
      </section>
    </main>
  );
}
