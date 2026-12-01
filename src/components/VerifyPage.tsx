'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Link2,
  Printer,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { pustApi } from '../lib/api';
import { resolveUniversityContent } from '../lib/cmsDefaults';
import type { VerificationLookupResult } from '../types/pust';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionCard, MotionReveal } from './MotionPrimitives';
import { usePust } from './PustContext';
import { PustCrest } from './PustCrest';
import { PageHeaderAndSectionSkeleton, PortalRecordsSkeleton } from './PustSkeletons';
import { VerificationQrSvg } from './portal/DigitalDocumentModal';

export function VerifyPage({ onNavigate }: { onNavigate?: (route: string) => void }) {
  const { profile, loadingData, dataError, retryLoad } = usePust();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerificationLookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [copiedField, setCopiedField] = useState<'link' | 'hash' | null>(null);

  const searchParams = useSearchParams();
  const codeParam = searchParams.get('code')?.trim() || '';
  const lastAutoCodeRef = useRef<string>('');
  const serialInputRef = useRef<HTMLInputElement>(null);

  async function handleCopyText(text: string, field: 'link' | 'hash') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  }

  const runVerification = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim();
    if (clean.length < 4) {
      setError('Enter a valid serial number or SHA-256 verification digest.');
      setResult(null);
      setHasSearched(true);
      return;
    }
    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const res = await pustApi.verifyDocument(clean);
      setResult(res.verification);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : 'No matching official PUST digital document was found for this serial.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (codeParam.length >= 4 && codeParam !== lastAutoCodeRef.current) {
      lastAutoCodeRef.current = codeParam;
      setQuery(codeParam);
      void runVerification(codeParam);
    }
  }, [codeParam, runVerification]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runVerification(query);
  }

  if (loadingData && !profile) {
    return <PageHeaderAndSectionSkeleton />;
  }

  if (!profile) {
    return (
      <section className="pust-container py-8 sm:py-12 lg:py-16">
        <div className="rounded-2xl border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] p-6 space-y-3">
          <h1 className="font-serif text-xl font-medium text-[var(--app-danger-text)]">
            Document Verification Portal Unavailable
          </h1>
          <p className="text-sm text-[var(--app-danger-text)] opacity-90">
            {dataError || 'Unable to load registry configuration from the university server.'}
          </p>
          <button
            type="button"
            onClick={() => retryLoad()}
            className="px-4 py-2.5 min-h-[44px] sm:min-h-[40px] text-xs font-semibold rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      </section>
    );
  }

  const { verifyPageConfig } = resolveUniversityContent(profile);

  return (
    <section className="pust-container py-5 sm:py-12 lg:py-16 space-y-5 sm:space-y-10">
      {/* Header */}
      <header className="editable-region border-b border-[var(--app-border)] pb-4 sm:pb-8 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--app-accent-text)] text-left">
            {verifyPageConfig.kicker}
          </p>
          <EditTriggerButton
            target={{ kind: 'verify-page' }}
            label="Edit Verify Page"
            variant="compact"
          />
        </div>
        <h1 className="font-serif text-fluid-h1 font-semibold text-[var(--app-text)] mt-1.5 sm:mt-2 tracking-tight">
          {verifyPageConfig.title}
        </h1>
        <p className="text-fluid-lead text-[var(--app-text-secondary)] max-w-2xl mt-2 sm:mt-3 leading-[1.65] sm:leading-[1.72]">
          {verifyPageConfig.subtitle}
        </p>
      </header>

      {/* Search & Quick Examples */}
      <MotionReveal className="card-surface-gradient rounded-2xl border border-[var(--app-border)] p-4 sm:p-8 space-y-5 print:hidden">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          <div className="relative flex-1">
            <label htmlFor="verify-serial-input" className="sr-only">
              Document serial number or SHA-256 verification digest
            </label>
            <Search className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={serialInputRef}
              id="verify-serial-input"
              type="text"
              enterKeyHint="search"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter serial (e.g. PUST-CERT-CSE-2026A1 or PUST-RCPT-2026-091)"
              className="w-full min-h-[46px] sm:min-h-[44px] pl-10 pr-11 py-3 text-sm font-mono rounded-xl sm:rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] focus:bg-[var(--app-surface)] text-[var(--app-text)] placeholder:font-sans placeholder:text-[var(--app-text-faint)] focus:outline-none focus:border-[var(--app-accent)] focus:ring-2 focus:ring-[var(--app-accent-dim)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setError(null);
                  setResult(null);
                  setHasSearched(false);
                  serialInputRef.current?.focus();
                }}
                aria-label="Clear verification code"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary-sheen min-h-[46px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl sm:rounded-lg text-white text-sm font-semibold active:scale-[0.99] transition-all disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            {loading ? 'Verifying...' : 'Verify Serial'}
          </button>
        </form>

        {verifyPageConfig.sampleSerials.length > 0 && (
          <div className="pt-3 border-t border-[var(--app-border)] space-y-2.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--app-text-faint)] text-left">
              Verify Issued Registry Records
            </p>
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
              {verifyPageConfig.sampleSerials.map((item) => (
                <button
                  key={`${item.label}-${item.code}`}
                  type="button"
                  onClick={() => {
                    setQuery(item.code);
                    runVerification(item.code);
                  }}
                  className="max-w-full text-left px-3.5 py-2.5 min-h-[44px] rounded-xl sm:rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-2)] hover:border-[var(--app-accent-border)] hover:bg-[var(--app-surface)] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span className="block text-[11px] font-medium text-[var(--app-text-muted)]">{item.label}</span>
                  <span className="font-mono text-xs font-semibold text-[var(--app-accent-text)] break-all">{item.code}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </MotionReveal>

      {/* Screen-Reader Live Verification Status */}
      <span className="sr-only" aria-live="polite">
        {loading
          ? 'Verifying document record…'
          : copiedField === 'link'
          ? 'Verification link copied to clipboard.'
          : copiedField === 'hash'
          ? 'Verification digest copied to clipboard.'
          : result
          ? `Verified ${result.documentType} for ${result.holderName}.`
          : hasSearched && error
          ? error
          : ''}
      </span>

      {/* Results Area */}
      {loading && <PortalRecordsSkeleton rows={3} />}

      {!loading && hasSearched && error && (
        <MotionReveal>
          <div className="rounded-2xl border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] p-6 flex items-start gap-3.5">
            <AlertCircle className="w-5 h-5 text-[var(--app-danger-text)] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-serif text-lg font-medium text-[var(--app-danger-text)]">Verification Not Found</h2>
              <p className="text-sm text-[var(--app-danger-text)] opacity-90">{error}</p>
              <p className="text-xs text-[var(--app-danger-text)] opacity-80 pt-1">
                Double-check the exact serial code printed beside the QR matrix on the university
                document.
              </p>
            </div>
          </div>
        </MotionReveal>
      )}

      {!loading && result && (
        <MotionReveal>
          <article className="print-only-document card-surface-gradient rounded-2xl border border-[var(--app-border)] overflow-hidden">
          <div className="px-4 sm:px-6 py-4 [background:linear-gradient(120deg,var(--app-header-from)_0%,var(--app-header-via)_60%,var(--app-header-to)_100%)] text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Cryptographically Verified Record
                </p>
                <p className="text-sm font-medium">
                  {result.documentType} · {result.status}
                </p>
              </div>
            </div>
            <div className="print:hidden flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const shareUrl =
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/verify?code=${encodeURIComponent(result.serialCode)}`
                      : `/verify?code=${encodeURIComponent(result.serialCode)}`;
                  handleCopyText(shareUrl, 'link');
                }}
                className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                {copiedField === 'link' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" /> Copied Link
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" /> Copy Verify Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Verification Slip
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-[var(--app-border)] pb-6">
              <div className="flex items-start gap-4">
                <PustCrest size={52} className="shrink-0" />
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--app-accent-text)]">
                    {result.documentType}
                  </span>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[var(--app-text)] mt-1">
                    {result.title}
                  </h2>
                  <p className="text-xs text-[var(--app-text-muted)] mt-1">
                    Issued by <strong className="text-[var(--app-text)]">{result.issuedBy}</strong> on{' '}
                    <span className="tabular-nums">{result.issuedAt}</span>
                  </p>
                </div>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                <div className="bg-white p-1.5 rounded-lg border border-[var(--app-border)]">
                  <VerificationQrSvg
                    seed={`${result.serialCode}:${result.verificationHash}`}
                    size={84}
                  />
                </div>
                <span className="font-mono text-xs font-semibold text-[var(--app-accent-text)] break-all">
                  {result.serialCode}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--app-border)] rounded-xl border border-[var(--app-border)] overflow-hidden">
              <div className="p-4 bg-[var(--app-surface-2)]">
                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--app-text-faint)] text-left">
                  Holder Name
                </p>
                <p className="text-sm font-semibold text-[var(--app-text)] mt-1 text-left">
                  {result.holderName}
                </p>
              </div>
              <div className="p-4 bg-[var(--app-surface-2)]">
                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--app-text-faint)] text-left">
                  Academic ID
                </p>
                <p className="font-mono text-sm font-semibold text-[var(--app-text)] mt-1 tabular-nums text-left">
                  {result.academicId}
                </p>
              </div>
              <div className="p-4 bg-[var(--app-surface-2)]">
                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--app-text-faint)] text-left">
                  Department / Session
                </p>
                <p className="text-sm font-semibold text-[var(--app-text)] mt-1 text-left">
                  {result.departmentCode}
                  {result.session ? ` · ${result.session}` : ''}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--app-border)] divide-y divide-[var(--app-border)] overflow-hidden">
              {result.details.map((row) => (
                <div
                  key={row.label}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 text-xs"
                >
                  <span className="text-[var(--app-text-muted)] font-medium">{row.label}</span>
                  <span className="font-semibold text-[var(--app-text)] sm:text-right tabular-nums break-words">
                    {row.value}
                  </span>
                </div>
              ))}
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs bg-[var(--app-surface-2)]">
                <span className="text-[var(--app-text-muted)] font-medium">Integrity Digest</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[var(--app-accent-text)] font-medium break-all">
                    {result.verificationHash}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(result.verificationHash, 'hash')}
                    aria-label="Copy verification digest"
                    className="print:hidden inline-flex items-center gap-1 px-3 sm:px-2.5 py-1 min-h-[44px] sm:min-h-[32px] rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] text-[11px] font-medium text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] cursor-pointer shrink-0"
                  >
                    {copiedField === 'hash' ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--app-accent-text)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </article>
        </MotionReveal>
      )}

      {/* Helpful footer bridge */}
      {!result && (
        <div className="editable-region grid grid-cols-1 sm:grid-cols-2 gap-4 print:hidden items-stretch">
          <MotionCard
            delay={0}
            className="h-full card-surface-gradient rounded-xl border border-[var(--app-border)] p-5 space-y-2"
          >
            <FileCheck2 className="w-5 h-5 text-[var(--app-accent-text)]" />
            <h3 className="font-serif text-lg font-medium text-[var(--app-text)] text-left">
              {verifyPageConfig.employerCardTitle}
            </h3>
            <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
              {verifyPageConfig.employerCardBody}
            </p>
          </MotionCard>
          <MotionCard
            delay={0.06}
            className="h-full card-surface-gradient-alt rounded-xl border border-[var(--app-border)] p-5 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <h3 className="font-serif text-lg font-medium text-[var(--app-text)] text-left">
                {verifyPageConfig.portalCardTitle}
              </h3>
              <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                {verifyPageConfig.portalCardBody}
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline self-start cursor-pointer"
              >
                Open Campus Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </MotionCard>
        </div>
      )}
    </section>
  );
}
