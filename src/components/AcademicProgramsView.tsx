'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  ChevronDown,
  ExternalLink,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import type { ResolvedUniversityContent } from '../lib/cmsDefaults';
import type { AppRoute } from '../lib/routes';
import type { DegreeProgramItem, DepartmentRecord } from '../types/pust';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionReveal } from './MotionPrimitives';
import { ResilientImage } from './ResilientImage';
import { ScrollableFilterBar } from './ScrollableFilterBar';

interface AcademicProgramsViewProps {
  degreePrograms: DegreeProgramItem[];
  departments: DepartmentRecord[];
  governanceContent: ResolvedUniversityContent['governanceContent'];
  openingDeptCode: string | null;
  getDepartmentHref: (dept: DepartmentRecord) => string;
  prefetchDepartment: (dept: DepartmentRecord) => void;
  onOpenDepartmentLink: (dept: DepartmentRecord) => void;
  onNavigate: (route: AppRoute | string) => void;
}

type DegreeTierFilter = 'all' | 'undergraduate' | 'graduate' | 'doctoral' | 'executive';

const IIED_VISUAL_URL =
  'https://i.ibb.co.com/FLNWQqzY/pust-engineering-lab-1795431408924.jpg';

function inferProgramTier(prog: DegreeProgramItem): Exclude<DegreeTierFilter, 'all'> {
  const haystack = `${prog.level} ${prog.degrees}`.toLowerCase();
  if (/\b(ph\.?d|m\.?phil|doctoral|fellowship)\b/i.test(haystack)) return 'doctoral';
  if (/\b(emba|evening|executive)\b/i.test(haystack)) return 'executive';
  if (/\b(graduate|master|m\.sc|m\.eng|m\.pharm|m\.b\.a|m\.a\.|m\.s\.s|m\.u\.r\.p)\b/i.test(haystack)) {
    return 'graduate';
  }
  return 'undergraduate';
}

function getTierKicker(tier: Exclude<DegreeTierFilter, 'all'>): string {
  switch (tier) {
    case 'undergraduate':
      return 'Undergraduate Honors & Professional';
    case 'graduate':
      return 'Postgraduate & Master Tracks';
    case 'doctoral':
      return 'Doctoral & M.Phil. Research';
    case 'executive':
      return 'Executive & Evening Cohorts';
  }
}

function matchesDepartmentTier(
  dept: DepartmentRecord,
  tier: Exclude<DegreeTierFilter, 'all'>
): boolean {
  const joined = (dept.degrees || []).join(' ');
  switch (tier) {
    case 'undergraduate':
      return /\b(b\.sc|b\.b\.a|b\.u\.r\.p|b\.arch|b\.pharm|b\.a\.|b\.s\.s)\b/i.test(joined);
    case 'graduate':
      return /\b(m\.sc|m\.eng|m\. engineering|m\.pharm|m\.b\.a|m\.a\.|m\.s\.s|m\.u\.r\.p)\b/i.test(
        joined
      );
    case 'doctoral':
      return /\b(m\.phil|ph\.?d)\b/i.test(joined);
    case 'executive':
      return /\b(emba|evening)\b/i.test(joined);
  }
}

function parseDegreeList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function AcademicProgramsView({
  degreePrograms,
  departments,
  governanceContent,
  openingDeptCode,
  getDepartmentHref,
  prefetchDepartment,
  onOpenDepartmentLink,
  onNavigate,
}: AcademicProgramsViewProps) {
  const [expandedTierIdx, setExpandedTierIdx] = useState<number | null>(null);
  const [matrixFilter, setMatrixFilter] = useState<DegreeTierFilter>('all');
  const [matrixQuery, setMatrixQuery] = useState('');

  const sortedDepartments = useMemo(() => {
    return [...departments].sort((a, b) => {
      const codeA = Number(a.officialCode || 999);
      const codeB = Number(b.officialCode || 999);
      if (!Number.isNaN(codeA) && !Number.isNaN(codeB) && codeA !== codeB) {
        return codeA - codeB;
      }
      return a.name.localeCompare(b.name);
    });
  }, [departments]);

  const enrichedPrograms = useMemo(() => {
    return degreePrograms.map((prog, idx) => {
      const tier = inferProgramTier(prog);
      const offeringDepts = sortedDepartments.filter((d) => matchesDepartmentTier(d, tier));
      const degreeTokens = parseDegreeList(prog.degrees);
      return {
        prog,
        idx,
        tier,
        kicker: getTierKicker(tier),
        offeringDepts,
        degreeTokens,
      };
    });
  }, [degreePrograms, sortedDepartments]);

  const filteredMatrixDepartments = useMemo(() => {
    const q = matrixQuery.trim().toLowerCase();
    return sortedDepartments.filter((dept) => {
      if (matrixFilter !== 'all' && !matchesDepartmentTier(dept, matrixFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        dept.name.toLowerCase().includes(q) ||
        dept.code.toLowerCase().includes(q) ||
        (dept.officialCode || '').toLowerCase().includes(q) ||
        dept.faculty.toLowerCase().includes(q) ||
        dept.degrees.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [sortedDepartments, matrixFilter, matrixQuery]);

  const totalAnnualSeats = useMemo(
    () => sortedDepartments.reduce((sum, d) => sum + (d.intakeSeats || 0), 0),
    [sortedDepartments]
  );

  return (
    <div className="editable-region space-y-12">
      {/* Editorial Header Strip & CMS Edit Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--app-border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--app-accent-text)]">
            Outcome-Based Education (OBE) · Bi-Semester Credit Framework
          </p>
          <p className="text-sm text-[var(--app-text-muted)] max-w-2xl leading-relaxed">
            Degree-conferral pathways governed by the PUST Academic Ordinance across{' '}
            {degreePrograms.length} academic levels,{' '}
            {sortedDepartments.length > 0 ? sortedDepartments.length : 21} constituent departments
            {totalAnnualSeats > 0 ? `, and ${totalAnnualSeats} annual undergraduate intake seats.` : '.'}
          </p>
        </div>
        <EditTriggerButton
          target={{ kind: 'degree-programs' }}
          label="Edit Programs"
          variant="compact"
        />
      </div>

      {/* Section 1: Degree Tiers Editorial Ledger */}
      {enrichedPrograms.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-2)] text-sm text-[var(--app-text-muted)]">
          No academic degree programs have been published yet.
        </div>
      ) : (
        <section aria-label="Degree Pathways" className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[var(--app-text)]">
              Degree Conferral Architecture
            </h2>
            <span className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums">
              {enrichedPrograms.length} Official Academic Tracks
            </span>
          </div>

          <div className="border-t border-b border-[var(--app-border-strong)] divide-y divide-[var(--app-border)]">
            {enrichedPrograms.map(({ prog, idx, kicker, offeringDepts, degreeTokens }) => {
              const isExpanded = expandedTierIdx === idx;
              return (
                <MotionReveal key={`${prog.level}-${idx}`} delay={idx * 0.04}>
                  <article className="py-7 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                    {/* Col 1: Index, Level Title & Duration */}
                    <div className="lg:col-span-4 space-y-2">
                      <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--app-accent-text)] font-medium tabular-nums">
                        {String(idx + 1).padStart(2, '0')} / {kicker}
                      </p>
                      <h3 className="font-serif text-2xl font-semibold text-[var(--app-text)] leading-tight [text-wrap:balance]">
                        {prog.level}
                      </h3>
                      <p className="font-mono text-xs text-[var(--app-text-muted)] pt-0.5">
                        {prog.duration}
                      </p>
                    </div>

                    {/* Col 2: Conferred Degrees & Offering Departments Toggle */}
                    <div className="lg:col-span-5 space-y-3.5">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)] mb-1.5">
                          Degrees &amp; Credentials Conferred
                        </p>
                        <p className="text-sm sm:text-[15px] font-medium text-[var(--app-text)] leading-relaxed">
                          {degreeTokens.join(' · ')}
                        </p>
                      </div>

                      {offeringDepts.length > 0 && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTierIdx((prev) => (prev === idx ? null : idx))
                            }
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4 cursor-pointer"
                          >
                            <span>
                              {isExpanded ? 'Hide' : 'View'} {offeringDepts.length} Offering{' '}
                              {offeringDepts.length === 1 ? 'Department' : 'Departments'}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {isExpanded && (
                            <ul className="mt-3 pt-3 border-t border-[var(--app-border)] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                              {offeringDepts.map((dept) => {
                                const isOpening = openingDeptCode === dept.code;
                                return (
                                  <li key={dept.id}>
                                    <Link
                                      href={getDepartmentHref(dept)}
                                      prefetch={true}
                                      onMouseEnter={() => prefetchDepartment(dept)}
                                      onFocus={() => prefetchDepartment(dept)}
                                      onClick={() => onOpenDepartmentLink(dept)}
                                      className="group inline-flex items-center gap-1.5 text-xs text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] py-0.5 cursor-pointer"
                                    >
                                      {isOpening ? (
                                        <Loader2 className="w-3 h-3 animate-spin text-[var(--app-accent-text)] shrink-0" />
                                      ) : (
                                        <span className="font-mono text-[11px] text-[var(--app-accent-text)] tabular-nums shrink-0">
                                          {dept.code}
                                        </span>
                                      )}
                                      <span className="truncate group-hover:underline">
                                        {dept.name}
                                      </span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Col 3: Quantitative Credit & Admission Specifications */}
                    <dl className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-[var(--app-border)] pt-4 lg:pt-0 lg:pl-6 space-y-3 text-xs">
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                          Credit Load
                        </dt>
                        <dd className="font-mono font-medium text-[var(--app-text)] mt-0.5 tabular-nums">
                          {prog.credits}
                        </dd>
                      </div>
                      <div className="pt-2.5 border-t border-[var(--app-border)]">
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                          Admission Pathway
                        </dt>
                        <dd className="text-[var(--app-text-secondary)] mt-0.5 leading-relaxed">
                          {prog.entry}
                        </dd>
                      </div>
                    </dl>
                  </article>
                </MotionReveal>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 2: Live Departmental Degree & Intake Matrix */}
      {sortedDepartments.length > 0 && (
        <section aria-label="Departmental Degree Matrix" className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--app-accent-text)]">
                Program Roster by Department
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)]">
                Departmental Degree Matrix
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-auto sm:min-w-[240px] flex-1 sm:flex-initial">
                <label htmlFor="program-matrix-search" className="sr-only">
                  Filter departments or degrees
                </label>
                <Search className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="program-matrix-search"
                  type="search"
                  enterKeyHint="search"
                  value={matrixQuery}
                  onChange={(e) => setMatrixQuery(e.target.value)}
                  placeholder="Filter by dept, degree (e.g. B.Arch, M.Sc.)..."
                  className="w-full sm:w-72 pl-9 pr-11 py-2 min-h-[44px] sm:min-h-[40px] text-xs sm:text-sm rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:outline-none focus:border-[var(--app-accent)]"
                />
                {matrixQuery && (
                  <button
                    type="button"
                    onClick={() => setMatrixQuery('')}
                    aria-label="Clear program search"
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[30px] sm:min-h-[30px] inline-flex items-center justify-center rounded-md text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <ScrollableFilterBar
            as="div"
            variant="plain"
            aria-label="Filter departmental matrix by degree tier"
            className="w-full"
            trackClassName="gap-1.5"
          >
            {(
              [
                { id: 'all', label: `All Departments (${sortedDepartments.length})` },
                { id: 'undergraduate', label: 'Undergraduate (Honors / Engg.)' },
                { id: 'graduate', label: "Postgraduate (Master's)" },
                { id: 'doctoral', label: 'M.Phil. / Doctoral' },
                { id: 'executive', label: 'Executive / EMBA' },
              ] as Array<{ id: DegreeTierFilter; label: string }>
            ).map((tab) => {
              const active = matrixFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMatrixFilter(tab.id)}
                  aria-pressed={active}
                  className={`px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                      : 'bg-[var(--app-surface)] text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </ScrollableFilterBar>

          {filteredMatrixDepartments.length === 0 ? (
            <div className="p-8 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-2)] text-center space-y-3">
              <p className="text-sm text-[var(--app-text-muted)]">
                No department programs matched &ldquo;{matrixQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMatrixFilter('all');
                  setMatrixQuery('');
                }}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] cursor-pointer"
              >
                Reset Matrix Filter
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] overflow-hidden">
              {/* Mobile Degree Matrix Cards (< md) */}
              <div className="md:hidden divide-y divide-[var(--app-border)]">
                {filteredMatrixDepartments.map((dept) => {
                  const isOpening = openingDeptCode === dept.code;
                  return (
                    <div key={`mobile-${dept.id}`} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-[var(--app-accent-text)]">
                          {dept.officialCode ? `${dept.officialCode} · ${dept.code}` : dept.code}
                        </span>
                        <span className="text-[var(--app-text-secondary)] font-medium">
                          {dept.intakeSeats} seats
                        </span>
                      </div>
                      <div>
                        <Link
                          href={getDepartmentHref(dept)}
                          prefetch={true}
                          onMouseEnter={() => prefetchDepartment(dept)}
                          onFocus={() => prefetchDepartment(dept)}
                          onClick={() => onOpenDepartmentLink(dept)}
                          className="font-serif text-base font-medium text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline underline-offset-4 block"
                        >
                          {dept.name}
                        </Link>
                        <p className="text-xs text-[var(--app-text-muted)] mt-0.5">{dept.faculty}</p>
                      </div>
                      <p className="font-mono text-xs text-[var(--app-text-secondary)] leading-relaxed">
                        {dept.degrees.join(' · ')}
                      </p>
                      <div className="pt-1">
                        <Link
                          href={getDepartmentHref(dept)}
                          prefetch={true}
                          aria-busy={isOpening}
                          onMouseEnter={() => prefetchDepartment(dept)}
                          onFocus={() => prefetchDepartment(dept)}
                          onClick={() => onOpenDepartmentLink(dept)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
                        >
                          {isOpening ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Opening
                            </>
                          ) : (
                            <>
                              Curriculum &amp; Portal
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </>
                          )}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Degree Matrix Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--app-border-strong)] bg-[var(--app-surface-2)] font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                      <th scope="col" className="py-3 px-4 w-24">
                        Code
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Department &amp; Faculty
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Degrees Offered
                      </th>
                      <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                        Annual Intake
                      </th>
                      <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                        Portal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--app-border)] text-sm">
                    {filteredMatrixDepartments.map((dept) => {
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
                              href={getDepartmentHref(dept)}
                              prefetch={true}
                              onMouseEnter={() => prefetchDepartment(dept)}
                              onFocus={() => prefetchDepartment(dept)}
                              onClick={() => onOpenDepartmentLink(dept)}
                              className="font-serif text-base font-medium text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline underline-offset-4"
                            >
                              {dept.name}
                            </Link>
                            <p className="text-xs text-[var(--app-text-muted)] mt-0.5">
                              {dept.faculty}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[var(--app-text-secondary)] leading-relaxed align-top">
                            {dept.degrees.join(' · ')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs text-[var(--app-text)] tabular-nums whitespace-nowrap align-top">
                            {dept.intakeSeats} seats
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap align-top">
                            <Link
                              href={getDepartmentHref(dept)}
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
                                  Curriculum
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
      )}

      {/* Section 3: Academic Ordinance Standards & IIED Institute Showcase */}
      <MotionReveal className="pt-8 border-t border-[var(--app-border-strong)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left: Academic Ordinance & OBE Assessment Standards */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--app-accent-text)]">
              Assessment &amp; Conferral Standards
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)]">
              PUST Academic Ordinance &amp; 4.00 Grading Scale
            </h2>
            <p className="text-sm text-[var(--app-text-secondary)] leading-relaxed max-w-[66ch]">
              {governanceContent.ordinanceIntro}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 border-t border-b border-[var(--app-border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--app-border)]">
            {governanceContent.ordinanceRules.slice(0, 4).map((rule, i) => (
              <div
                key={rule.label}
                className={`py-3.5 ${
                  i % 2 === 0 ? 'sm:pr-5' : 'sm:pl-5'
                } ${i >= 2 ? 'sm:border-t sm:border-[var(--app-border)]' : ''} space-y-1`}
              >
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                  {rule.label}
                </dt>
                <dd className="text-xs sm:text-sm font-medium text-[var(--app-text)] leading-snug">
                  {rule.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/governance/academic-ordinance#cgpa-calculator"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors whitespace-nowrap"
            >
              <Calculator className="w-3.5 h-3.5" />
              SGPA / CGPA Calculator
            </Link>
            <button
              type="button"
              onClick={() => onNavigate('/governance/academic-ordinance')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Full Academic Ordinance
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admissions')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Admissions &amp; GST Guide
            </button>
          </div>
        </div>

        {/* Right: Official Specialized Institute (IIED) */}
        <aside className="lg:col-span-5 rounded-2xl border border-[var(--app-border)] card-surface-gradient-alt overflow-hidden">
          <div className="relative aspect-[16/9] w-full bg-[var(--app-surface-2)]">
            <ResilientImage
              src={IIED_VISUAL_URL}
              alt="Institute of Innovation and Entrepreneurship Development (IIED) laboratories"
              containerClassName="w-full h-full"
              frameClassName="w-full h-full"
              fallbackMinHeightClassName="min-h-0 h-full"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent pointer-events-none" />
            <p className="absolute bottom-3 left-4 right-4 font-mono text-[11px] uppercase tracking-widest text-amber-200 pointer-events-none">
              Specialized University Institute · IIED
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[var(--app-text)] leading-snug">
              Institute of Innovation and Entrepreneurship Development (IIED)
            </h2>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] leading-relaxed">
              Dedicated PUST institute advancing applied technology transfer, startup incubation,
              interdisciplinary policy research, and industry-academia collaboration across
              engineering, science, and business faculties.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-border)]">
              <span className="font-mono text-[11px] text-[var(--app-text-faint)]">
                pust.ac.bd/academic/Institute
              </span>
              <a
                href="https://pust.ac.bd/academic/Institute"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap"
              >
                Official IIED Portal
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </aside>
      </MotionReveal>
    </div>
  );
}
