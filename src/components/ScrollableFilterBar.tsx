'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

const FILTER_ITEM_SELECTOR = 'button:not([disabled]), a[href], [role="tab"]';

export function scrollFilterItemWithNeighbors(
  container: HTMLElement,
  activeEl: HTMLElement,
  options?: { behavior?: ScrollBehavior; edgePadding?: number }
) {
  if (container.scrollWidth <= container.clientWidth + 2) return;

  const items = Array.from(container.querySelectorAll<HTMLElement>(FILTER_ITEM_SELECTOR)).filter(
    (node) => node.offsetParent !== null || node.getClientRects().length > 0
  );
  const idx = items.indexOf(activeEl);
  const prevEl = idx > 0 ? items[idx - 1] : null;
  const nextEl = idx >= 0 && idx < items.length - 1 ? items[idx + 1] : null;

  const cRect = container.getBoundingClientRect();
  const aRect = activeEl.getBoundingClientRect();
  const pRect = prevEl ? prevEl.getBoundingClientRect() : null;
  const nRect = nextEl ? nextEl.getBoundingClientRect() : null;

  const viewWidth = container.clientWidth;
  const maxScroll = Math.max(0, container.scrollWidth - viewWidth);
  const edgePad = options?.edgePadding ?? 18;

  const activeLeft = aRect.left - cRect.left + container.scrollLeft;
  const activeRight = aRect.right - cRect.left + container.scrollLeft;
  const activeCenter = (activeLeft + activeRight) / 2;

  let target = activeCenter - viewWidth / 2;

  const prevBound = pRect
    ? pRect.left - cRect.left + container.scrollLeft - edgePad
    : activeLeft - edgePad;
  const nextBound = nRect
    ? nRect.right - cRect.left + container.scrollLeft + edgePad
    : activeRight + edgePad;

  if (nextBound - prevBound <= viewWidth) {
    if (target > prevBound) target = prevBound;
    if (target + viewWidth < nextBound) target = nextBound - viewWidth;
  } else {
    const minLeftPeek = pRect ? Math.min(pRect.width, 52) + edgePad : edgePad;
    const minRightPeek = nRect ? Math.min(nRect.width, 52) + edgePad : edgePad;
    const softLeft = activeLeft - minLeftPeek;
    const softRight = activeRight + minRightPeek;

    if (softRight - softLeft <= viewWidth) {
      if (target > softLeft) target = softLeft;
      if (target + viewWidth < softRight) target = softRight - viewWidth;
    } else if (aRect.width + edgePad * 2 <= viewWidth) {
      if (target > activeLeft - edgePad) target = activeLeft - edgePad;
      if (target + viewWidth < activeRight + edgePad) target = activeRight + edgePad - viewWidth;
    }
  }

  const clamped = Math.max(0, Math.min(maxScroll, Math.round(target)));
  if (Math.abs(container.scrollLeft - clamped) <= 1) return;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const behavior = options?.behavior ?? (prefersReduced ? 'auto' : 'smooth');

  container.scrollTo({ left: clamped, behavior });
}

interface ScrollableFilterBarProps {
  children: React.ReactNode;
  as?: 'div' | 'nav';
  role?: string;
  'aria-label'?: string;
  /** Applied to the outer container (e.g. tray background/border or wrapper alignment). */
  className?: string;
  /** Applied to the inner flex track (e.g. gap-1.5). */
  trackClassName?: string;
  /** Preserved for caller compatibility. */
  variant?: 'tray' | 'plain';
  /** Optional ref forwarded to the inner track element. */
  scrollRef?: React.Ref<HTMLDivElement>;
}

export function ScrollableFilterBar({
  children,
  as = 'div',
  role,
  'aria-label': ariaLabel,
  className = '',
  trackClassName = 'gap-1.5',
  scrollRef,
}: ScrollableFilterBarProps) {
  const trackNodeRef = useRef<HTMLDivElement | null>(null);
  const [scrollCues, setScrollCues] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const updateScrollCues = useCallback(() => {
    const el = trackNodeRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 4;
    if (!hasOverflow) {
      setScrollCues((prev) => (prev.left || prev.right ? { left: false, right: false } : prev));
      return;
    }
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setScrollCues((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    );
  }, []);

  useEffect(() => {
    const el = trackNodeRef.current;
    if (!el) return;
    updateScrollCues();
    const rafId = window.requestAnimationFrame(updateScrollCues);
    el.addEventListener('scroll', updateScrollCues, { passive: true });
    window.addEventListener('resize', updateScrollCues, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollCues);
      ro.observe(el);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', updateScrollCues);
      window.removeEventListener('resize', updateScrollCues);
      ro?.disconnect();
    };
  }, [updateScrollCues, children]);

  const setForwardedRef = useCallback(
    (node: HTMLDivElement | null) => {
      trackNodeRef.current = node;
      if (!scrollRef) return;
      if (typeof scrollRef === 'function') {
        scrollRef(node);
      } else {
        (scrollRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [scrollRef]
  );

  const handleTrackClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const container = trackNodeRef.current;
    const target = e.target as HTMLElement | null;
    if (!container || !target) return;
    const item = target.closest<HTMLElement>(FILTER_ITEM_SELECTOR);
    if (!item || !container.contains(item)) return;
    window.requestAnimationFrame(() => {
      scrollFilterItemWithNeighbors(container, item);
    });
  }, []);

  const maskImage =
    scrollCues.left && scrollCues.right
      ? 'linear-gradient(to right, transparent, black 20px, black calc(100% - 20px), transparent)'
      : scrollCues.left
        ? 'linear-gradient(to right, transparent, black 22px, black 100%)'
        : scrollCues.right
          ? 'linear-gradient(to right, black 0, black calc(100% - 22px), transparent)'
          : undefined;

  const WrapperTag = as;

  return (
    <WrapperTag
      role={role}
      aria-label={ariaLabel}
      className={`relative flex items-center w-fit min-w-0 max-w-full ${className}`}
    >
      <div
        ref={setForwardedRef}
        onClick={handleTrackClick}
        style={
          maskImage
            ? {
                maskImage,
                WebkitMaskImage: maskImage,
              }
            : undefined
        }
        className={`flex-1 min-w-0 flex flex-nowrap overflow-x-auto no-scrollbar scroll-px-4 sm:flex-wrap sm:overflow-visible items-center ${trackClassName}`}
      >
        {children}
      </div>
    </WrapperTag>
  );
}
