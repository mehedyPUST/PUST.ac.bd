'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, GraduationCap, LayoutGrid, Pencil } from 'lucide-react';
import { DEPARTMENT_NAV_ITEMS, type DepartmentTab } from '../lib/departmentNav';
import type {
  AuthUser,
  DepartmentRecord,
  EditModalTarget,
  UniversityProfile,
} from '../types/pust';
import { AdminModeSwitch } from './AdminModeSwitch';
import { PustCrest } from './PustCrest';
import { ScrollableFilterBar } from './ScrollableFilterBar';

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
  const isAdmin = user?.role === 'admin';
  const navRef = useRef<HTMLDivElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const navEl = navRef.current;
    const btnEl = activeBtnRef.current;
    if (!navEl || !btnEl || typeof window === 'undefined') return;
    if (navEl.scrollWidth <= navEl.clientWidth + 2) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const neighborPad = Math.max(btnEl.offsetWidth * 0.75, 36);
    const btnLeft = btnEl.offsetLeft;
    const btnRight = btnLeft + btnEl.offsetWidth;
    const viewLeft = navEl.scrollLeft;
    const viewRight = viewLeft + navEl.clientWidth;
    let nextLeft = viewLeft;

    if (btnLeft - neighborPad < viewLeft) {
      nextLeft = Math.max(0, btnLeft - neighborPad);
    } else if (btnRight + neighborPad > viewRight) {
      nextLeft = Math.min(
        navEl.scrollWidth - navEl.clientWidth,
        btnRight + neighborPad - navEl.clientWidth
      );
    } else {
      return;
    }

    navEl.scrollTo({
      left: nextLeft,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [activeTab, isPersonPage]);

  return (
    <header className="sticky top-0 z-40 bg-[var(--app-surface)]/95 backdrop-blur-md border-b border-[var(--app-border)] shadow-[0_2px_12px_-6px_rgba(24,24,27,0.08)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 py-2.5 border-b border-[var(--app-border)]">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] whitespace-nowrap shrink-0"
            >
              <PustCrest variant="primary" size={19} className="sm:hidden" />
              <PustCrest variant="primary" size={26} className="hidden sm:block" />
              <span className="hidden sm:inline">PUST Home</span>
            </Link>
            <span className="text-[var(--app-border-strong)]">/</span>
            <Link
              href="/academics/departments"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Departments</span>
            </Link>
            <span className="text-[var(--app-border-strong)]">/</span>
            <Link
              href={deptHref}
              className="font-serif text-sm sm:text-base font-semibold text-[var(--app-accent-text)] truncate hover:underline"
            >
              {matchedDept ? `${matchedDept.name} (${matchedDept.code})` : `Department of ${normalizedCode}`}
            </Link>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && onToggleEditMode && (
              <AdminModeSwitch checked={editMode} onToggle={onToggleEditMode} variant="desktop" />
            )}
            {isAdmin && editMode && matchedDept && onOpenEditModal && (
              <button
                type="button"
                onClick={() => onOpenEditModal({ kind: 'department', department: matchedDept })}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border grad-surface-amber text-[var(--app-warning-text)] hover:brightness-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Edit Dept</span>
              </button>
            )}
            {isAdmin && onOpenCmsDirectory && (
              <button
                type="button"
                onClick={onOpenCmsDirectory}
                className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--app-border)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-all cursor-pointer whitespace-nowrap"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>CMS</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/portal')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-primary-sheen transition-all cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{user ? 'Portal' : 'Sign In'}</span>
            </button>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <ScrollableFilterBar
          as="nav"
          scrollRef={navRef}
          variant="plain"
          aria-label="Department section navigation"
          className="w-full py-2"
          trackClassName="gap-1.5"
        >
          {DEPARTMENT_NAV_ITEMS.map((item) => {
            const active = !isPersonPage && activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={active ? activeBtnRef : undefined}
                type="button"
                onClick={() => {
                  if (isPersonPage) {
                    onNavigate(`${deptHref}?tab=${item.id}`);
                  } else {
                    onSelectTab(item.id, { scrollToTop: true });
                  }
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'btn-primary-sheen font-semibold'
                    : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-accent-text)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </ScrollableFilterBar>
      </div>
    </header>
  );
}
