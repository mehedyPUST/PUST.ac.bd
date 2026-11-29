'use client';

import type { RefObject } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  GraduationCap,
  Loader2,
  RefreshCw,
  Search,
  Users,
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

const FACULTY_ORDER: FacultyName[] = [
  'Faculty of Engineering and Technology',
  'Faculty of Science',
  'Faculty of Business Studies',
  'Faculty of Humanities and Social Science',
  'Faculty of Life and Earth Science',
];

interface AcademicsShowcaseProps {
  isLanding: boolean;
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

export function AcademicsShowcase({
  isLanding,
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
  const facultiesPresent = FACULTY_ORDER.filter((f) =>
    departments.some((d) => d.faculty === f)
  );
  const displayFaculties = facultiesPresent.length > 0 ? facultiesPresent : FACULTY_ORDER;

  const groupedByFaculty = displayFaculties
    .map((faculty) => ({
      faculty,
      items: filteredDepartments.filter((d) => d.faculty === faculty),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="space-y-8">
      {isLanding && (
        <MotionReveal className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-[var(--app-border)] card-surface-gradient">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Faculties
            </p>
            <p className="font-serif text-2xl font-medium text-[var(--app-accent-text)] mt-1 tabular-nums">
              {profile?.facultiesCount ?? displayFaculties.length}
            </p>
          </div>
          <div className="p-4 rounded-xl border border-[var(--app-border)] card-surface-gradient-alt">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Departments
            </p>
            <p className="font-serif text-2xl font-medium text-[var(--app-accent-text)] mt-1 tabular-nums">
              {departments.length || profile?.departmentsCount || 21}
            </p>
          </div>
          <div className="p-4 rounded-xl border border-[var(--app-border)] card-surface-gradient">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Degree Levels
            </p>
            <p className="font-serif text-2xl font-medium text-[var(--app-accent-text)] mt-1 tabular-nums">
              {resolved.academicExtras.degreePrograms.length}
            </p>
          </div>
          <div className="p-4 rounded-xl border border-[var(--app-border)] card-surface-gradient-alt">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Faculty Members
            </p>
            <p className="font-serif text-2xl font-medium text-[var(--app-accent-text)] mt-1 tabular-nums">
              {profile?.facultyMembersCount ?? 185}+
            </p>
          </div>
        </MotionReveal>
      )}

      {/* Search & Faculty Filter Toolbar */}
      <div className="editable-region card-surface-gradient rounded-2xl border border-[var(--app-border)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <label htmlFor="academics-dept-search" className="sr-only">
              Search department code, name, or chairman
            </label>
            <Search className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="academics-dept-search"
              type="search"
              value={deptQuery}
              onChange={(e) => onDeptQueryChange(e.target.value)}
              placeholder="Search department code, name, or chairman..."
              className="w-full pl-9 pr-3 py-2 min-h-[40px] text-xs sm:text-sm rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
            />
          </div>
          <EditTriggerButton
            target={{ kind: 'department', department: null }}
            label="Add Department"
            variant="compact"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter departments by faculty">
          <button
            type="button"
            onClick={() => onSelectFaculty('All')}
            aria-pressed={selectedFaculty === 'All'}
            className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              selectedFaculty === 'All'
                ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                : 'bg-[var(--app-surface)] text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
            }`}
          >
            All Faculties ({departments.length})
          </button>
          {displayFaculties.map((faculty) => {
            const shortLabel = faculty.replace(/^Faculty of\s+/i, '');
            const active = selectedFaculty === faculty;
            return (
              <button
                key={faculty}
                type="button"
                onClick={() => onSelectFaculty(faculty)}
                aria-pressed={active}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                    : 'bg-[var(--app-surface)] text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {dataError && (
        <div className="p-5 rounded-2xl border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--app-danger-text)]">
          <span>{dataError}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-danger-border)] text-[var(--app-danger-text)] hover:brightness-95 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
        </div>
      )}

      {loadingData && departments.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] overflow-hidden flex flex-col justify-between p-4"
            >
              <div className="h-28 w-full rounded-xl bg-[var(--app-surface-2)]" />
              <div className="space-y-2 pt-3">
                <div className="h-4 w-3/4 rounded bg-[var(--app-surface-2)]" />
                <div className="h-3 w-1/2 rounded bg-[var(--app-surface-2)]" />
              </div>
            </div>
          ))}
        </div>
      ) : groupedByFaculty.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--app-border)] card-surface-gradient-alt text-center space-y-3">
          <p className="text-sm text-[var(--app-text-muted)]">
            No departments matched your filter criteria.
          </p>
          {(selectedFaculty !== 'All' || deptQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                onSelectFaculty('All');
                onDeptQueryChange('');
              }}
              className="min-h-[38px] inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div ref={deptGroupsRef} className="space-y-8">
          {groupedByFaculty.map((group) => (
            <section key={group.faculty} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--app-border)] pb-2">
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[var(--app-text)]">
                  {group.faculty}
                </h2>
                <span className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums">
                  {group.items.length} Department{group.items.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                        <div className="h-32 w-full bg-[var(--app-surface-2)] relative overflow-hidden">
                          <ResilientImage
                            src={cover}
                            alt={`Department of ${dept.name}`}
                            containerClassName="w-full h-full"
                            frameClassName="w-full h-full"
                            fallbackMinHeightClassName="min-h-0 h-full"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent pointer-events-none" />
                          <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
                            <span className="font-mono text-xs font-semibold text-white tracking-wider">
                              {dept.code}
                            </span>
                            <span className="font-mono text-[11px] text-white/90 tabular-nums">
                              Est. {dept.established}
                            </span>
                          </div>
                        </div>

                        <div className="p-4 sm:p-5 space-y-2.5">
                          <h3 className="font-serif text-lg font-medium text-[var(--app-text)] leading-snug">
                            <Link
                              href={href}
                              onMouseEnter={() => prefetchDepartment(dept)}
                              onClick={() => onOpenDepartmentLink(dept)}
                              className="hover:text-[var(--app-accent-text)] hover:underline underline-offset-4"
                            >
                              {dept.name}
                            </Link>
                          </h3>
                          <p className="text-xs text-[var(--app-text-muted)] line-clamp-2 leading-relaxed">
                            {dept.summary}
                          </p>
                          <div className="pt-2 border-t border-[var(--app-border)] space-y-1 text-xs text-[var(--app-text-secondary)]">
                            <p className="flex items-center gap-1.5 truncate">
                              <Users className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0" />
                              <span className="truncate">Chair: {dept.chairmanName}</span>
                            </p>
                            <p className="flex items-center gap-1.5 truncate">
                              <Building2 className="w-3.5 h-3.5 text-[var(--app-text-faint)] shrink-0" />
                              <span className="truncate">{dept.building}</span>
                            </p>
                            <p className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--app-text-muted)] tabular-nums">
                              <GraduationCap className="w-3.5 h-3.5 text-[var(--app-text-faint)] shrink-0" />
                              <span>
                                Intake {dept.intakeSeats} · {dept.degrees.join(', ')}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="px-4 sm:px-5 pb-4 flex items-center justify-between gap-2">
                        <EditTriggerButton
                          target={{ kind: 'department', department: dept }}
                          label="Edit"
                          variant="compact"
                        />
                        <Link
                          href={href}
                          onMouseEnter={() => prefetchDepartment(dept)}
                          onClick={() => onOpenDepartmentLink(dept)}
                          className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-semibold bg-[var(--app-surface-2)] border border-[var(--app-border-strong)] text-[var(--app-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] transition-colors whitespace-nowrap"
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
