'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, GraduationCap, LayoutGrid, Pencil } from 'lucide-react';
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
import { ScrollableFilterBar, scrollFilterItemWithNeighbors } from './ScrollableFilterBar';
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
  const navRef = useRef<HTMLDivElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const navEl = navRef.current;
    const btnEl = activeBtnRef.current;
    if (!navEl || !btnEl || typeof window === 'undefined') return;
    scrollFilterItemWithNeighbors(navEl, btnEl);
  }, [activeTab, isPersonPage]);

  return (
    <header className="sticky top-0 z-40 shadow-[0_2px_14px_-6px_rgba(15,23,42,0.18)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.45)] print:hidden">
      {/* Tier 1: Atmospheric Crest & Two-Line Departmental Identity Band */}
      <div className="relative overflow-hidden bg-slate-950 text-white border-b border-white/15">
        {/* Blurred architectural backdrop */}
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
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50 blur-[1.5px] scale-105 select-none pointer-events-none"
        />
        {/* High-contrast dark institutional scrim + subtle theme tint */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(95deg,rgba(15,23,42,0.88)_0%,rgba(24,24,27,0.74)_52%,rgba(15,23,42,0.9)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-25 [background:linear-gradient(90deg,var(--app-header-from),transparent_58%,var(--app-header-to))]"
        />

        <div className="relative pust-container py-2 sm:py-2.5 lg:py-3 flex items-center justify-between gap-3 sm:gap-5">
          {/* Brand Lockup: Official Crest + Two-Line Department & University Wordmark */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 lg:gap-4 min-w-0 flex-1">
            <Link
              href={deptHref}
              aria-label={departmentTitle}
              className="shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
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
                className="block font-sans font-bold tracking-[-0.015em] text-white hover:text-amber-200 transition-colors text-[14px] leading-[1.18] sm:text-[18px] lg:text-[21px] xl:text-[22px] sm:leading-[1.15] line-clamp-2 sm:line-clamp-none sm:truncate"
              >
                {departmentTitle}
              </Link>
              <Link
                href="/"
                className="block font-sans font-medium tracking-[-0.005em] text-white/90 hover:text-white transition-colors text-[11px] sm:text-[13.5px] lg:text-[15px] leading-snug truncate mt-0.5"
              >
                {universityTitle}
              </Link>
            </div>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/academics/departments"
              className="hidden md:inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-white/15 bg-black/25 text-white/90 hover:bg-white/15 hover:border-white/30 hover:text-white transition-colors whitespace-nowrap shrink-0"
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
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-amber-300/60 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Edit Dept</span>
              </button>
            )}

            {isAdmin && onOpenCmsDirectory && (
              <button
                type="button"
                onClick={onOpenCmsDirectory}
                className="hidden sm:inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-white/20 bg-black/25 text-white/90 hover:bg-white/15 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>CMS</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="min-h-[34px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-primary-sheen ring-1 ring-white/20 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span>{user ? 'Dashboard' : 'Sign In'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tier 2: Crisp Department Section Navigation Strip */}
      <div className="bg-[var(--app-surface)]/95 backdrop-blur-md border-b border-[var(--app-border)]">
        <div className="pust-container flex items-center justify-between gap-3 min-w-0">
          <ScrollableFilterBar
            as="nav"
            scrollRef={navRef}
            variant="plain"
            aria-label="Department section navigation"
            className="w-full flex-1 min-w-0"
            trackClassName="gap-1 sm:gap-2 lg:gap-4"
          >
            {DEPARTMENT_NAV_ITEMS.map((item) => {
              const active = !isPersonPage && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  ref={active ? activeBtnRef : undefined}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    if (isPersonPage) {
                      onNavigate(`${deptHref}?tab=${item.id}`);
                    } else {
                      onSelectTab(item.id, { scrollToTop: true });
                    }
                  }}
                  className={`h-10 sm:h-11 inline-flex items-center px-2 sm:px-2.5 border-y-2 border-t-transparent text-[12.5px] sm:text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-[var(--app-accent-text)] ${
                    active
                      ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                      : 'border-b-transparent font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </ScrollableFilterBar>

          {/* Mobile compact back link to department directory */}
          <Link
            href="/academics/departments"
            className="md:hidden shrink-0 pl-2.5 border-l border-[var(--app-border)] inline-flex items-center gap-1 text-xs font-medium text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] whitespace-nowrap"
          >
            <ArrowLeft className="w-3 h-3 shrink-0" />
            <span>Depts</span>
          </Link>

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
      </div>
    </header>
  );
}
