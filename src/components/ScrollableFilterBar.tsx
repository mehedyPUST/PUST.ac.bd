'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ScrollableFilterBarProps {
  children: React.ReactNode;
  as?: 'div' | 'nav';
  role?: string;
  'aria-label'?: string;
  /** Applied to the outer container (e.g. tray background/border or wrapper alignment). */
  className?: string;
  /** Applied to the scrollable inner flex track (e.g. gap-1.5, sm:flex-wrap). */
  trackClassName?: string;
  /**
   * 'tray' renders the consecutive < > buttons flush inside a segmented tray bar.
   * 'plain' renders a crisp bordered segmented < > control pair next to unboxed filter buttons.
   */
  variant?: 'tray' | 'plain';
  /** Optional ref forwarded to the inner scrollable element. */
  scrollRef?: React.Ref<HTMLDivElement>;
}

export function ScrollableFilterBar({
  children,
  as = 'div',
  role,
  'aria-label': ariaLabel,
  className = '',
  trackClassName = 'gap-1.5',
  variant = 'plain',
  scrollRef,
}: ScrollableFilterBarProps) {
  const internalTrackRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
  });

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      internalTrackRef.current = node;
      if (!scrollRef) return;
      if (typeof scrollRef === 'function') {
        scrollRef(node);
      } else {
        (scrollRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [scrollRef]
  );

  const measure = useCallback(() => {
    const el = internalTrackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasOverflow = maxScroll > 3;
    const canScrollLeft = hasOverflow && el.scrollLeft > 2;
    const canScrollRight = hasOverflow && el.scrollLeft < maxScroll - 2;

    setScrollState((prev) =>
      prev.hasOverflow === hasOverflow &&
      prev.canScrollLeft === canScrollLeft &&
      prev.canScrollRight === canScrollRight
        ? prev
        : { hasOverflow, canScrollLeft, canScrollRight }
    );
  }, []);

  useEffect(() => {
    const el = internalTrackRef.current;
    if (!el) return;

    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    scheduleMeasure();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMeasure) : null;
    resizeObserver?.observe(el);

    const mutationObserver =
      typeof MutationObserver !== 'undefined' ? new MutationObserver(scheduleMeasure) : null;
    mutationObserver?.observe(el, { childList: true, subtree: true, characterData: true });

    window.addEventListener('resize', scheduleMeasure);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [measure]);

  function scrollByDirection(direction: -1 | 1) {
    const el = internalTrackRef.current;
    if (!el) return;
    const step = Math.min(320, Math.max(140, Math.round(el.clientWidth * 0.65)));
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }

  const { hasOverflow, canScrollLeft, canScrollRight } = scrollState;

  const edgeFadeMask = hasOverflow
    ? canScrollLeft && canScrollRight
      ? 'linear-gradient(to right, transparent 0, black 14px, black calc(100% - 16px), transparent 100%)'
      : canScrollRight
      ? 'linear-gradient(to right, black 0, black calc(100% - 16px), transparent 100%)'
      : canScrollLeft
      ? 'linear-gradient(to right, transparent 0, black 14px, black 100%)'
      : undefined
    : undefined;

  const WrapperTag = as;

  const isTray = variant === 'tray';

  return (
    <WrapperTag
      role={role}
      aria-label={ariaLabel}
      className={`relative flex items-center w-fit min-w-0 max-w-full ${className}`}
    >
      <div
        ref={setMergedRef}
        onScroll={measure}
        style={
          edgeFadeMask
            ? {
                maskImage: edgeFadeMask,
                WebkitMaskImage: edgeFadeMask,
              }
            : undefined
        }
        className={`flex-1 min-w-0 flex flex-nowrap items-center overflow-x-auto no-scrollbar scroll-smooth ${trackClassName}`}
      >
        {children}
      </div>

      {hasOverflow && (
        <div
          role="group"
          aria-label="Scroll filter bar"
          className={
            isTray
              ? 'shrink-0 inline-flex items-center gap-0.5 pl-1 ml-1 border-l border-[var(--app-border)]'
              : 'shrink-0 inline-flex items-center ml-1.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] divide-x divide-[var(--app-border)] shadow-2xs overflow-hidden'
          }
        >
          <button
            type="button"
            onClick={() => scrollByDirection(-1)}
            disabled={!canScrollLeft}
            aria-label="Scroll filters left"
            title="Scroll left"
            className={
              isTray
                ? 'w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--app-text-secondary)] hover:bg-[var(--app-surface)] hover:text-[var(--app-accent-text)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-focus)]'
                : 'w-9 h-9 inline-flex items-center justify-center text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-accent-text)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-focus)]'
            }
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection(1)}
            disabled={!canScrollRight}
            aria-label="Scroll filters right"
            title="Scroll right"
            className={
              isTray
                ? 'w-8 h-8 inline-flex items-center justify-center rounded-md text-[var(--app-text-secondary)] hover:bg-[var(--app-surface)] hover:text-[var(--app-accent-text)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-focus)]'
                : 'w-9 h-9 inline-flex items-center justify-center text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-accent-text)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-focus)]'
            }
          >
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </WrapperTag>
  );
}
