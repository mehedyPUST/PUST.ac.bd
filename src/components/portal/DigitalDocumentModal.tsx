'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Download, ExternalLink, Printer, ShieldCheck, X } from 'lucide-react';
import { PustCrest } from '../PustCrest';
import { PORTAL_ROLE } from './portalTheme';

export type DigitalDocumentKind =
  | 'certificate'
  | 'admit_card'
  | 'library_card'
  | 'hall_clearance'
  | 'receipt'
  | 'transcript';

export interface DigitalDocumentData {
  kind: DigitalDocumentKind;
  serialCode: string;
  verificationHash?: string;
  title: string;
  subtitle: string;
  holderName: string;
  academicId: string;
  departmentCode: string;
  session?: string;
  issuedAt: string;
  issuedBy: string;
  statusLabel: string;
  rows: Array<{ label: string; value: string }>;
  tableHeaders?: string[];
  tableRows?: string[][];
  footerNote?: string;
}

interface DigitalDocumentModalProps {
  doc: DigitalDocumentData | null;
  onClose: () => void;
  onOpenVerify?: (code: string) => void;
}

function buildDeterministicMatrix(seedStr: string, size = 13): boolean[][] {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const border = r === 0 || r === 4 || c === 0 || c === 4;
        const center = r === 2 && c === 2;
        grid[r0 + r][c0 + c] = border || center;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 5);
  drawFinder(size - 5, 0);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 6 && c < 6;
      const inTopRight = r < 6 && c >= size - 6;
      const inBottomLeft = r >= size - 6 && c < 6;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      h ^= (r * 31 + c * 17) & 0xff;
      h = Math.imul(h, 16777619);
      grid[r][c] = (h >>> 0) % 2 === 0;
    }
  }
  return grid;
}

export function VerificationQrSvg({ seed, size = 84 }: { seed: string; size?: number }) {
  const matrix = useMemo(() => buildDeterministicMatrix(seed, 13), [seed]);
  const cell = size / 13;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`Verification QR code for ${seed}`}
      className="bg-white p-1 border border-slate-200 rounded-lg shrink-0"
    >
      {matrix.map((row, rIdx) =>
        row.map((filled, cIdx) =>
          filled ? (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={cIdx * cell}
              y={rIdx * cell}
              width={cell}
              height={cell}
              fill="#0F172A"
            />
          ) : null
        )
      )}
    </svg>
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function DigitalDocumentModal({ doc, onClose, onOpenVerify }: DigitalDocumentModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!doc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [doc, onClose]);

  if (!doc) return null;

  const computedHash =
    doc.verificationHash ||
    `SHA256-${doc.serialCode.replace(/[^A-Z0-9]/gi, '').slice(0, 12).toUpperCase()}`;

  function handleCopySerial() {
    if (!doc) return;
    navigator.clipboard?.writeText(doc.serialCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadHtml() {
    if (!doc) return;
    const rowsHtml = doc.rows
      .map(
        (r) =>
          `<tr><th style="text-align:left;padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;width:36%;font-size:12px;color:#334155;">${escapeHtml(
            r.label
          )}</th><td style="padding:8px 12px;border:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${escapeHtml(
            r.value
          )}</td></tr>`
      )
      .join('');

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const tableHtml =
      doc.tableHeaders && doc.tableRows
        ? `<table style="width:100%;border-collapse:collapse;margin-top:18px;">
            <thead><tr>${doc.tableHeaders
              .map(
                (h) =>
                  `<th style="text-align:left;padding:8px 10px;border:1px solid #cbd5e1;background:#064e3b;color:#ffffff;font-size:11px;text-transform:uppercase;">${escapeHtml(
                    h
                  )}</th>`
              )
              .join('')}</tr></thead>
            <tbody>${doc.tableRows
              .map(
                (row) =>
                  `<tr>${row
                    .map(
                      (cell) =>
                        `<td style="padding:8px 10px;border:1px solid #e2e8f0;font-size:12px;color:#0f172a;">${escapeHtml(
                          cell
                        )}</td>`
                    )
                    .join('')}</tr>`
              )
              .join('')}</tbody>
          </table>`
        : '';

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(doc.serialCode)} — ${escapeHtml(doc.title)}</title>
</head>
<body style="font-family:Georgia,serif;background:#f8fafc;padding:32px;color:#334155;">
  <div style="max-width:780px;margin:0 auto;background:#ffffff;border:2px solid #047857;padding:36px;">
    <div style="border-bottom:2px solid #cbd5e1;padding-bottom:18px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;">
      <div style="display:flex;align-items:flex-start;gap:14px;">
        <img src="${origin}/assets/pust-logo.png" alt="PUST Official Logo" style="height:56px;width:auto;object-fit:contain;" />
        <div>
          <div style="font-family:sans-serif;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#047857;font-weight:700;">Pabna University of Science and Technology</div>
          <h1 style="margin:6px 0 4px;font-size:24px;color:#0f172a;">${escapeHtml(doc.title)}</h1>
          <p style="margin:0;font-family:sans-serif;font-size:13px;color:#64748b;">${escapeHtml(doc.subtitle)}</p>
        </div>
      </div>
      <div style="text-align:right;font-family:monospace;font-size:12px;">
        <div style="font-weight:700;color:#047857;">${escapeHtml(doc.serialCode)}</div>
        <div style="color:#64748b;margin-top:4px;">${escapeHtml(doc.statusLabel)}</div>
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-family:sans-serif;">
      <tr><th style="text-align:left;padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;width:36%;font-size:12px;color:#334155;">Student / Holder</th><td style="padding:8px 12px;border:1px solid #e2e8f0;font-size:13px;font-weight:600;color:#0f172a;">${escapeHtml(doc.holderName)}</td></tr>
      <tr><th style="text-align:left;padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-size:12px;color:#334155;">Academic ID</th><td style="padding:8px 12px;border:1px solid #e2e8f0;font-size:13px;font-family:monospace;color:#0f172a;">${escapeHtml(doc.academicId)}</td></tr>
      <tr><th style="text-align:left;padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-size:12px;color:#334155;">Department</th><td style="padding:8px 12px;border:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${escapeHtml(doc.departmentCode)}${doc.session ? ` (${escapeHtml(doc.session)})` : ''}</td></tr>
      ${rowsHtml}
    </table>
    ${tableHtml}
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e2e8f0;font-family:sans-serif;font-size:11px;color:#64748b;display:flex;justify-content:space-between;gap:16px;">
      <div>Issued by: <strong style="color:#0f172a;">${escapeHtml(doc.issuedBy)}</strong> on ${escapeHtml(doc.issuedAt)}</div>
      <div style="font-family:monospace;">Hash: ${escapeHtml(computedHash)}</div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.serialCode}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overscroll-contain print:static print:bg-white print:p-0 ${PORTAL_ROLE.modalBackdrop}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-doc-title"
      onClick={onClose}
    >
      <div
        className={`print-only-document w-full max-w-2xl rounded-t-3xl sm:rounded-xl shadow-2xl overflow-y-auto overscroll-contain max-h-[92dvh] sm:my-auto print:max-h-none print:bg-white print:text-slate-900 print:shadow-none print:border-2 print:border-[var(--app-accent)] print:rounded-none ${PORTAL_ROLE.modal}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`print:hidden sm:hidden flex justify-center pt-2.5 pb-0.5 ${PORTAL_ROLE.banner}`} aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--app-border-strong)]" />
        </div>
        {/* Toolbar hidden when printing */}
        <div className={`print:hidden px-4 sm:px-6 py-2.5 sm:py-3.5 border-b ${PORTAL_ROLE.dividerSubtle} flex items-center justify-between gap-2 ${PORTAL_ROLE.banner}`}>
          <div className={`flex items-center gap-2 min-w-0 text-xs font-medium ${PORTAL_ROLE.heading}`}>
            <ShieldCheck className={`w-4 h-4 shrink-0 ${PORTAL_ROLE.iconMetric}`} />
            <span className="hidden sm:inline truncate">Official Verified Digital Record</span>
            <span className="sm:hidden truncate">Verified Record</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium rounded-xl sm:rounded-lg whitespace-nowrap active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>
                Print<span className="hidden min-[400px]:inline"> / PDF</span>
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium rounded-xl sm:rounded-lg whitespace-nowrap active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>
                Download<span className="hidden min-[400px]:inline"> Copy</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document viewer"
              className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Official Document Body */}
        <div className="p-4 sm:p-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-8 space-y-5 sm:space-y-6">
          <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b pb-5 ${PORTAL_ROLE.dividerSubtle}`}>
            <div className="flex items-start gap-3.5">
              <PustCrest size={48} className="shrink-0 mt-0.5" />
              <div>
                <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${PORTAL_ROLE.link}`}>
                  Pabna University of Science and Technology
                </p>
                <h2
                  id="digital-doc-title"
                  className={`font-serif text-xl sm:text-2xl font-medium mt-1 print:text-slate-900 ${PORTAL_ROLE.heading}`}
                >
                  {doc.title}
                </h2>
                <p className={`text-xs mt-0.5 print:text-slate-500 ${PORTAL_ROLE.secondary}`}>
                  {doc.subtitle}
                </p>
              </div>
            </div>
            <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1.5 shrink-0">
              <VerificationQrSvg seed={`${doc.serialCode}:${computedHash}`} size={76} />
              <div className="text-left sm:text-right">
                <button
                  type="button"
                  onClick={handleCopySerial}
                  className={`inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-2 -mx-2 rounded-lg font-mono text-xs font-semibold cursor-pointer ${PORTAL_ROLE.link}`}
                  title="Copy serial code"
                >
                  {doc.serialCode}
                  {copied && <Check className={`w-3 h-3 ${PORTAL_ROLE.iconBrand}`} />}
                </button>
                <p className="mt-0.5 text-left sm:text-right">
                  <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${PORTAL_ROLE.badgeTint}`}>
                    {doc.statusLabel}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className={`p-3.5 rounded-xl print:bg-slate-50 ${PORTAL_ROLE.calloutHonor}`}>
              <span className={`text-[11px] uppercase tracking-wider font-semibold ${PORTAL_ROLE.secondary}`}>
                Holder Name
              </span>
              <p className={`font-semibold mt-0.5 print:text-slate-900 ${PORTAL_ROLE.heading}`}>
                {doc.holderName}
              </p>
            </div>
            <div className={`p-3.5 rounded-xl print:bg-slate-50 ${PORTAL_ROLE.calloutWarning}`}>
              <span className={`text-[11px] uppercase tracking-wider font-semibold ${PORTAL_ROLE.secondary}`}>
                Academic ID &amp; Department
              </span>
              <p className={`font-mono font-semibold mt-0.5 tabular-nums print:text-slate-900 ${PORTAL_ROLE.heading}`}>
                {doc.academicId} · {doc.departmentCode}
                {doc.session ? ` (${doc.session})` : ''}
              </p>
            </div>
          </div>

          <div className={`rounded-xl overflow-hidden divide-y divide-[var(--color-border-default)] ${PORTAL_ROLE.cardSubtle}`}>
            {doc.rows.map((r) => (
              <div
                key={r.label}
                className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 text-xs print:bg-white"
              >
                <span className={PORTAL_ROLE.secondary}>{r.label}</span>
                <span className={`font-medium sm:text-right tabular-nums break-words print:text-slate-900 ${PORTAL_ROLE.heading}`}>
                  {r.value}
                </span>
              </div>
            ))}
          </div>

          {doc.tableHeaders && doc.tableRows && doc.tableRows.length > 0 && (
            <div className={`rounded-xl overflow-hidden ${PORTAL_ROLE.card}`}>
              {/* Mobile Key-Value Breakdown (< md, hidden on print) */}
              <div className="md:hidden print:hidden divide-y divide-[var(--color-border-default)] text-xs">
                {doc.tableRows.map((row, idx) => (
                  <div key={`m-row-${idx}`} className="p-3.5 space-y-1.5">
                    {row.map((cell, cIdx) => (
                      <div key={cIdx} className="flex items-start justify-between gap-3">
                        <span className={`font-mono text-[10px] uppercase tracking-wider shrink-0 ${PORTAL_ROLE.secondary}`}>
                          {doc.tableHeaders?.[cIdx] ?? `Col ${cIdx + 1}`}
                        </span>
                        <span className={`text-right tabular-nums break-words ${cIdx === 0 ? `font-semibold ${PORTAL_ROLE.heading}` : PORTAL_ROLE.body}`}>
                          {cell}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Desktop & Print Table (>= md or print) */}
              <div className="hidden md:block print:block overflow-x-auto">
                <table className="w-full min-w-[460px] text-left border-collapse text-xs">
                  <thead>
                    <tr className={`text-[11px] uppercase tracking-wider ${PORTAL_ROLE.tableHead}`}>
                      {doc.tableHeaders.map((h) => (
                        <th key={h} className="px-3.5 py-2.5 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {doc.tableRows.map((row, idx) => (
                      <tr key={idx} className={PORTAL_ROLE.row}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3.5 py-2.5 tabular-nums print:text-slate-900 ${PORTAL_ROLE.body}`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className={`pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.secondary}`}>
            <div>
              <p>
                Authorized by{' '}
                <strong className={PORTAL_ROLE.heading}>
                  {doc.issuedBy}
                </strong>{' '}
                · <span className="tabular-nums">{doc.issuedAt}</span>
              </p>
              <p className="font-mono text-[11px] mt-0.5">
                Digest: {computedHash}
              </p>
              {doc.footerNote && <p className="text-[11px] mt-1">{doc.footerNote}</p>}
            </div>
            {onOpenVerify && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVerify(doc.serialCode);
                }}
                className={`print:hidden inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-2 -mx-2 sm:mx-0 sm:px-0 rounded-lg text-xs font-semibold whitespace-nowrap self-start sm:self-auto cursor-pointer ${PORTAL_ROLE.link}`}
              >
                Verify Publicly <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
