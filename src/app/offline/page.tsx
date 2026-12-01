'use client';

import Link from 'next/link';
import { Bell, Building2, Home, RefreshCw, ShieldCheck, WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <main className="flex-1 bg-[var(--app-bg)] px-4 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:py-20 flex items-center justify-center">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--app-border)] card-surface-gradient p-5 sm:p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--app-chip-primary-bg)] border border-[var(--app-chip-primary-border)] flex items-center justify-center shrink-0 text-[var(--app-accent-text)]">
            <WifiOff className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[var(--app-accent-text)]">
              Offline Connectivity Notice
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--app-text)]">
              You are currently offline
            </h1>
          </div>
        </div>

        <p className="text-sm text-[var(--app-text-muted)] leading-relaxed">
          Pabna University of Science and Technology cannot reach the university servers right now.
          Previously visited university pages remain available from your device cache, or you can
          retry once your mobile or Wi-Fi connection resumes.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold rounded-xl btn-primary-sheen text-white active:scale-[0.99] transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Try Reconnecting
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-medium rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] text-[var(--app-text)] active:scale-[0.99] transition-all"
          >
            <Home className="w-4 h-4" />
            Return to Homepage
          </Link>
        </div>

        <div className="pt-4 border-t border-[var(--app-border)] space-y-2.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-muted)]">
            Quick Links (Cached Pages)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Link
              href="/notices"
              className="flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] text-xs font-medium text-[var(--app-text)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors"
            >
              <Bell className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
              Notice Board
            </Link>
            <Link
              href="/academics/departments"
              className="flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] text-xs font-medium text-[var(--app-text)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors"
            >
              <Building2 className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
              Departments
            </Link>
            <Link
              href="/verify"
              className="flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] text-xs font-medium text-[var(--app-text)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
              Verify Registry
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
