'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Pause, Play, Radio } from 'lucide-react';
import { buildBreakingNewsFeed, type BreakingNewsItem } from '../lib/breakingNews';
import type { GalleryItemRecord, NoticeRecord, SeminarItem } from '../types/pust';

interface BreakingNewsTickerProps {
  notices: NoticeRecord[];
  galleryItems: GalleryItemRecord[];
  seminars?: SeminarItem[];
  loading?: boolean;
  onSelectNotice: (notice: NoticeRecord) => void;
  onSelectEvent?: (event: GalleryItemRecord) => void;
}

export function BreakingNewsTicker({
  notices,
  galleryItems,
  seminars = [],
  loading = false,
  onSelectNotice,
  onSelectEvent,
}: BreakingNewsTickerProps) {
  const [paused, setPaused] = useState(false);

  const items = useMemo(
    () =>
      buildBreakingNewsFeed({
        notices,
        galleryItems,
        seminars,
        maxItems: 8,
      }),
    [notices, galleryItems, seminars]
  );

  if (loading && items.length === 0) {
    return (
      <section
        aria-label="Latest university news and notices"
        className="border-b border-[var(--app-border)] bg-[var(--app-surface)] print:hidden"
      >
        <div className="pust-container h-10 flex items-center gap-3">
          <div className="h-4 w-16 rounded bg-[var(--app-surface-2)]" />
          <div className="h-3.5 flex-1 max-w-md rounded bg-[var(--app-surface-2)]" />
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return null;
  }

  function renderTickerItem(item: BreakingNewsItem, duplicateCopy: boolean) {
    const tagToneClass =
      item.kind === 'notice'
        ? 'text-[var(--app-chip-cerulean-fg)]'
        : item.kind === 'event'
        ? 'text-[var(--app-chip-violet-fg)]'
        : 'text-[var(--app-chip-gold-fg)]';
    const content = (
      <>
        <span className={`text-[11px] font-semibold tracking-wide ${tagToneClass}`}>
          {item.tag}
        </span>
        {item.dateLabel && (
          <>
            <span aria-hidden="true" className="text-[var(--app-border-strong)] text-xs">
              /
            </span>
            <span className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
              {item.dateLabel}
            </span>
          </>
        )}
        <span className="text-xs sm:text-[13px] font-medium text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] group-hover:underline underline-offset-4 transition-colors">
          {item.title}
        </span>
      </>
    );

    if (item.kind === 'notice' && item.notice) {
      const targetNotice = item.notice;
      return (
        <button
          type="button"
          onClick={() => onSelectNotice(targetNotice)}
          tabIndex={duplicateCopy ? -1 : 0}
          className="group inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          {content}
        </button>
      );
    }

    if (item.kind === 'event' && item.event && onSelectEvent) {
      const targetEvent = item.event;
      return (
        <button
          type="button"
          onClick={() => onSelectEvent(targetEvent)}
          tabIndex={duplicateCopy ? -1 : 0}
          className="group inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          {content}
        </button>
      );
    }

    return (
      <Link
        href={item.href || '/notices'}
        tabIndex={duplicateCopy ? -1 : 0}
        className="group inline-flex items-center gap-2 whitespace-nowrap"
      >
        {content}
      </Link>
    );
  }

  return (
    <section
      aria-label="Latest university news and notices"
      data-breaking-ticker="true"
      className="border-b border-[var(--app-border)] bg-gradient-to-r from-[var(--app-chip-primary-bg)]/45 via-[var(--app-surface)] to-[var(--app-chip-cerulean-bg)]/40 print:hidden"
    >
      <div className="pust-container">
        <div className="flex items-center h-11 sm:h-10">
          {/* Editorial Bulletin Marker */}
          <div
            title="Latest university bulletins"
            className="shrink-0 h-full pr-2.5 sm:pr-4 border-r border-[var(--app-border)] inline-flex items-center gap-1.5 sm:gap-2"
          >
            <Radio className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0" />
            <span className="sr-only min-[380px]:not-sr-only text-[11px] sm:text-xs font-semibold tracking-wide text-[var(--app-text)] whitespace-nowrap">
              Latest
            </span>
          </div>

          {/* Scrolling Ticker Track */}
          <div className="pust-ticker-wrap flex-1 min-w-0 h-full overflow-hidden relative flex items-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-5 sm:w-6 bg-gradient-to-r from-[var(--app-surface)] to-transparent z-10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-7 sm:w-8 bg-gradient-to-l from-[var(--app-surface)] to-transparent z-10"
            />

            <div
              data-paused={paused ? 'true' : 'false'}
              className="pust-ticker-track flex items-center w-max px-3 sm:px-4"
            >
              {[0, 1].map((copyIndex) => {
                const isDuplicate = copyIndex === 1;
                return (
                  <div
                    key={copyIndex}
                    aria-hidden={isDuplicate ? 'true' : undefined}
                    className="flex items-center shrink-0"
                  >
                    {items.map((item) => (
                      <Fragment key={`${copyIndex}-${item.id}`}>
                        {renderTickerItem(item, isDuplicate)}
                        <span
                          aria-hidden="true"
                          className="mx-4 sm:mx-5 text-xs text-[var(--app-border-strong)] select-none"
                        >
                          ·
                        </span>
                      </Fragment>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subtle Hairline Controls & Notices Link */}
          <div className="shrink-0 h-full flex items-center border-l border-[var(--app-border)] pl-1 sm:pl-2 gap-1">
            <button
              type="button"
              onClick={() => setPaused((prev) => !prev)}
              aria-label={paused ? 'Resume latest news ticker' : 'Pause latest news ticker'}
              aria-pressed={paused}
              title={paused ? 'Resume ticker' : 'Pause ticker'}
              className={`min-w-[44px] min-h-[44px] w-11 h-11 sm:w-8 sm:h-8 sm:min-w-0 sm:min-h-0 rounded-lg inline-flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                paused
                  ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]'
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-2)]'
              }`}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <Link
              href="/notices"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 h-8 rounded-md text-xs font-semibold text-[var(--app-accent-text)] hover:bg-[var(--app-surface-2)] whitespace-nowrap transition-colors"
            >
              <span>All Notices</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
