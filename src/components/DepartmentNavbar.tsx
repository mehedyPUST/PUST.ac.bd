'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, GraduationCap, LayoutGrid, Menu, Pencil, X } from 'lucide-react';
import { DEPARTMENT_COVER_IMAGES, resolveDepartmentImage } from '../lib/departmentMedia';
import { DEPARTMENT_NAV_ITEMS, type DepartmentTab } from '../lib/departmentNav';
import type {
  AuthUser,
  DepartmentRecord,
  EditModalTarget,
  UniversityProfile,
} from '../types/pust';
import { AdminModeSwitch } from './AdminModeSwitch';
import { PustCrest } from './PustCrest';
import { ThemeSwitcher } from './ThemeSwitcher';

const FALLBACK_NAVBAR_BACKDROP = '/src/assets/images/pust_campus_hero_1795431408503.jpg';
const DEFAULT_DEPT_BACKDROP = '/src/assets/images/pust_engineering_lab_1795431408924.jpg';

interface DepartmentNavbarProps {
  departmentCode: string;
  isPersonPage?: boolean;
  activeTab: DepartmentTab;
  profile?: UniversityProfile | null;
  departments?: DepartmentRecord[];
  user: AuthUser | null;
  editMode?: boolean;
  onToggleEditMode?: () => void;
  onOpenEditModal?: (target: EditModalTarget) => void;
  onOpenCmsDirectory?: () => void;
  onSelectTab: (tab: DepartmentTab, options?: { scrollToTop?: boolean }) => void;
  onNavigate: (route: string) => void;
}

export function DepartmentNavbar({
  departmentCode,
  isPersonPage = false,
  activeTab,
  departments = [],
  user,
  editMode = false,
  onToggleEditMode,
  onOpenEditModal,
  onOpenCmsDirectory,
  onSelectTab,
  onNavigate,
}: DepartmentNavbarProps) {
  const normalizedCode = departmentCode.trim().toUpperCase();
  const matchedDept = departments.find(
    (d) => d.code.trim().toUpperCase() === normalizedCode
  );
  const deptHref = `/academics/departments/${encodeURIComponent(normalizedCode.toLowerCase())}`;
  const departmentTitle = matchedDept
    ? `Department of ${matchedDept.name}`
    : `Department of ${normalizedCode}`;
  const universityTitle = 'Pabna University of Science and Technology';

  const primaryBackdropUrl = matchedDept
    ? resolveDepartmentImage(matchedDept)
    : DEPARTMENT_COVER_IMAGES[normalizedCode] || DEFAULT_DEPT_BACKDROP;
  const [failedBackdropUrl, setFailedBackdropUrl] = useState<string | null>(null);
  const activeBackdropUrl =
    failedBackdropUrl === primaryBackdropUrl ? FALLBACK_NAVBAR_BACKDROP : primaryBackdropUrl;

  const isAdmin = user?.role === 'admin';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);

  const activeItemLabel =
    DEPARTMENT_NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'Overview';

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activeTab, isPersonPage, normalizedCode]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileMenuTriggerRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [mobileMenuOpen]);

  function handleTabSelect(tabId: DepartmentTab) {
    setMobileMenuOpen(false);
    if (isPersonPage) {
      onNavigate(`${deptHref}?tab=${tabId}`);
    } else {
      onSelectTab(tabId, { scrollToTop: true });
    }
  }

  return (
    <header
      ref={headerRef}
      className="contents md:block md:sticky md:top-0 md:z-40 md:shadow-[0_2px_14px_-6px_rgba(15,23,42,0.18)] dark:md:shadow-[0_2px_16px_rgba(0,0,0,0.45)] print:hidden"
    >
      {/* Tier 1: Theme-Native Architectural Crest & Two-Line Departmental Identity Band */}
      <div className="relative overflow-hidden header-frosted-glass text-white border-b border-[var(--app-header-border)]">
        {/* Softly blurred department architecture backdrop */}
        <img
          src={activeBackdropUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => {
            if (activeBackdropUrl !== FALLBACK_NAVBAR_BACKDROP) {
              setFailedBackdropUrl(primaryBackdropUrl);
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 blur-[1px] scale-[1.03] select-none pointer-events-none"
        />
        {/* Balanced scrim for WCAG AAA legibility while preserving rich theme hue */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/55"
        />

        <div className="relative pust-container py-2 sm:py-2.5 lg:py-3 flex items-center justify-between gap-3 sm:gap-5">
          {/* Brand Lockup: Official Crest + Fraunces/Jakarta Two-Line Identity */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 lg:gap-4 min-w-0 flex-1">
            <Link
              href={deptHref}
              aria-label={departmentTitle}
              className="shrink-0 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
            >
              <PustCrest
                variant="light"
                size={32}
                className="sm:hidden rounded-lg p-1 transition-transform duration-150 group-hover:scale-[1.03]"
              />
              <PustCrest
                variant="light"
                size={46}
                className="hidden sm:inline-flex rounded-xl p-1.5 transition-transform duration-150 group-hover:scale-[1.03]"
              />
            </Link>

            <div className="min-w-0 flex-1">
              <Link
                href={deptHref}
                className="block font-serif font-semibold tracking-[-0.015em] text-white hover:text-amber-200 transition-colors text-[13.5px] leading-[1.2] sm:text-[15.5px] md:text-[17px] lg:text-[18px] xl:text-[19px] sm:leading-[1.2] text-balance"
              >
                {departmentTitle}
              </Link>
              <Link
                href="/"
                className="block font-sans font-medium tracking-[0.01em] text-amber-50/90 hover:text-white transition-colors text-[11px] sm:text-[12px] lg:text-[13px] leading-snug truncate mt-0.5"
              >
                {universityTitle}
              </Link>
            </div>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/academics/departments"
              className="hidden md:inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-white/20 bg-black/20 text-white/95 hover:bg-white/15 hover:border-white/35 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>All Departments</span>
            </Link>

            <div className="hidden sm:block">
              <ThemeSwitcher variant="header" />
            </div>

            {isAdmin && onToggleEditMode && (
              <AdminModeSwitch
                checked={editMode}
                onToggle={onToggleEditMode}
                variant="desktop"
              />
            )}

            {isAdmin && editMode && matchedDept && onOpenEditModal && (
              <button
                type="button"
                onClick={() => onOpenEditModal({ kind: 'department', department: matchedDept })}
                className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-amber-300/65 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Edit Dept</span>
              </button>
            )}

            {isAdmin && onOpenCmsDirectory && (
              <button
                type="button"
                onClick={onOpenCmsDirectory}
                className="hidden sm:inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-white/20 bg-black/20 text-white/95 hover:bg-white/15 hover:border-white/35 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>CMS</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold bg-white text-[var(--app-header-from)] hover:bg-amber-50 active:scale-95 shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span>{user ? 'Dashboard' : 'Sign In'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Desktop Inline Section Tabs (md+) & Slim Sticky Mobile Section Selector (< md) */}
      <div className="sticky top-0 z-40 md:static nav-frosted-glass border-b border-[var(--app-glass-border)] shadow-[0_2px_10px_-4px_rgba(15,23,42,0.14)] md:shadow-none">
        <div className="pust-container flex items-center justify-between gap-3 min-w-0">
          {/* Desktop & Tablet Section Links */}
          <nav
            aria-label="Department section navigation"
            className="hidden md:flex flex-wrap items-center gap-1 lg:gap-3 flex-1 min-w-0"
          >
            {DEPARTMENT_NAV_ITEMS.map((item) => {
              const active = !isPersonPage && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleTabSelect(item.id)}
                  className={`h-11 inline-flex items-center px-2.5 border-y-2 border-t-transparent text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-[var(--app-accent-text)] ${
                    active
                      ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                      : 'border-b-transparent font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Mobile Section Selector Bar (< md) — Zero Horizontal Scrolling */}
          <div className="md:hidden w-full min-h-[44px] flex items-center justify-between gap-2">
            <button
              ref={mobileMenuTriggerRef}
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="dept-mobile-section-menu"
              className="min-h-[44px] flex-1 inline-flex items-center gap-2 pr-2 py-1 text-xs font-semibold text-[var(--app-text)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer min-w-0"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4 shrink-0 text-[var(--app-accent-text)]" />
              ) : (
                <Menu className="w-4 h-4 shrink-0 text-[var(--app-accent-text)]" />
              )}
              <span className="truncate">
                {isPersonPage ? 'Department Sections' : activeItemLabel}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 text-[var(--app-text-muted)] transition-transform duration-150 ${
                  mobileMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <Link
              href="/academics/departments"
              className="shrink-0 min-h-[44px] pl-3 border-l border-[var(--app-border)] inline-flex items-center gap-1 text-xs font-medium text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] whitespace-nowrap"
            >
              <ArrowLeft className="w-3 h-3 shrink-0" />
              <span>All Depts</span>
            </Link>
          </div>

          {/* Desktop subtle orientation breadcrumb */}
          <div className="hidden lg:flex items-center gap-2 shrink-0 text-xs text-[var(--app-text-muted)] pl-3 border-l border-[var(--app-border)]">
            <Link
              href="/"
              className="hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap"
            >
              PUST Home
            </Link>
            <span aria-hidden="true" className="text-[var(--app-border-strong)]">
              /
            </span>
            <Link
              href="/academics/departments"
              className="hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap"
            >
              Departments
            </Link>
          </div>
        </div>

        {/* Mobile Dropdown Panel */}
        {mobileMenuOpen && (
          <nav
            id="dept-mobile-section-menu"
            aria-label="Department sections menu"
            className="md:hidden border-t border-[var(--app-glass-border)] nav-frosted-glass-strong px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2.5 max-h-[70dvh] overflow-y-auto overscroll-contain"
          >
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)]/85 divide-y divide-[var(--app-border)] overflow-hidden">
              {DEPARTMENT_NAV_ITEMS.map((item) => {
                const active = !isPersonPage && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleTabSelect(item.id)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-left text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)] font-semibold'
                        : 'text-[var(--app-text-secondary)] font-medium hover:bg-[var(--app-surface-2)] hover:text-[var(--app-text)]'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[var(--app-accent)] shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[var(--app-border)] flex flex-col gap-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] inline-flex items-center px-1.5 font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)]"
                >
                  PUST Home
                </Link>
                <span aria-hidden="true" className="text-[var(--app-border-strong)]">
                  ·
                </span>
                <Link
                  href="/academics/departments"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] inline-flex items-center px-1.5 font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)]"
                >
                  All Departments
                </Link>
              </div>
              <div className="sm:hidden w-full">
                <ThemeSwitcher variant="drawer" />
              </div>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
