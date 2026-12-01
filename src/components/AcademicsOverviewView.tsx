'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  FileText,
  GraduationCap,
  Loader2,
  Presentation,
  Search,
  X,
} from 'lucide-react';
import type { ResolvedUniversityContent } from '../lib/cmsDefaults';
import { resolveDepartmentImage } from '../lib/departmentMedia';
import type { AppRoute } from '../lib/routes';
import type {
  DepartmentRecord,
  FacultyName,
  PublicationRecord,
  UniversityProfile,
} from '../types/pust';
import { MotionReveal } from './MotionPrimitives';
import { ResilientImage } from './ResilientImage';

interface AcademicsOverviewViewProps {
  departments: DepartmentRecord[];
  publications: PublicationRecord[];
  profile: UniversityProfile | null;
  resolved: ResolvedUniversityContent;
  openingDeptCode: string | null;
  getDepartmentHref: (dept: DepartmentRecord) => string;
  prefetchDepartment: (dept: DepartmentRecord) => void;
  onOpenDepartmentLink: (dept: DepartmentRecord) => void;
  onSelectFacultyAndNavigate: (faculty: 'All' | FacultyName, target: AppRoute) => void;
  onNavigate: (route: AppRoute | string) => void;
}

const FACULTY_SHORT_CODES: Record<FacultyName, string> = {
  'Faculty of Engineering and Technology': 'FET',
  'Faculty of Science': 'FS',
  'Faculty of Business Studies': 'FBS',
  'Faculty of Humanities and Social Science': 'FHSS',
  'Faculty of Life and Earth Science': 'FLES',
};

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

export function AcademicsOverviewView({
  departments,
  publications,
  profile,
  resolved,
  openingDeptCode,
  getDepartmentHref,
  prefetchDepartment,
  onOpenDepartmentLink,
  onSelectFacultyAndNavigate,
  onNavigate,
}: AcademicsOverviewViewProps) {
  const [quickQuery, setQuickQuery] = useState('');

  const sortedDepartments = useMemo(() => sortDepartments(departments), [departments]);

  const totalTeachers = useMemo(() => {
    const computed = sortedDepartments.reduce((s, d) => s + (d.facultyCount ?? 0), 0);
    return computed > 0 ? computed : profile?.facultyMembersCount ?? 185;
  }, [sortedDepartments, profile?.facultyMembersCount]);

  const totalIntakeSeats = useMemo(
    () => sortedDepartments.reduce((s, d) => s + (d.intakeSeats ?? 0), 0),
    [sortedDepartments]
  );

  const totalResearchWorks = useMemo(() => {
    const deptWorks = sortedDepartments.reduce((s, d) => s + (d.researchTotal ?? 0), 0);
    return deptWorks > 0 ? deptWorks : publications.length;
  }, [sortedDepartments, publications.length]);

  const facultyEntries = useMemo(() => {
    return resolved.academicExtras.facultyDeans.map((fac, idx) => {
      const facDepts = sortedDepartments.filter((d) => d.faculty === fac.faculty);
      const shortCode = fac.code.split('·')[0]?.trim() || FACULTY_SHORT_CODES[fac.faculty];
      const coverUrl = facDepts[0]
        ? resolveDepartmentImage(facDepts[0])
        : resolveDepartmentImage({ code: '', name: '', faculty: fac.faculty });
      const teachers = facDepts.reduce((s, d) => s + (d.facultyCount ?? 0), 0);
      const seats = facDepts.reduce((s, d) => s + (d.intakeSeats ?? 0), 0);
      return {
        fac,
        idx,
        shortCode,
        facDepts,
        coverUrl,
        teachers,
        seats,
      };
    });
  }, [resolved.academicExtras.facultyDeans, sortedDepartments]);

  const quickMatches = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    return sortedDepartments
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.code.toLowerCase().includes(q) ||
          (d.officialCode || '').toLowerCase().includes(q) ||
          d.chairmanName.toLowerCase().includes(q) ||
          d.faculty.toLowerCase().includes(q) ||
          d.building.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [quickQuery, sortedDepartments]);

  const nextCalendarEvents = useMemo(
    () => resolved.academicExtras.academicCalendar.slice(0, 3),
    [resolved.academicExtras.academicCalendar]
  );

  const totalFormsCount =
    resolved.academicExtras.downloadForms.length +
    (resolved.academicExtras.officialForms?.length ?? 0);

  return (
    <div className="space-y-12">
      {/* 1. Institutional Quantitative Metrics + Quick Department Jump */}
      <MotionReveal className="space-y-6">
        <dl className="grid grid-cols-2 lg:grid-cols-5 border-t border-b border-[var(--app-border-strong)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--app-border)]">
          <div className="py-4 pr-4 space-y-0.5">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Constituent Faculties
            </dt>
            <dd className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-accent-text)] tabular-nums">
              {String(facultyEntries.length || profile?.facultiesCount || 5).padStart(2, '0')}
            </dd>
          </div>
          <div className="py-4 px-4 space-y-0.5 border-l lg:border-l-0 border-[var(--app-border)]">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Departments
            </dt>
            <dd className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)] tabular-nums">
              {sortedDepartments.length || profile?.departmentsCount || 21}
            </dd>
          </div>
          <div className="py-4 pr-4 lg:px-4 space-y-0.5">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Faculty Members
            </dt>
            <dd className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)] tabular-nums">
              {totalTeachers}+
            </dd>
          </div>
          <div className="py-4 px-4 space-y-0.5 border-l lg:border-l-0 border-[var(--app-border)]">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Annual Intake
            </dt>
            <dd className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)] tabular-nums">
              {totalIntakeSeats > 0 ? totalIntakeSeats : '920'}
            </dd>
          </div>
          <div className="col-span-2 lg:col-span-1 py-4 lg:pl-4 space-y-0.5">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Indexed Research Works
            </dt>
            <dd className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-accent-text)] tabular-nums">
              {totalResearchWorks.toLocaleString('en-US')}
            </dd>
          </div>
        </dl>

        {/* Instant Department Lookup Strip */}
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <label htmlFor="academics-overview-quick-find" className="sr-only">
                Quick-find any academic department by code, name, or chairman
              </label>
              <Search className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="academics-overview-quick-find"
                type="search"
                enterKeyHint="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Quick-jump to any department (e.g. CSE, Pharmacy, 05, Wazed, Architecture)..."
                className="w-full pl-10 pr-11 py-2.5 min-h-[44px] sm:min-h-[42px] text-sm rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)] transition-colors"
              />
              {quickQuery && (
                <button
                  type="button"
                  onClick={() => setQuickQuery('')}
                  aria-label="Clear quick department search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[30px] sm:min-h-[30px] inline-flex items-center justify-center rounded-md text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/academics/departments"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] sm:min-h-[42px] rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors whitespace-nowrap"
              >
                Full Department Catalog
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/academics/chairmen"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] sm:min-h-[42px] rounded-lg text-xs font-semibold border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap"
              >
                Chairmen Roster
              </Link>
            </div>
          </div>

          {quickQuery.trim() && (
            <div className="pt-3 border-t border-[var(--app-border)]">
              {quickMatches.length === 0 ? (
                <p className="text-xs text-[var(--app-text-muted)] py-1">
                  No departments matched &ldquo;{quickQuery}&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--app-border)]">
                  {quickMatches.map((dept) => {
                    const isOpening = openingDeptCode === dept.code;
                    return (
                      <li key={dept.id}>
                        <Link
                          href={getDepartmentHref(dept)}
                          prefetch={true}
                          onMouseEnter={() => prefetchDepartment(dept)}
                          onFocus={() => prefetchDepartment(dept)}
                          onClick={() => onOpenDepartmentLink(dept)}
                          className="group flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-lg hover:bg-[var(--app-surface-2)] transition-colors"
                        >
                          <div className="flex items-baseline gap-3 min-w-0">
                            <span className="font-mono text-xs font-semibold text-[var(--app-accent-text)] tabular-nums shrink-0 w-20">
                              {dept.officialCode
                                ? `${dept.officialCode} · ${dept.code}`
                                : dept.code}
                            </span>
                            <span className="font-serif text-sm sm:text-base font-medium text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] truncate">
                              {dept.name}
                            </span>
                            <span className="hidden sm:inline text-xs text-[var(--app-text-faint)] truncate">
                              · {dept.chairmanName}
                            </span>
                          </div>
                          {isOpening ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[var(--app-accent-text)] shrink-0" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4 text-[var(--app-text-faint)] group-hover:text-[var(--app-accent-text)] shrink-0" />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </MotionReveal>

      {/* 2. Five Constituent Faculties — Architectural Gateway Grid */}
      <section aria-label="Constituent Academic Faculties" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--app-border-strong)] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--app-accent-text)]">
              Academic Governance &amp; Schools
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)]">
              Five Constituent Faculties
            </h2>
          </div>
          <Link
            href="/academics/faculty"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            All Deans &amp; Faculty Dossiers
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
          {facultyEntries.map(({ fac, idx, shortCode, facDepts, coverUrl, teachers, seats }) => {
            // 2 larger lead faculties on top row (col-span-3), 3 constituent faculties below (col-span-2) on lg+
            const colSpanClass = idx < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
            const shortName = fac.faculty.replace(/^Faculty of\s+/i, '');

            return (
              <MotionReveal
                key={fac.faculty}
                delay={idx * 0.04}
                className={`${colSpanClass} rounded-2xl border border-[var(--app-border)] ${
                  idx % 2 === 0 ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                } overflow-hidden flex flex-col justify-between`}
              >
                <div>
                  <div className="relative aspect-[16/9] w-full bg-[var(--app-surface-2)] overflow-hidden">
                    <ResilientImage
                      src={coverUrl}
                      alt={fac.faculty}
                      containerClassName="w-full h-full"
                      frameClassName="w-full h-full"
                      fallbackMinHeightClassName="min-h-0 h-full"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · {shortCode}
                      </span>
                      <span className="font-mono text-[11px] text-amber-200 tabular-nums">
                        {facDepts.length} {facDepts.length === 1 ? 'Dept' : 'Depts'}
                        {seats > 0 ? ` · ${seats} Seats` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="space-y-1">
                      <h3 className="font-serif text-xl font-semibold text-[var(--app-text)] leading-snug">
                        {fac.faculty}
                      </h3>
                      <p className="text-xs text-[var(--app-text-muted)]">
                        Dean: <span className="font-medium text-[var(--app-text-secondary)]">{fac.dean}</span>
                        {teachers > 0 ? ` · ${teachers} Faculty` : ''}
                      </p>
                    </div>

                    {/* Direct 1-click Constituent Department Links */}
                    {facDepts.length > 0 ? (
                      <ul className="border-t border-[var(--app-border)] pt-3 space-y-1">
                        {facDepts.map((dept) => {
                          const isOpening = openingDeptCode === dept.code;
                          return (
                            <li key={dept.id}>
                              <Link
                                href={getDepartmentHref(dept)}
                                prefetch={true}
                                onMouseEnter={() => prefetchDepartment(dept)}
                                onFocus={() => prefetchDepartment(dept)}
                                onClick={() => onOpenDepartmentLink(dept)}
                                className="group flex items-center justify-between gap-2 py-1 text-xs text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] transition-colors"
                              >
                                <span className="truncate">
                                  <span className="font-mono text-[11px] text-[var(--app-accent-text)] mr-2 tabular-nums">
                                    {dept.officialCode || dept.code}
                                  </span>
                                  <span className="group-hover:underline underline-offset-4">
                                    {dept.name}
                                  </span>
                                </span>
                                {isOpening ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--app-accent-text)] shrink-0" />
                                ) : (
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-text-faint)] group-hover:text-[var(--app-accent-text)] shrink-0" />
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="text-xs text-[var(--app-text-muted)] border-t border-[var(--app-border)] pt-3">
                        {fac.depts}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 sm:px-6 py-3.5 border-t border-[var(--app-border)] bg-[var(--app-surface)]/75 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectFacultyAndNavigate(fac.faculty, '/academics/departments')
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Browse {shortName}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    href="/academics/faculty"
                    className="font-mono text-[11px] text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] whitespace-nowrap"
                  >
                    {fac.email}
                  </Link>
                </div>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* 3. Degree Pathways & Outcome-Based Education Summary */}
      <MotionReveal className="pt-8 border-t border-[var(--app-border-strong)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--app-accent-text)]">
              4.00 Grading Ordinance · OBE Framework
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)]">
              Degree Conferral Pathways
            </h2>
          </div>
          <Link
            href="/academics/programs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Degree Matrix &amp; IIED
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 border-t border-b border-[var(--app-border)] divide-y md:divide-y-0 md:divide-x divide-[var(--app-border)]">
          {resolved.academicExtras.degreePrograms.map((prog, idx) => (
            <div key={`${prog.level}-${idx}`} className="py-5 md:px-5 first:md:pl-0 last:md:pr-0 space-y-2">
              <p className="font-mono text-[11px] font-semibold text-[var(--app-accent-text)] tabular-nums">
                {String(idx + 1).padStart(2, '0')} · {prog.credits}
              </p>
              <h3 className="font-serif text-lg font-medium text-[var(--app-text)] leading-snug">
                {prog.level}
              </h3>
              <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                {prog.degrees}
              </p>
              <p className="font-mono text-[11px] text-[var(--app-text-faint)] pt-1">
                {prog.duration}
              </p>
            </div>
          ))}
        </div>
      </MotionReveal>

      {/* 4. Academic Calendar, Forms, Scholarships & Research Operations Hub */}
      <MotionReveal className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)] font-semibold">
                Calendar
              </span>
              <Calendar className="w-4 h-4 text-[var(--app-accent-text)]" />
            </div>
            <h3 className="font-serif text-lg font-medium text-[var(--app-text)]">
              Academic Calendar 2025–2027
            </h3>
            <ul className="space-y-2 border-t border-[var(--app-border)] pt-3">
              {nextCalendarEvents.map((ev, i) => (
                <li key={`${ev.event}-${i}`} className="text-xs space-y-0.5">
                  <span className="font-mono text-[11px] text-[var(--app-accent-text)] tabular-nums">
                    {ev.date}
                  </span>
                  <p className="text-[var(--app-text-secondary)] line-clamp-1">{ev.event}</p>
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/academics/calendar"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
          >
            Open Full Calendar
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)] font-semibold">
                Forms Hub
              </span>
              <FileText className="w-4 h-4 text-[var(--app-accent-text)]" />
            </div>
            <h3 className="font-serif text-lg font-medium text-[var(--app-text)]">
              Digital &amp; Official Forms
            </h3>
            <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
              Access {totalFormsCount} interactive dashboard requisitions and official PDF / DOCX
              forms from the Registrar &amp; Controller of Examinations.
            </p>
          </div>
          <Link
            href="/academics/forms-download"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
          >
            Browse Forms Hub
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)] font-semibold">
                Financial Aid
              </span>
              <Award className="w-4 h-4 text-[var(--app-accent-text)]" />
            </div>
            <h3 className="font-serif text-lg font-medium text-[var(--app-text)]">
              Scholarships &amp; Stipends
            </h3>
            <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
              {resolved.academicExtras.scholarships.length} institutional award programs including
              PUST Dean&apos;s List merit scholarships, UGC stipends, and research fellowships.
            </p>
          </div>
          <Link
            href="/academics/scholarship"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
          >
            View Scholarships
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)] font-semibold">
                Research &amp; Events
              </span>
              <BookOpen className="w-4 h-4 text-[var(--app-accent-text)]" />
            </div>
            <h3 className="font-serif text-lg font-medium text-[var(--app-text)]">
              Journals, Publications &amp; Seminars
            </h3>
            <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
              Explore {publications.length} indexed publications,{' '}
              {profile?.journals?.length ?? 3} university periodicals, and{' '}
              {resolved.upcomingSeminars.length} scheduled IQAC &amp; departmental seminars.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/academics/publications"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
            >
              Research
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => onNavigate('/academics/seminars')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:underline cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              Seminars
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/governance/academic-ordinance')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:underline cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Ordinance
            </button>
          </div>
        </div>
      </MotionReveal>
    </div>
  );
}
