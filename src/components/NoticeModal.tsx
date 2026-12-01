'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Pencil,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { detectAttachmentType, isSafeMediaUrl } from '../lib/media';
import type { AuthUser, NoticeRecord } from '../types/pust';
import { ResilientImage } from './ResilientImage';

interface NoticeModalProps {
  notice: NoticeRecord | null;
  onClose: () => void;
  user: AuthUser | null;
  isBookmarked: boolean;
  onToggleBookmark: (notice: NoticeRecord) => void;
  onDeleteNotice?: (id: string) => Promise<void> | void;
  onOpenPortal: () => void;
  editMode?: boolean;
  onEditNotice?: (notice: NoticeRecord) => void;
}

export function NoticeModal({
  notice,
  onClose,
  user,
  isBookmarked,
  onToggleBookmark,
  onDeleteNotice,
  onOpenPortal,
  editMode = false,
  onEditNotice,
}: NoticeModalProps) {
  const [showInlinePdf, setShowInlinePdf] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setShowInlinePdf(false);
    setConfirmDelete(false);
    setDeleting(false);
    setDeleteError(null);
    setCopiedRef(false);
  }, [notice?.id]);

  useEffect(() => {
    if (!notice) return;
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !deleting) onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      returnFocusRef.current?.focus();
    };
  }, [notice, deleting, onClose]);

  if (!notice) return null;

  async function handleConfirmDeleteClick() {
    if (!notice || !onDeleteNotice) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteNotice(notice.id);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to remove notice.');
    } finally {
      setDeleting(false);
    }
  }

  const safeAttachmentUrl =
    notice.attachmentUrl && isSafeMediaUrl(notice.attachmentUrl) ? notice.attachmentUrl : null;
  const attachmentKind = detectAttachmentType(
    safeAttachmentUrl || notice.attachmentName || '',
    notice.attachmentType
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-modal-title"
      onClick={() => {
        if (!deleting) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl rounded-t-3xl sm:rounded-2xl modal-surface-gradient border border-[var(--app-border-strong)] shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[var(--app-surface-2)]">
          <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[var(--app-border-strong)]" />
        </div>
        <div className="flex items-start justify-between gap-3 sm:gap-6 px-4 sm:px-6 pt-2.5 pb-4 sm:py-5 border-b border-[var(--app-border)] bg-[var(--app-surface-2)]">
          <div className="min-w-0">
            <p className="font-mono text-xs tracking-wider uppercase text-[var(--app-accent-text)] tabular-nums font-semibold">
              {notice.referenceNo} · {notice.category} · {notice.publishedAt}
            </p>
            <h3
              id="notice-modal-title"
              className="font-serif text-lg sm:text-2xl font-medium text-[var(--app-text)] mt-1.5 leading-snug"
            >
              {notice.title}
            </h3>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            disabled={deleting}
            onClick={onClose}
            aria-label="Close circular"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-3)] active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
          <div className="text-xs text-[var(--app-text-muted)] border-b border-[var(--app-border)] pb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              Issued by:{' '}
              <span className="font-medium text-[var(--app-text)]">
                {notice.authorName || notice.departmentCode}
              </span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              Unit: <span className="font-mono">{notice.departmentCode}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1 print:hidden">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(notice.referenceNo);
                    setCopiedRef(true);
                    window.setTimeout(() => setCopiedRef(false), 2000);
                  } catch {
                    // Clipboard unavailable
                  }
                }}
                className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 sm:px-2.5 rounded-lg text-xs font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:bg-[var(--app-surface-2)] cursor-pointer transition-colors"
              >
                {copiedRef ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                    Copied Memo
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Memo
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 sm:px-2.5 rounded-lg text-xs font-medium text-[var(--app-accent-text)] hover:bg-[var(--app-surface-2)] cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Circular
              </button>
            </div>
          </div>

          <span className="sr-only" aria-live="polite">
            {copiedRef ? `Copied memo reference ${notice.referenceNo}` : ''}
          </span>

          <p className="text-[15px] font-medium text-[var(--app-text)] leading-relaxed pust-prose-measure">
            {notice.summary}
          </p>
          <p className="text-[15px] text-[var(--app-text-secondary)] leading-relaxed whitespace-pre-line pust-prose-measure">
            {notice.body}
          </p>

          {(notice.attachmentName || safeAttachmentUrl) && (
            <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--app-text-faint)]">
                      Official Attachment{attachmentKind === 'pdf' ? ' (PDF)' : attachmentKind === 'image' ? ' (Image)' : ''}
                    </p>
                    <p className="text-xs font-mono font-medium text-[var(--app-text)] truncate">
                      {notice.attachmentName || 'Circular Document'}
                    </p>
                  </div>
                </div>
                {safeAttachmentUrl && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {attachmentKind === 'pdf' && (
                      <button
                        type="button"
                        onClick={() => setShowInlinePdf((prev) => !prev)}
                        className="min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {showInlinePdf ? 'Hide Preview' : 'Preview PDF'}
                      </button>
                    )}
                    <a
                      href={safeAttachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] transition-colors whitespace-nowrap"
                    >
                      {attachmentKind === 'pdf' ? (
                        <>
                          <FileDown className="w-3.5 h-3.5" />
                          Open / Download PDF
                        </>
                      ) : (
                        <>
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open Full File
                        </>
                      )}
                    </a>
                  </div>
                )}
              </div>

              {safeAttachmentUrl && attachmentKind === 'image' && (
                <ResilientImage
                  src={safeAttachmentUrl}
                  alt={notice.attachmentName || notice.title}
                  className="w-full max-h-96 object-contain"
                  containerClassName="w-full"
                  frameClassName="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)]"
                  fallbackMinHeightClassName="min-h-[180px]"
                />
              )}

              {safeAttachmentUrl && attachmentKind === 'pdf' && showInlinePdf && (
                <iframe
                  src={safeAttachmentUrl}
                  title={notice.attachmentName || notice.title}
                  className="w-full h-96 rounded-lg border border-[var(--app-border)] bg-white"
                />
              )}
            </div>
          )}

          {deleteError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] text-xs font-medium text-[var(--app-danger-text)]"
            >
              {deleteError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--app-border)]">
            <div className="flex flex-wrap items-center gap-2.5">
              {user ? (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(notice)}
                  className={`min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isBookmarked
                      ? 'bg-[var(--app-accent-dim)] border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                      : 'bg-[var(--app-surface-2)] border-[var(--app-border-strong)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)]'
                  }`}
                >
                  {isBookmarked ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  {isBookmarked ? 'Saved' : 'Save Circular'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPortal();
                  }}
                  className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" />
                  Sign in to Save
                </button>
              )}

              {user?.role === 'admin' && editMode && onEditNotice && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditNotice(notice);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border border-[var(--app-warning-border)] bg-[var(--app-warning-bg)] text-[var(--app-warning-text)] hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Edit Circular
                </button>
              )}

              {onDeleteNotice &&
                user &&
                (user.role === 'admin' ||
                  user.role === 'registrar' ||
                  user.role === 'vc' ||
                  (user.role === 'chairman' &&
                    notice.departmentCode.toUpperCase() === user.departmentCode.toUpperCase())) && (
                confirmDelete ? (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleConfirmDeleteClick()}
                      className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--app-danger)] text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-4 h-4" />
                      {deleting ? 'Removing...' : 'Confirm Remove'}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => {
                        setConfirmDelete(false);
                        setDeleteError(null);
                      }}
                      className="min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(true);
                      setDeleteError(null);
                    }}
                    className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] text-[var(--app-danger-text)] hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-5 py-2.5 sm:py-2 rounded-xl sm:rounded-lg text-sm font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              Done Reading
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
