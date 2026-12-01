'use client';

import { useEffect, useState, type RefObject } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Search,
  Table2,
  Users,
  X,
} from 'lucide-react';
import type { ResolvedUniversityContent } from '../lib/cmsDefaults';
import { resolveDepartmentImage } from '../lib/departmentMedia';
import type {
  DepartmentRecord,
  FacultyName,
  UniversityProfile,
} from '../types/pust';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionCard, MotionReveal } from './MotionPrimitives';
import { ResilientImage } from './ResilientImage';
import { ScrollableFilterBar } from './ScrollableFilterBar';

const FACULTY_ORDER: FacultyName[] = [
  'Faculty of Engineering and Technology',
  'Faculty of Science',
  'Faculty of Business Studies',
  'Faculty of Humanities and Social Science',
  'Faculty of Life and Earth Science',
];

const FACULTY_SHORT_CODES: Record<FacultyName, string> = {
  'Faculty of Engineering and Technology': 'FET',
  'Faculty of Science': 'FS',
  'Faculty of Business Studies': 'FBS',
  'Faculty of Humanities and Social Science': 'FHSS',
  'Faculty of Life and Earth Science': 'FLES',
};

interface AcademicsShowcaseProps {
  isLanding: boolean;
  defaultViewMode?: 'catalog' | 'roster';
  departments: DepartmentRecord[];
  filteredDepartments: DepartmentRecord[];
  profile: UniversityProfile | null;
  resolved: ResolvedUniversityContent;
  selectedFaculty: 'All' | FacultyName;
  onSelectFaculty: (faculty: 'All' | FacultyName) => void;
  deptQuery: string;
  onDeptQueryChange: (q: string) => void;
  openingDeptCode: string | null;
  loadingData?: boolean;
  dataError?: string | null;
  onRetry?: () => void;
  getDepartmentHref: (dept: DepartmentRecord) => string;
  prefetchDepartment: (dept: DepartmentRecord) => void;
  onOpenDepartmentLink: (dept: DepartmentRecord) => void;
  deptGroupsRef: RefObject<HTMLDivElement | null>;
}

function sortDepartments(items: DepartmentRecord[]): DepartmentRecord[] {
  return [...items].sort((a, b) => {
    const codeA = Number(a.officialCode || 999);
    const codeB = Number(b.officialCode || 999);
    if (!Number.isNaN(codeA) && !Number.isNaN(codeB) && codeA !== codeB) {
      return codeA - codeB;
    }
    return a.name.localeCompare(b.name);
  });
}

export function AcademicsShowcase({
  isLanding,
  defaultViewMode = 'catalog',
  departments,
  filteredDepartments,
  profile,
  resolved,
  selectedFaculty,
  onSelectFaculty,
  deptQuery,
  onDeptQueryChange,
  openingDeptCode,
  loadingData = false,
  dataError = null,
  onRetry,
  getDepartmentHref,
  prefetchDepartment,
  onOpenDepartmentLink,
  deptGroupsRef,
}: AcademicsShowcaseProps) {
  const [viewMode, setViewMode] = useState<'catalog' | 'roster'>(defaultViewMode);

  useEffect(() => {
    setViewMode(defaultViewMode);
  }, [defaultViewMode]);

  const facultiesPresent = FACULTY_ORDER.filter((f) =>
    departments.some((d) => d.faculty === f)
  );
  const displayFaculties = facultiesPresent.length > 0 ? facultiesPresent : FACULTY_ORDER;

  const groupedByFaculty = displayFaculties
    .map((faculty, idx) => {
      const items = sortDepartments(filteredDepartments.filter((d) => d.faculty === faculty));
      const allFacultyItems = departments.filter((d) => d.faculty === faculty);
      const deanRecord = resolved.academicExtras.facultyDeans.find(
        (d) => d.faculty === faculty
      );
      const facultySeats = items.reduce((s, d) => s + (d.intakeSeats ?? 0), 0);
      const facultyTeachers = items.reduce((s, d) => s + (d.facultyCount ?? 0), 0);
      return {
        faculty,
        index: idx,
        shortCode: deanRecord?.code.split('·')[0]?.trim() || FACULTY_SHORT_CODES[faculty],
        deanRecord,
        items,
        totalInFaculty: allFacultyItems.length,
        facultySeats,
        facultyTeachers,
      };
    })
    .filter((group) => group.items.length > 0);

  const visibleSeats = filteredDepartments.reduce((s, d) => s + (d.intakeSeats ?? 0), 0);

  return (
    <div className="space-y-9">
      {/* Editorial KPI Strip when rendered on /academics landing */}
      {isLanding && (
        <MotionReveal>
          <dl className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[var(--app-border-strong)] divide-x divide-[var(--app-border)]">
            <div className="py-4 pr-4 space-y-0.5">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                Constituent Faculties
              </dt>
              <dd className="font-serif text-2xl font-semibold text-[var(--app-accent-text)] tabular-nums">
                {String(profile?.facultiesCount ?? displayFaculties.length).padStart(2, '0')}
              </dd>
            </div>
            <div className="py-4 px-4 space-y-0.5">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                Academic Departments
              </dt>
              <dd className="font-serif text-2xl font-semibold text-[var(--app-accent-text)] tabular-nums">
                {departments.length || profile?.departmentsCount || 21}
              </dd>
            </div>
            <div className="py-4 pr-4 lg:px-4 border-t lg:border-t-0 border-[var(--app-border)] space-y-0.5">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                Degree Conferral Levels
              </dt>
              <dd className="font-serif text-2xl font-semibold text-[var(--app-text)] tabular-nums">
                {String(resolved.academicExtras.degreePrograms.length).padStart(2, '0')}
              </dd>
            </div>
            <div className="py-4 pl-4 border-t lg:border-t-0 border-[var(--app-border)] space-y-0.5">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                Faculty Members
              </dt>
              <dd className="font-serif text-2xl font-semibold text-[var(--app-text)] tabular-nums">
                {profile?.facultyMembersCount ?? 185}+
              </dd>
            </div>
          </dl>
        </MotionReveal>
      )}

      {/* Search, View Mode Switcher & Faculty Filter Bar */}
      <div className="editable-region rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:flex-1 lg:min-w-[240px]">
            <label htmlFor="academics-dept-search" className="sr-only">
              Search department code, name, chairman, building, or degree
            </label>
            <Search className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="academics-dept-search"
              type="search"
              enterKeyHint="search"
              value={deptQuery}
              onChange={(e) => onDeptQueryChange(e.target.value)}
              placeholder="Search code, department, chairman, building, or research focus..."
              className="w-full pl-10 pr-11 py-2 min-h-[44px] sm:min-h-[42px] text-sm rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)] transition-colors"
            />
            {deptQuery && (
              <button
                type="button"
                onClick={() => onDeptQueryChange('')}
                aria-label="Clear department search"
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[30px] sm:min-h-[30px] inline-flex items-center justify-center rounded-md text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Display layout"
              className="inline-flex items-center rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode('catalog')}
                aria-pressed={viewMode === 'catalog'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[34px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'catalog'
                    ? 'bg-[var(--app-surface)] text-[var(--app-accent-text)] shadow-xs'
                    : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Catalog
              </button>
              <button
                type="button"
                onClick={() => setViewMode('roster')}
                aria-pressed={viewMode === 'roster'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[34px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'roster'
                    ? 'bg-[var(--app-surface)] text-[var(--app-accent-text)] shadow-xs'
                    : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                Chairmen &amp; Roster
              </button>
            </div>

            <EditTriggerButton
              target={{ kind: 'department', department: null }}
              label="Add Department"
              variant="compact"
            />
          </div>
        </div>

        <ScrollableFilterBar
          as="div"
          variant="plain"
          aria-label="Filter departments by faculty"
          className="w-full"
          trackClassName="gap-1.5"
        >
          <button
            type="button"
            onClick={() => onSelectFaculty('All')}
            aria-pressed={selectedFaculty === 'All'}
            className={`px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedFaculty === 'All'
                ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                : 'bg-[var(--app-surface-2)] text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
            }`}
          >
            All Faculties ({departments.length})
          </button>
          {displayFaculties.map((faculty) => {
            const shortLabel = faculty.replace(/^Faculty of\s+/i, '');
            const shortCode = FACULTY_SHORT_CODES[faculty];
            const count = departments.filter((d) => d.faculty === faculty).length;
            const active = selectedFaculty === faculty;
            return (
              <button
                key={faculty}
                type="button"
                onClick={() => onSelectFaculty(faculty)}
                aria-pressed={active}
                className={`px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                    : 'bg-[var(--app-surface-2)] text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
                }`}
              >
                <span className="font-mono opacity-80 mr-1.5">{shortCode}</span>
                {shortLabel} ({count})
              </button>
            );
          })}
        </ScrollableFilterBar>

        <div className="pt-3 border-t border-[var(--app-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="font-mono text-[var(--app-text-faint)] tabular-nums">
            Showing {filteredDepartments.length} of {departments.length} departments
            {visibleSeats > 0 ? ` · ${visibleSeats.toLocaleString('en-US')} annual intake seats` : ''}
          </p>
          {(selectedFaculty !== 'All' || deptQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                onSelectFaculty('All');
                onDeptQueryChange('');
              }}
              className="font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
            >
              Reset all filters
            </button>
          )}
        </div>
      </div>

      {dataError && (
        <div className="p-5 rounded-2xl border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--app-danger-text)]">
          <span>{dataError}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[36px] rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-danger-border)] text-[var(--app-danger-text)] hover:brightness-95 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
        </div>
      )}

      {loadingData && departments.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] overflow-hidden flex flex-col justify-between p-5"
            >
              <div className="h-32 w-full rounded-xl bg-[var(--app-surface-2)]" />
              <div className="space-y-2 pt-3">
                <div className="h-4 w-3/4 rounded bg-[var(--app-surface-2)]" />
                <div className="h-3 w-1/2 rounded bg-[var(--app-surface-2)]" />
              </div>
            </div>
          ))}
        </div>
      ) : groupedByFaculty.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--app-border)] card-surface-gradient-alt text-center space-y-3">
          <p className="font-serif text-lg font-medium text-[var(--app-text)]">
            No departments matched your filter criteria
          </p>
          <p className="text-sm text-[var(--app-text-muted)] max-w-md mx-auto">
            Try clearing the search query or switching back to all five faculties.
          </p>
          {(selectedFaculty !== 'All' || deptQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                onSelectFaculty('All');
                onDeptQueryChange('');
              }}
              className="min-h-[44px] sm:min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div ref={deptGroupsRef} className="space-y-12">
          {groupedByFaculty.map((group) => (
            <section key={group.faculty} className="space-y-6">
              {/* Faculty Section Masthead */}
              <div className="border-t border-[var(--app-border-strong)] pt-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--app-accent-text)] font-medium tabular-nums">
                    {String(group.index + 1).padStart(2, '0')} / {group.shortCode}
                    {group.deanRecord ? ` · Dean: ${group.deanRecord.dean}` : ''}
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)] tracking-tight leading-tight">
                    {group.faculty}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[var(--app-text-faint)] tabular-nums shrink-0">
                  <span>
                    {group.items.length} Department{group.items.length === 1 ? '' : 's'}
                  </span>
                  {group.facultyTeachers > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{group.facultyTeachers} Teachers</span>
                    </>
                  )}
                  {group.facultySeats > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{group.facultySeats} Intake Seats</span>
                    </>
                  )}
                  <Link
                    href="/academics/faculty"
                    className="font-sans font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap ml-1"
                  >
                    Dean Office
                  </Link>
                </div>
              </div>

              {viewMode === 'catalog' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {group.items.map((dept, idx) => {
                    const href = getDepartmentHref(dept);
                    const cover = resolveDepartmentImage(dept);
                    const isOpening = openingDeptCode === dept.code;
                    const isEven = idx % 2 === 0;

                    return (
                      <MotionCard
                        key={dept.id}
                        delay={idx * 0.03}
                        className={`rounded-2xl border border-[var(--app-border)] hover:border-[var(--app-accent-border)] transition-colors overflow-hidden flex flex-col justify-between ${
                          isEven ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                        }`}
                      >
                        <div>
                          <Link
                            href={href}
                            prefetch={true}
                            onMouseEnter={() => prefetchDepartment(dept)}
                            onFocus={() => prefetchDepartment(dept)}
                            onClick={() => onOpenDepartmentLink(dept)}
                            className="block aspect-[16/9] w-full bg-[var(--app-surface-2)] relative overflow-hidden group cursor-pointer"
                          >
                            <ResilientImage
                              src={cover}
                              alt={`Department of ${dept.name}`}
                              containerClassName="w-full h-full"
                              frameClassName="w-full h-full"
                              fallbackMinHeightClassName="min-h-0 h-full"
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent pointer-events-none" />
                            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
                              <span className="font-mono text-xs font-semibold text-white tracking-wider tabular-nums">
                                {dept.officialCode
                                  ? `${dept.officialCode} · ${dept.code}`
                                  : dept.code}
                              </span>
                              <span className="font-mono text-[11px] text-amber-200 tabular-nums">
                                Est. {dept.established}
                              </span>
                            </div>
                          </Link>

                          <div className="p-5 space-y-3">
                            <div className="space-y-1.5">
                              <h3 className="font-serif text-xl font-semibold text-[var(--app-text)] leading-snug">
                                <Link
                                  href={href}
                                  prefetch={true}
                                  onMouseEnter={() => prefetchDepartment(dept)}
                                  onFocus={() => prefetchDepartment(dept)}
                                  onClick={() => onOpenDepartmentLink(dept)}
                                  className="hover:text-[var(--app-accent-text)] hover:underline underline-offset-4"
                                >
                                  {dept.name}
                                </Link>
                              </h3>
                              <p className="text-xs sm:text-sm text-[var(--app-text-muted)] line-clamp-2 leading-relaxed">
                                {dept.summary}
                              </p>
                            </div>

                            <dl className="pt-3 border-t border-[var(--app-border)] space-y-1.5 text-xs">
                              <div className="flex items-start gap-2 text-[var(--app-text-secondary)]">
                                <dt className="sr-only">Department Chairman</dt>
                                <Users className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0 mt-0.5" />
                                <dd className="truncate font-medium">
                                  Chair: {dept.chairmanName}
                                </dd>
                              </div>
                              <div className="flex items-start gap-2 text-[var(--app-text-muted)]">
                                <dt className="sr-only">Academic Building</dt>
                                <Building2 className="w-3.5 h-3.5 text-[var(--app-text-faint)] shrink-0 mt-0.5" />
                                <dd className="truncate">{dept.building}</dd>
                              </div>
                              <div className="pt-1 font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
                                <dt className="sr-only">Intake and Degrees</dt>
                                <dd className="truncate">
                                  {dept.intakeSeats} Intake Seats · {dept.degrees.join(', ')}
                                </dd>
                              </div>
                            </dl>
                          </div>
                        </div>

                        <div className="px-5 py-3.5 border-t border-[var(--app-border)] bg-[var(--app-surface)]/70 flex items-center justify-between gap-2">
                          <EditTriggerButton
                            target={{ kind: 'department', department: dept }}
                            label="Edit"
                            variant="compact"
                          />
                          <Link
                            href={href}
                            prefetch={true}
                            aria-busy={isOpening}
                            onMouseEnter={() => prefetchDepartment(dept)}
                            onFocus={() => prefetchDepartment(dept)}
                            onClick={() => onOpenDepartmentLink(dept)}
                            className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold bg-[var(--app-surface-2)] border border-[var(--app-border-strong)] text-[var(--app-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] transition-colors whitespace-nowrap"
                          >
                            {isOpening ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Opening...
                              </>
                            ) : (
                              <>
                                Department Portal
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </>
                            )}
                          </Link>
                        </div>
                      </MotionCard>
                    );
                  })}
                </div>
              ) : (
                /* Chairmen & Intake Roster View */
                <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] overflow-hidden">
                  {/* Mobile Roster Cards (< md) */}
                  <div className="md:hidden divide-y divide-[var(--app-border)]">
                    {group.items.map((dept) => {
                      const href = getDepartmentHref(dept);
                      const isOpening = openingDeptCode === dept.code;
                      return (
                        <div key={`mobile-roster-${dept.id}`} className="p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                            <span className="font-semibold text-[var(--app-accent-text)]">
                              {dept.officialCode ? `${dept.officialCode} · ${dept.code}` : dept.code}
                            </span>
                            <span className="text-[var(--app-text)] font-medium">
                              {dept.intakeSeats} seats
                            </span>
                          </div>
                          <div>
                            <Link
                              href={href}
                              prefetch={true}
                              onMouseEnter={() => prefetchDepartment(dept)}
                              onFocus={() => prefetchDepartment(dept)}
                              onClick={() => onOpenDepartmentLink(dept)}
                              className="font-serif text-base font-medium text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline underline-offset-4 block"
                            >
                              {dept.name}
                            </Link>
                            <p className="font-mono text-[11px] text-[var(--app-text-faint)] mt-0.5 tabular-nums">
                              Est. {dept.established}
                              {dept.facultyCount ? ` · ${dept.facultyCount} Faculty` : ''}
                            </p>
                          </div>
                          <div className="text-xs text-[var(--app-text-secondary)] space-y-0.5">
                            <p className="font-medium text-[var(--app-text)]">
                              Chair: {dept.chairmanName}
                            </p>
                            <p className="text-[var(--app-text-muted)]">{dept.building}</p>
                            <p className="font-mono text-[11px] text-[var(--app-text-faint)] pt-0.5">
                              {dept.degrees.join(' · ')}
                            </p>
                          </div>
                          <div className="pt-1">
                            <Link
                              href={href}
                              prefetch={true}
                              aria-busy={isOpening}
                              onMouseEnter={() => prefetchDepartment(dept)}
                              onFocus={() => prefetchDepartment(dept)}
                              onClick={() => onOpenDepartmentLink(dept)}
                              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
                            >
                              {isOpening ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  Opening
                                </>
                              ) : (
                                <>
                                  Open Department Portal
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </>
                              )}
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Roster Table (>= md) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--app-border-strong)] bg-[var(--app-surface-2)] font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                          <th scope="col" className="py-3 px-4 w-24">
                            Code
                          </th>
                          <th scope="col" className="py-3 px-4">
                            Department
                          </th>
                          <th scope="col" className="py-3 px-4">
                            Chairman &amp; Building
                          </th>
                          <th scope="col" className="py-3 px-4">
                            Degrees Offered
                          </th>
                          <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                            Intake
                          </th>
                          <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                            Portal
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--app-border)] text-sm">
                        {group.items.map((dept) => {
                          const href = getDepartmentHref(dept);
                          const isOpening = openingDeptCode === dept.code;
                          return (
                            <tr
                              key={dept.id}
                              className="hover:bg-[var(--app-surface-2)]/70 transition-colors"
                            >
                              <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[var(--app-accent-text)] tabular-nums whitespace-nowrap align-top">
                                {dept.officialCode
                                  ? `${dept.officialCode} · ${dept.code}`
                                  : dept.code}
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <Link
                                  href={href}
                                  prefetch={true}
                                  onMouseEnter={() => prefetchDepartment(dept)}
                                  onFocus={() => prefetchDepartment(dept)}
                                  onClick={() => onOpenDepartmentLink(dept)}
                                  className="font-serif text-base font-medium text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline underline-offset-4"
                                >
                                  {dept.name}
                                </Link>
                                <p className="font-mono text-[11px] text-[var(--app-text-faint)] mt-0.5 tabular-nums">
                                  Est. {dept.established}
                                  {dept.facultyCount ? ` · ${dept.facultyCount} Faculty` : ''}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <p className="text-xs sm:text-sm font-medium text-[var(--app-text)]">
                                  {dept.chairmanName}
                                </p>
                                <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
                                  {dept.building}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-xs text-[var(--app-text-secondary)] align-top">
                                {dept.degrees.join(' · ')}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono text-xs text-[var(--app-text)] tabular-nums whitespace-nowrap align-top">
                                {dept.intakeSeats} seats
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap align-top">
                                <Link
                                  href={href}
                                  prefetch={true}
                                  aria-busy={isOpening}
                                  onMouseEnter={() => prefetchDepartment(dept)}
                                  onFocus={() => prefetchDepartment(dept)}
                                  onClick={() => onOpenDepartmentLink(dept)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
                                >
                                  {isOpening ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      Opening
                                    </>
                                  ) : (
                                    <>
                                      Open
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </>
                                  )}
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
