import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" className="section">
      <div className="container narrow stack">
        <p className="kicker">404</p>
        <h1>That page doesn’t exist.</h1>
        <p className="muted">It may have moved when the site was rebuilt.</p>
        <p>
          <Link className="btn btn-primary" href="/">
            Go to the home page
          </Link>{' '}
          <Link className="btn btn-outline" href="/contact">
            Contact us
          </Link>
        </p>
      </div>
    </main>
  );
}
