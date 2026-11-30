'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  FileCheck2,
  Landmark,
  Mail,
  Menu,
  Phone,
  Search,
  X,
} from 'lucide-react';
import type { AdministrationOfficeRecord, AdminOfficeCategory } from '../types/pust';

const WING_ORDER: AdminOfficeCategory[] = [
  'Executive Leadership',
  'Administrative Sections & Offices',
  'Student Welfare & Campus Services',
  'Residential Halls & Accommodation',
  'Research, ICT & Quality Cells',
];

const WING_META: Record<
  AdminOfficeCategory,
  { index: string; label: string; accentClass: string; activeBgClass: string }
> = {
  'Executive Leadership': {
    index: '01',
    label: 'Executive Leadership',
    accentClass: 'text-[var(--app-accent-text)]',
    activeBgClass: 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]',
  },
  'Administrative Sections & Offices': {
    index: '02',
    label: 'Administrative Sections',
    accentClass: 'text-[var(--app-accent-text)]',
    activeBgClass: 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]',
  },
  'Student Welfare & Campus Services': {
    index: '03',
    label: 'Welfare & Campus Services',
    accentClass: 'text-[var(--app-accent-text)]',
    activeBgClass: 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]',
  },
  'Residential Halls & Accommodation': {
    index: '04',
    label: 'Residential Halls',
    accentClass: 'text-[var(--app-accent-text)]',
    activeBgClass: 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]',
  },
  'Research, ICT & Quality Cells': {
    index: '05',
    label: 'Research, ICT & Quality',
    accentClass: 'text-[var(--app-accent-text)]',
    activeBgClass: 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]',
  },
};

const QUICK_ROUTES = [
  { href: '/administration', label: 'Overview & VC Address', icon: Landmark },
  { href: '/administration/all-office', label: 'All Offices Directory', icon: Building2 },
  { href: '/administration/apa', label: 'APA & Integrity Charter', icon: FileCheck2 },
] as const;

interface AdministrationSidebarProps {
  offices: AdministrationOfficeRecord[];
  activeRoute: string;
}

export function AdministrationSidebar({
  offices,
  activeRoute,
}: AdministrationSidebarProps) {
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navScrollRef = useRef<HTMLElement>(null);
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);

  // Keep active office link + consecutive up/down links visible in the sidebar scroll area
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const navEl = navScrollRef.current;
        const linkEl = activeLinkRef.current;
        if (!navEl || !linkEl) return;
        if (navEl.scrollHeight <= navEl.clientHeight + 2) return;

        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const gap = 4;
        const navBox = navEl.getBoundingClientRect();
        const relativeTop = (el: HTMLElement) =>
          el.getBoundingClientRect().top - navBox.top + navEl.scrollTop;

        const itemEl = (linkEl.closest('li') as HTMLElement | null) || linkEl;
        const prevItem = itemEl.previousElementSibling as HTMLElement | null;
        const nextItem = itemEl.nextElementSibling as HTMLElement | null;

        const rangeTop = relativeTop(prevItem || itemEl) - (prevItem ? gap : 0);
        const bottomEl = nextItem || itemEl;
        const rangeBottom = relativeTop(bottomEl) + bottomEl.offsetHeight + (nextItem ? gap : 0);

        const viewTop = navEl.scrollTop;
        const viewBottom = viewTop + navEl.clientHeight;
        const maxScroll = Math.max(0, navEl.scrollHeight - navEl.clientHeight);
        const rangeHeight = rangeBottom - rangeTop;

        let nextScroll = viewTop;
        if (rangeHeight <= navEl.clientHeight) {
          if (rangeTop < viewTop) nextScroll = rangeTop;
          else if (rangeBottom > viewBottom) nextScroll = rangeBottom - navEl.clientHeight;
          else return;
        } else {
          nextScroll = relativeTop(itemEl) + itemEl.offsetHeight / 2 - navEl.clientHeight / 2;
        }

        nextScroll = Math.max(0, Math.min(maxScroll, nextScroll));
        if (Math.abs(nextScroll - viewTop) < 1) return;
        navEl.scrollTo({
          top: nextScroll,
          behavior: reduced ? 'auto' : 'smooth',
        });
      });
    });
    return () => window.cancelAnimationFrame(id);
  }, [activeRoute, mobileOpen]);

  const activeOffice = offices.find((o) => o.route === activeRoute);
  const defaultExpandedCategory: AdminOfficeCategory =
    activeOffice?.category || 'Executive Leadership';

  // Per-route wing overrides so navigating to any office automatically expands its wing
  const [wingOverrideState, setWingOverrideState] = useState<{
    route: string;
    map: Record<string, boolean>;
  }>({ route: activeRoute, map: {} });

  const activeOverrides = useMemo(
    () => (wingOverrideState.route === activeRoute ? wingOverrideState.map : {}),
    [wingOverrideState, activeRoute]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const groupedOffices = useMemo(() => {
    return WING_ORDER.map((category) => {
      const wingOffices = offices.filter((o) => o.category === category);
      const matching = normalizedQuery
        ? wingOffices.filter((o) => {
            const headText = o.head ? `${o.head.name} ${o.head.designation}` : '';
            const officerText = o.officers.map((p) => `${p.name} ${p.designation}`).join(' ');
            return (
              o.name.toLowerCase().includes(normalizedQuery) ||
              o.code.toLowerCase().includes(normalizedQuery) ||
              headText.toLowerCase().includes(normalizedQuery) ||
              officerText.toLowerCase().includes(normalizedQuery)
            );
          })
        : wingOffices;
      const meta = WING_META[category];
      return {
        category,
        index: meta.index,
        label: meta.label,
        accentClass: meta.accentClass,
        activeBgClass: meta.activeBgClass,
        offices: matching,
      };
    }).filter((g) => g.offices.length > 0);
  }, [offices, normalizedQuery]);

  function isWingExpanded(category: AdminOfficeCategory): boolean {
    if (normalizedQuery) return true;
    if (category in activeOverrides) {
      return activeOverrides[category];
    }
    return category === defaultExpandedCategory;
  }

  function toggleWing(category: AdminOfficeCategory) {
    const currentlyExpanded = isWingExpanded(category);
    setWingOverrideState({
      route: activeRoute,
      map: {
        ...activeOverrides,
        [category]: !currentlyExpanded,
      },
    });
  }

  const allExpanded = WING_ORDER.every((cat) => isWingExpanded(cat));

  function handleToggleAllWings() {
    const nextState = !allExpanded;
    const nextMap: Record<string, boolean> = {};
    for (const cat of WING_ORDER) {
      nextMap[cat] = nextState;
    }
    setWingOverrideState({
      route: activeRoute,
      map: nextMap,
    });
  }

  function renderBody(isMobile: boolean) {
    return (
      <div className="flex flex-col min-h-0 flex-1">
        {/* Search Input */}
        <div
          className={`px-3.5 py-3 border-b border-[var(--app-border)] shrink-0 ${
            isMobile ? 'bg-transparent' : 'bg-[var(--app-surface-2)]'
          }`}
        >
          <div className="relative">
            <label htmlFor={isMobile ? 'admin-sidebar-search-mobile' : 'admin-sidebar-search'} className="sr-only">
              Filter administration sidebar
            </label>
            <Search
              className="w-3.5 h-3.5 text-[var(--app-text-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={isMobile ? 'admin-sidebar-search-mobile' : 'admin-sidebar-search'}
              type="text"
              role="searchbox"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find office, head, or officer..."
              className={`w-full pl-8 text-xs bg-[var(--app-surface)] border border-[var(--app-border-strong)] rounded-lg text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:outline-none focus:border-[var(--app-accent)] transition-colors ${
                isMobile ? 'pr-11 py-2.5 min-h-[44px]' : 'pr-8 py-2 min-h-[38px]'
              }`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear sidebar filter"
                className={`absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-lg text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer ${
                  isMobile ? 'w-11 h-11 min-w-[44px] min-h-[44px]' : 'right-2 p-1'
                }`}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Navigation Body */}
        <nav
          ref={navScrollRef}
          aria-label="Administration offices directory sidebar"
          className={`min-h-0 overflow-y-auto divide-y divide-[var(--app-border)] ${
            isMobile ? 'max-h-[56vh]' : 'flex-1'
          }`}
        >
          {/* Core Administration Views */}
          {!normalizedQuery && (
            <div className={`p-2.5 space-y-0.5 ${isMobile ? 'bg-transparent' : 'bg-[var(--app-surface)]'}`}>
              {QUICK_ROUTES.map((item) => {
                const Icon = item.icon;
                const isActive = activeRoute === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`group flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                      isMobile ? 'min-h-[44px]' : 'min-h-[38px]'
                    } ${
                      isActive
                        ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] font-semibold'
                        : 'text-[var(--app-text-secondary)] font-medium hover:bg-[var(--app-surface-2)] hover:text-[var(--app-accent-text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive
                            ? 'text-[var(--app-accent-ink)] opacity-90'
                            : 'text-[var(--app-text-faint)] group-hover:text-[var(--app-accent-text)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-left leading-snug">{item.label}</span>
                    </span>
                    {item.href === '/administration/all-office' && (
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          isActive ? 'text-[var(--app-accent-ink)] opacity-85' : 'text-[var(--app-text-faint)]'
                        }`}
                      >
                        {offices.length}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Wing Accordions */}
          {groupedOffices.length === 0 ? (
            <div className="p-6 text-center space-y-2.5">
              <p className="text-xs text-[var(--app-text-muted)] text-center">
                No office matched <span className="font-medium text-[var(--app-text)]">“{query}”</span>.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            groupedOffices.map((group) => {
              const expanded = isWingExpanded(group.category);
              const hasActiveChild = group.offices.some((o) => o.route === activeRoute);

              return (
                <div
                  key={group.category}
                  className={`py-2 px-2.5 ${isMobile ? 'bg-transparent' : 'bg-[var(--app-surface)]'}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleWing(group.category)}
                    aria-expanded={expanded}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left rounded-lg transition-colors cursor-pointer ${
                      isMobile ? 'min-h-[44px]' : ''
                    } ${
                      hasActiveChild && !expanded
                        ? group.activeBgClass
                        : 'hover:bg-[var(--app-surface-2)] text-[var(--app-text)]'
                    }`}
                  >
                    <span className="flex items-baseline gap-2 min-w-0">
                      <span
                        className={`font-mono text-[10px] font-semibold tabular-nums shrink-0 ${group.accentClass}`}
                      >
                        {group.index}
                      </span>
                      <span className="text-xs font-semibold tracking-tight text-left leading-snug truncate">
                        {group.label}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
                        {group.offices.length}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[var(--app-text-faint)] transition-transform duration-150 ${
                          expanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                  </button>

                  {expanded && (
                    <ul className="mt-1 space-y-0.5 pl-1">
                      {group.offices.map((office) => {
                        const isActive = activeRoute === office.route;
                        return (
                          <li key={office.slug}>
                            <Link
                              ref={isActive ? activeLinkRef : undefined}
                              href={office.route}
                              onClick={() => setMobileOpen(false)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg transition-colors ${
                                isMobile ? 'min-h-[44px] items-center' : ''
                              } ${
                                isActive
                                  ? `${group.activeBgClass} font-semibold`
                                  : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-text)]'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <span className="block text-[12.5px] leading-snug text-left">
                                  {office.name}
                                </span>
                                {(normalizedQuery || isActive) && office.head && (
                                  <span className="block text-[11px] leading-tight text-left truncate text-[var(--app-text-muted)] font-normal">
                                    {office.head.name}
                                  </span>
                                )}
                              </div>
                              {isActive && (
                                <ChevronRight
                                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${group.accentClass}`}
                                  aria-hidden="true"
                                />
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </nav>

        {/* Sidebar Footer: Wing Toggle & Central Registrar Helpdesk */}
        <div
          className={`border-t border-[var(--app-border)] px-3.5 py-3 space-y-2.5 shrink-0 ${
            isMobile ? 'bg-transparent' : 'bg-[var(--app-surface-2)]'
          }`}
        >
          {!normalizedQuery && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[var(--app-text-muted)] tabular-nums">
                5 Wings · {offices.length} Offices
              </span>
              <button
                type="button"
                onClick={handleToggleAllWings}
                className="min-h-[44px] lg:min-h-0 inline-flex items-center px-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
              >
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </button>
            </div>
          )}

          <div className="pt-2 border-t border-[var(--app-border)] space-y-1 text-[11px]">
            <p className="font-medium text-[var(--app-text-faint)] text-left">Central Registry Desk</p>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
              <a
                href="mailto:registrar@pust.ac.bd"
                className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 text-[var(--app-accent-text)] hover:underline truncate"
              >
                <Mail className="w-3 h-3 shrink-0" aria-hidden="true" />
                registrar@pust.ac.bd
              </a>
              <a
                href="tel:+8802588845193"
                className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 text-[var(--app-text-secondary)] hover:text-[var(--app-text)] shrink-0"
              >
                <Phone className="w-3 h-3 shrink-0" aria-hidden="true" />
                +8802588845193
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Mobile / Tablet Collapsible Office Switcher */}
      <div className="lg:hidden rounded-2xl border border-[var(--app-glass-border)] nav-frosted-glass overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="w-full px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left hover:bg-[var(--app-surface-2)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Menu className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--app-text-faint)] text-left">
                Administration Index · {offices.length} Offices
              </p>
              <p className="text-xs font-semibold text-[var(--app-text)] truncate text-left">
                {activeOffice
                  ? activeOffice.name
                  : activeRoute === '/administration/all-office'
                  ? 'All 33 Offices Directory'
                  : activeRoute === '/administration/apa'
                  ? 'Annual Performance Agreement (APA)'
                  : 'Overview & Vice-Chancellor Office'}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] shrink-0">
            {mobileOpen ? 'Close' : 'Switch Office'}
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                mobileOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {mobileOpen && (
          <div className="border-t border-[var(--app-border)] flex flex-col">
            {renderBody(true)}
          </div>
        )}
      </div>

      {/* Desktop Sticky Archival Sidebar */}
      <aside
        aria-label="Administration navigation"
        className="hidden lg:flex flex-col min-h-0 max-h-[calc(100vh-8.5rem)] rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] overflow-hidden shadow-xs"
      >
        <div className="px-4 py-3.5 border-b border-[var(--app-border)] bg-[var(--app-surface-2)] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[var(--app-accent-text)] text-left">PUST Governance</p>
            <h2 className="font-serif text-[17px] font-semibold text-[var(--app-text)] text-left leading-tight">
              Administration Index
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--app-accent-text)] tabular-nums shrink-0">
            {offices.length}
          </span>
        </div>

        {renderBody(false)}
      </aside>
    </>
  );
}
