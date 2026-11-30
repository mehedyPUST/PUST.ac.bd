'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';
import { computeScrollMetrics, type ScrollMetrics } from '../lib/scrollProgress';
import { usePust } from './PustContext';

const INITIAL_METRICS: ScrollMetrics = {
  progress: 0,
  percent: 0,
  maxScroll: 0,
  isScrollable: false,
  showGoToTop: false,
};

function readWindowScrollMetrics(showThreshold = 260): ScrollMetrics {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return INITIAL_METRICS;
  }
  const docEl = document.documentElement;
  const scrollY = window.scrollY || docEl.scrollTop || 0;
  const scrollHeight = Math.max(docEl.scrollHeight, document.body?.scrollHeight ?? 0);
  const clientHeight = window.innerHeight || docEl.clientHeight || 0;

  return computeScrollMetrics({
    scrollY,
    scrollHeight,
    clientHeight,
    showThreshold,
  });
}

export function useScrollMetrics(showThreshold = 260): ScrollMetrics {
  const pathname = usePathname();
  const [metrics, setMetrics] = useState<ScrollMetrics>(INITIAL_METRICS);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const next = readWindowScrollMetrics(showThreshold);
      setMetrics((prev) =>
        prev.percent === next.percent &&
        prev.showGoToTop === next.showGoToTop &&
        prev.isScrollable === next.isScrollable &&
        Math.abs(prev.progress - next.progress) < 0.002
          ? prev
          : next
      );
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    scheduleUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      resizeObserver = new ResizeObserver(scheduleUpdate);
      resizeObserver.observe(document.body);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, [pathname, showThreshold]);

  return metrics;
}

export function ScrollMarkerBar() {
  const { progress, percent, isScrollable } = useScrollMetrics();

  return (
    <div
      role="progressbar"
      aria-label="Page scroll progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      data-scroll-marker="true"
      className="pointer-events-none fixed top-0 inset-x-0 z-[45] h-[2px] bg-transparent overflow-hidden print:hidden"
    >
      <div
        className="h-full w-full bg-[var(--app-accent)]/80 transition-opacity duration-150"
        style={{
          transform: `scaleX(${isScrollable ? progress : 0})`,
          transformOrigin: 'left center',
          opacity: isScrollable && progress > 0.005 ? 1 : 0,
        }}
      />
    </div>
  );
}

export function GoToTopButton() {
  const pathname = usePathname() || '/';
  const { user } = usePust();
  const { progress, percent, showGoToTop } = useScrollMetrics(300);
  const hasPortalBottomDock = Boolean(user) && (pathname === '/dashboard' || pathname === '/portal');
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  function handleScrollToTop() {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      title={`Back to top (${percent}%)`}
      aria-label={`Back to top, scrolled ${percent}%`}
      aria-hidden={!showGoToTop}
      tabIndex={showGoToTop ? 0 : -1}
      data-go-to-top="true"
      className={`fixed right-4 sm:bottom-5 sm:right-5 z-30 print:hidden group w-11 h-11 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)]/92 backdrop-blur-md text-[var(--app-text)] shadow-sm hover:shadow-md hover:border-[var(--app-accent-border)] active:scale-95 transition-all duration-200 flex items-center justify-center cursor-pointer ${
        hasPortalBottomDock
          ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-5'
          : 'bottom-[max(1rem,env(safe-area-inset-bottom))]'
      } ${
        showGoToTop
          ? 'opacity-90 hover:opacity-100 translate-y-0 scale-100 pointer-events-auto'
          : 'opacity-0 translate-y-2 scale-95 pointer-events-none'
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
      >
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="var(--app-border)"
          strokeWidth="1.75"
          opacity="0.45"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="var(--app-accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-100 ease-out"
        />
      </svg>
      <span className="relative z-10 flex flex-col items-center justify-center leading-none gap-0.5">
        <ArrowUp className="w-3 h-3 text-[var(--app-accent-text)] group-hover:-translate-y-0.5 transition-transform duration-150 shrink-0" />
        <span className="font-mono text-[9px] font-semibold tabular-nums text-[var(--app-text-muted)] group-hover:text-[var(--app-accent-text)] transition-colors">
          {percent}%
        </span>
      </span>
    </button>
  );
}
