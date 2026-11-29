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
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-profile-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md modal-surface-gradient rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-teal-200/70 dark:border-teal-800/40 grad-surface-teal flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-teal-700 dark:text-teal-300" />
            <h2 id="share-profile-title" className="font-serif text-lg font-medium text-zinc-900 dark:text-zinc-100">
              Share Profile &amp; Contact QR
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-black/10 dark:hover:bg-white/10 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 rounded-xl border grad-surface-violet space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-wider text-violet-700 dark:text-violet-300 font-semibold">
              {department.code} · {roleCategory}
            </p>
            <p className="font-serif text-lg font-medium text-zinc-900 dark:text-zinc-100">{person.name}</p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{person.designation}</p>
          </div>

          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 card-surface-gradient-alt flex flex-col items-center gap-3 text-center">
            {qrGenerated ? (
              <>
                <div
                  ref={qrContainerRef}
                  className="p-3 rounded-xl bg-white border border-zinc-200 dark:border-zinc-700 shadow-xs"
                >
                  <QRCodeSVG
                    value={fullUrl}
                    size={168}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#27272A"
                    title={`QR code for ${person.name} profile`}
                  />
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xs">
                  Scan with any mobile camera to open this faculty profile URL or save contact details directly.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadQrSvg}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 portal-surface-gradient text-zinc-800 dark:text-zinc-200 hover:border-teal-500/70 dark:hover:border-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save QR (.svg)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrGenerated(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 portal-surface-gradient text-zinc-700 dark:text-zinc-200 hover:border-teal-500/70 dark:hover:border-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer"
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
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold btn-primary-sheen text-white cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                Generate QR Code
              </button>
            )}
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              Official Profile URL
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={fullUrl}
                aria-label="Official profile URL"
                className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-zinc-300 dark:border-zinc-700 bg-[var(--app-bg)] text-zinc-700 dark:text-zinc-200"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold btn-primary-sheen text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => downloadPersonVCard(person, department, fullUrl)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 card-surface-gradient-alt text-zinc-800 dark:text-zinc-200 hover:border-teal-500/70 dark:hover:border-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Save Contact (.vcf)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700 card-surface-gradient-alt text-zinc-800 dark:text-zinc-200 hover:border-amber-500/70 dark:hover:border-amber-400 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
