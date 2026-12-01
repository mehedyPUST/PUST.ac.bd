'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, QrCode, RefreshCw, X } from 'lucide-react';
import {
  downloadPersonVCard,
  getDepartmentPersonHref,
  type PersonRoleCategory,
} from '../lib/departmentPeople';
import type { DepartmentPersonRecord, DepartmentRecord } from '../types/pust';

interface ShareProfileModalProps {
  open: boolean;
  onClose: () => void;
  person: DepartmentPersonRecord;
  department: DepartmentRecord;
  roleCategory: PersonRoleCategory;
}

export function ShareProfileModal({
  open,
  onClose,
  person,
  department,
  roleCategory,
}: ShareProfileModalProps) {
  const [copied, setCopied] = useState(false);
  const [qrGenerated, setQrGenerated] = useState(true);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setQrGenerated(true);
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const relativePath = getDepartmentPersonHref(department.code, person.id);
  const fullUrl =
    typeof window !== 'undefined'
      ? window.location.pathname === relativePath
        ? window.location.href
        : `${window.location.origin}${relativePath}`
      : relativePath;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  function handleDownloadQrSvg() {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg) return;
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${person.id || 'faculty'}-profile-qr.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-profile-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md modal-surface-gradient rounded-t-3xl sm:rounded-2xl border border-[var(--app-border-strong)] shadow-2xl overflow-y-auto overscroll-contain max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[var(--app-surface-2)]" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--app-border-strong)]" />
        </div>
        <div className="px-5 py-3.5 sm:py-4 border-b border-[var(--app-border)] bg-[var(--app-surface-2)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[var(--app-accent-text)]" />
            <h2 id="share-profile-title" className="font-serif text-lg font-medium text-[var(--app-text)]">
              Share Profile &amp; Contact QR
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--app-text-muted)] hover:bg-[var(--app-surface-3)] hover:text-[var(--app-text)] active:scale-95 cursor-pointer transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5 space-y-4">
          <div className="p-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)] font-semibold">
              {department.code} · {roleCategory}
            </p>
            <p className="font-serif text-lg font-medium text-[var(--app-text)]">{person.name}</p>
            <p className="text-xs text-[var(--app-text-muted)]">{person.designation}</p>
          </div>

          <div className="p-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] flex flex-col items-center gap-3 text-center">
            {qrGenerated ? (
              <>
                <div
                  ref={qrContainerRef}
                  className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs"
                >
                  <QRCodeSVG
                    value={fullUrl}
                    size={168}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0F172A"
                    title={`QR code for ${person.name} profile`}
                  />
                </div>
                <p className="text-[11px] text-[var(--app-text-muted)] leading-relaxed max-w-xs">
                  Scan with any mobile camera to open this faculty profile URL or save contact details directly.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={handleDownloadQrSvg}
                    className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sm:rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] active:scale-95 transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save QR (.svg)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrGenerated(true)}
                    className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sm:rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] active:scale-95 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate QR
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setQrGenerated(true)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl sm:rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] active:scale-95 cursor-pointer transition-all"
              >
                <QrCode className="w-4 h-4" />
                Generate QR Code
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor="share-profile-url"
              className="block font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)] mb-1.5"
            >
              Official Profile URL
            </label>
            <div className="flex items-center gap-2">
              <input
                id="share-profile-url"
                type="text"
                readOnly
                value={fullUrl}
                aria-label="Official profile URL"
                className="flex-1 min-w-0 min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs font-mono rounded-xl sm:rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-bg)] text-[var(--app-text)]"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl sm:rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] active:scale-95 cursor-pointer whitespace-nowrap shrink-0 transition-all"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center sm:justify-between gap-2 pt-2 border-t border-[var(--app-border)]">
            <button
              type="button"
              onClick={() => downloadPersonVCard(person, department, fullUrl)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl sm:rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Save Contact (.vcf)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl sm:rounded-lg text-xs font-semibold border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] active:scale-95 transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
