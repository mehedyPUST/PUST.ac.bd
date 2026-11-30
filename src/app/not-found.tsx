import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex-1 w-full bg-[var(--app-bg)]">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--app-accent-text)]">
            HTTP 404 · Page Not Found
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[var(--app-text)]">
            The requested PUST record or page could not be found
          </h1>
          <p className="text-sm text-[var(--app-text-muted)] max-w-xl mx-auto leading-relaxed">
            Please return to the university homepage, explore our academic departments, or open the
            Digital Campus Dashboard.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <Link
              href="/"
              className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded-xl btn-primary-sheen text-white transition-all"
            >
              Return to Homepage
            </Link>
            <Link
              href="/dashboard"
              className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors"
            >
              Open Campus Dashboard
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
