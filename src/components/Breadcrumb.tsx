'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, ChevronRight, Home } from 'lucide-react';
import { getBreadcrumbsForPath } from '../lib/routes';
import { usePust } from './PustContext';

export function Breadcrumb() {
  const pathname = usePathname() || '/';
  const { departments } = usePust();

  const crumbs = useMemo(
    () => getBreadcrumbsForPath(pathname, { departments }),
    [pathname, departments]
  );

  if (crumbs.length === 0) {
    return null;
  }

  const parentCrumb = crumbs.length >= 2 ? crumbs[crumbs.length - 2] : null;

  const currentCrumb = crumbs[crumbs.length - 1];

  return (
    <div className="bg-[var(--app-surface-2)]/90 border-b border-[var(--app-border)] print:hidden">
      {/* Mobile Single-Row App Sub-Bar (< md) */}
      <div className="md:hidden pust-container min-h-[42px] py-1 flex items-center justify-between gap-2.5 text-xs">
        {parentCrumb?.href ? (
          <Link
            href={parentCrumb.href}
            className="min-h-[36px] inline-flex items-center gap-1.5 pr-1 font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4 active:opacity-80 transition-opacity shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{parentCrumb.label}</span>
          </Link>
        ) : (
          <Link
            href="/"
            className="min-h-[36px] inline-flex items-center gap-1.5 font-semibold text-[var(--app-accent-text)] shrink-0"
          >
            <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Home</span>
          </Link>
        )}
        <span aria-hidden="true" className="text-[var(--app-border-strong)] shrink-0">
          /
        </span>
        <span
          aria-current="page"
          title={currentCrumb?.label}
          className="min-w-0 flex-1 font-medium text-[var(--app-text)] truncate text-right"
        >
          {currentCrumb?.label}
        </span>
      </div>

      {/* Desktop Full Breadcrumb Trail (md+) */}
      <div className="hidden md:flex pust-container py-2.5 items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--app-text-muted)]">
            {crumbs.map((crumb, index) => {
              const isFirst = index === 0;
              const isLast = index === crumbs.length - 1;

              return (
                <li
                  key={`${crumb.label}-${index}`}
                  className="inline-flex items-center gap-1.5 shrink-0"
                >
                  {!isFirst && (
                    <ChevronRight
                      className="w-3.5 h-3.5 text-[var(--app-text-faint)] shrink-0"
                      aria-hidden="true"
                    />
                  )}

                  {isLast || !crumb.href ? (
                    <span
                      aria-current="page"
                      title={crumb.label}
                      className="inline-flex items-center px-1.5 py-0.5 font-semibold text-[var(--app-accent-text)] whitespace-nowrap truncate max-w-md"
                    >
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className="inline-flex items-center gap-1.5 px-1 py-0.5 rounded text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                    >
                      {isFirst && (
                        <Home className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0" aria-hidden="true" />
                      )}
                      <span>{crumb.label}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {parentCrumb?.href && (
          <Link
            href={parentCrumb.href}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3 h-3" aria-hidden="true" />
            <span>Back to {parentCrumb.label}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
