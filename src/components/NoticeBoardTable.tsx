'use client';

import type { RefObject } from 'react';
import { ArrowRight, FileDown, Paperclip, Pin } from 'lucide-react';
import { detectAttachmentType, isSafeMediaUrl } from '../lib/media';
import type { NoticeRecord } from '../types/pust';
import { EditTriggerButton } from './EditTriggerButton';

interface NoticeBoardTableProps {
  notices: NoticeRecord[];
  noticesBoardRef: RefObject<HTMLDivElement | null>;
  onSelectNotice: (notice: NoticeRecord) => void;
}

export function NoticeBoardTable({
  notices,
  noticesBoardRef,
  onSelectNotice,
}: NoticeBoardTableProps) {
  return (
    <div
      ref={noticesBoardRef}
      className="editable-region mt-6 rounded-2xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[var(--app-shadow)] overflow-hidden"
    >
      <div className="px-5 py-3 border-b border-[var(--app-border)] bg-[var(--app-surface-2)] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono uppercase tracking-wider font-semibold text-[var(--app-text-secondary)]">
          Official Notice Register
        </span>
        <span className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
          {notices.length} {notices.length === 1 ? 'Circular Listed' : 'Circulars Listed'} · Click
          any row or &ldquo;Read&rdquo; for full circular
        </span>
      </div>

      {/* Mobile Circular Cards (< md) */}
      <div className="md:hidden divide-y divide-[var(--app-border)]">
        {notices.map((notice, idx) => {
          const safeAttachmentUrl =
            notice.attachmentUrl && isSafeMediaUrl(notice.attachmentUrl)
              ? notice.attachmentUrl
              : null;
          const attachmentKind = detectAttachmentType(
            safeAttachmentUrl || notice.attachmentName || '',
            notice.attachmentType
          );
          const boardLabel =
            notice.boardScope === 'central'
              ? 'Central Board'
              : notice.targetCourseCode
              ? `${notice.departmentCode} · ${notice.targetCourseCode}`
              : `${notice.departmentCode} Dept.`;

          return (
            <article
              key={`mobile-${notice.id}`}
              data-gsap-notice-row
              className={`p-3.5 space-y-2 transition-colors active:bg-[var(--app-surface-2)]/70 ${
                idx % 2 === 0
                  ? 'bg-[var(--app-surface)]'
                  : 'bg-[var(--app-surface-2)]/55'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums">
                <span className="font-semibold text-[var(--app-accent-text)] uppercase tracking-wide">
                  {String(idx + 1).padStart(2, '0')} · {notice.category}
                </span>
                <span className="text-[var(--app-text-secondary)] font-medium">
                  {notice.publishedAt}
                </span>
              </div>

              {(notice.pinned ||
                notice.visibility === 'registered' ||
                notice.targetSession ||
                boardLabel) && (
                <p className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-[var(--app-text-muted)] font-medium">{boardLabel}</span>
                  {notice.pinned && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 uppercase tracking-wider font-semibold text-[var(--app-accent-text)]">
                        <Pin className="w-3 h-3" />
                        Pinned
                      </span>
                    </>
                  )}
                  {notice.visibility === 'registered' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase tracking-wider font-semibold text-[var(--app-warning-text)]">
                        Registered Only
                      </span>
                    </>
                  )}
                  {notice.targetSession && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Session {notice.targetSession}</span>
                    </>
                  )}
                </p>
              )}

              <button
                type="button"
                onClick={() => onSelectNotice(notice)}
                className="font-serif text-[15px] font-semibold text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline underline-offset-4 leading-snug text-left cursor-pointer block w-full"
              >
                {notice.title}
              </button>

              <p className="text-xs text-[var(--app-text-muted)] leading-relaxed line-clamp-2">
                {notice.summary}
              </p>

              <div className="text-[11px] text-[var(--app-text-faint)] space-y-0.5 pt-0.5">
                <p className="font-mono font-medium text-[var(--app-text-secondary)] tabular-nums break-words">
                  Ref: {notice.referenceNo}
                </p>
                <p>{notice.authorName}</p>
              </div>

              {(notice.attachmentName || safeAttachmentUrl) && (
                <div>
                  {safeAttachmentUrl ? (
                    <a
                      href={safeAttachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--app-accent-text)] hover:underline break-all"
                    >
                      <Paperclip className="w-3 h-3 shrink-0" />
                      <span>
                        {notice.attachmentName ||
                          `Attachment (${attachmentKind.toUpperCase()})`}
                      </span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--app-text-faint)]">
                      <Paperclip className="w-3 h-3 shrink-0" />
                      <span>{notice.attachmentName}</span>
                    </span>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-[var(--app-border)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <EditTriggerButton
                    target={{ kind: 'notice', notice }}
                    label="Edit"
                    variant="compact"
                  />
                  {safeAttachmentUrl && (
                    <a
                      href={safeAttachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open attachment for ${notice.title}`}
                      className="inline-flex items-center justify-center gap-1 px-3 min-h-[44px] rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-xs font-medium text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] active:scale-95 transition-all"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>File</span>
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectNotice(notice)}
                  className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl border border-[var(--app-accent-border)] bg-[var(--app-accent-dim)]/50 text-xs font-semibold text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Read Circular</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop Official Register Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-[var(--app-border-strong)] bg-[var(--app-surface-2)]/80 divide-x divide-[var(--app-border)] font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--app-text-secondary)]">
              <th scope="col" className="py-3.5 px-4 w-16 text-center whitespace-nowrap">
                S.N.
              </th>
              <th scope="col" className="py-3.5 px-4 w-32 whitespace-nowrap">
                Date
              </th>
              <th scope="col" className="py-3.5 px-4 w-44 whitespace-nowrap">
                Category &amp; Board
              </th>
              <th scope="col" className="py-3.5 px-5 min-w-[300px]">
                Official Circular
              </th>
              <th scope="col" className="py-3.5 px-4 w-52 whitespace-nowrap">
                Memo Reference
              </th>
              <th scope="col" className="py-3.5 px-4 w-40 text-right whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--app-border)] text-sm">
            {notices.map((notice, idx) => {
              const safeAttachmentUrl =
                notice.attachmentUrl && isSafeMediaUrl(notice.attachmentUrl)
                  ? notice.attachmentUrl
                  : null;
              const attachmentKind = detectAttachmentType(
                safeAttachmentUrl || notice.attachmentName || '',
                notice.attachmentType
              );
              const boardLabel =
                notice.boardScope === 'central'
                  ? 'Central Board'
                  : notice.targetCourseCode
                  ? `${notice.departmentCode} · ${notice.targetCourseCode}`
                  : `${notice.departmentCode} Dept.`;

              return (
                <tr
                  key={notice.id}
                  data-gsap-notice-row
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('a, button')) return;
                    onSelectNotice(notice);
                  }}
                  className={`divide-x divide-[var(--app-border)] transition-colors hover:bg-[var(--app-accent-dim)]/30 cursor-pointer group ${
                    idx % 2 === 0
                      ? 'bg-[var(--app-surface)]'
                      : 'bg-[var(--app-surface-2)]/55'
                  }`}
                >
                  <td className="py-4 px-4 text-center font-mono text-xs font-semibold text-[var(--app-text-faint)] tabular-nums align-top">
                    {String(idx + 1).padStart(2, '0')}
                  </td>

                  <td className="py-4 px-4 font-mono text-xs font-medium text-[var(--app-text-secondary)] tabular-nums whitespace-nowrap align-top">
                    {notice.publishedAt}
                  </td>

                  <td className="py-4 px-4 align-top space-y-1">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[var(--app-accent-text)] leading-tight">
                      {notice.category}
                    </p>
                    <p className="text-xs text-[var(--app-text-muted)]">{boardLabel}</p>
                  </td>

                  <td className="py-4 px-5 align-top space-y-1.5">
                    {(notice.pinned ||
                      notice.visibility === 'registered' ||
                      notice.targetSession) && (
                      <p className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {notice.pinned && (
                          <span className="inline-flex items-center gap-1 uppercase tracking-wider font-semibold text-[var(--app-accent-text)]">
                            <Pin className="w-3 h-3" />
                            Pinned
                          </span>
                        )}
                        {notice.visibility === 'registered' && (
                          <>
                            {notice.pinned && <span aria-hidden="true">·</span>}
                            <span className="uppercase tracking-wider font-semibold text-[var(--app-warning-text)]">
                              Registered Only
                            </span>
                          </>
                        )}
                        {notice.targetSession && (
                          <>
                            {(notice.pinned || notice.visibility === 'registered') && (
                              <span aria-hidden="true">·</span>
                            )}
                            <span>Session {notice.targetSession}</span>
                          </>
                        )}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectNotice(notice)}
                      className="font-serif text-base sm:text-[17px] font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] hover:underline underline-offset-4 leading-snug text-left cursor-pointer block"
                    >
                      {notice.title}
                    </button>

                    <p className="text-xs sm:text-sm text-[var(--app-text-muted)] leading-relaxed line-clamp-2 max-w-[66ch]">
                      {notice.summary}
                    </p>

                    {(notice.attachmentName || safeAttachmentUrl) && (
                      <div className="pt-0.5">
                        {safeAttachmentUrl ? (
                          <a
                            href={safeAttachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--app-accent-text)] hover:underline"
                          >
                            <Paperclip className="w-3 h-3 shrink-0" />
                            <span>
                              {notice.attachmentName ||
                                `Attachment (${attachmentKind.toUpperCase()})`}
                            </span>
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--app-text-faint)]">
                            <Paperclip className="w-3 h-3 shrink-0" />
                            <span>{notice.attachmentName}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="py-4 px-4 align-top">
                    <p className="font-mono text-xs font-medium text-[var(--app-text-secondary)] tabular-nums break-words">
                      {notice.referenceNo}
                    </p>
                    <p className="text-[11px] text-[var(--app-text-faint)] mt-1">
                      {notice.authorName}
                    </p>
                  </td>

                  <td className="py-4 px-4 text-right whitespace-nowrap align-top">
                    <div className="inline-flex items-center justify-end gap-2">
                      <EditTriggerButton
                        target={{ kind: 'notice', notice }}
                        label="Edit"
                        variant="compact"
                      />
                      {safeAttachmentUrl && (
                        <a
                          href={safeAttachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open attachment for ${notice.title}`}
                          title="Open Attachment"
                          className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectNotice(notice)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg border border-[var(--app-accent-border)] bg-[var(--app-accent-dim)]/50 text-xs font-semibold text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Read
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
