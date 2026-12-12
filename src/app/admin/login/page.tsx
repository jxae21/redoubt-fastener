import type { Metadata } from 'next';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';

export const metadata: Metadata = { title: 'Admin sign-in', robots: { index: false, follow: false } };

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main id="main" className="section">
      <div className="container narrow stack">
        <p className="kicker">Admin</p>
        <h1>Sign in</h1>
        {error === 'expired' && (
          <p className="form-fail" role="alert">
            That sign-in link has expired or was already used. Request a new one.
          </p>
        )}
        <p className="muted">Enter your team email. If it’s on the admin list, we’ll email you a sign-in link that works for 30 minutes.</p>
        <AdminLoginForm />
      </div>
    </main>
  );
}
