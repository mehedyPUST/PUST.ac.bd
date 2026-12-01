'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  Copy,
  Loader2,
  Mail,
  Phone,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { resolveDepartmentImage } from '../lib/departmentMedia';
import { getDepartmentPersonHref, sanitizeTelHref } from '../lib/departmentPeople';
import { isSafeMediaUrl } from '../lib/media';
import type {
  DepartmentPersonRecord,
  DepartmentRecord,
  FacultyDeanItem,
  FacultyName,
} from '../types/pust';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionReveal } from './MotionPrimitives';
import { ResilientImage } from './ResilientImage';
import { ScrollableFilterBar } from './ScrollableFilterBar';

interface FacultyDirectoryViewProps {
  facultyDeans: FacultyDeanItem[];
  departments: DepartmentRecord[];
  copiedContact: string | null;
  onCopyContact: (value: string) => void;
  openingDeptCode: string | null;
  getDepartmentHref: (dept: DepartmentRecord) => string;
  prefetchDepartment: (dept: DepartmentRecord) => void;
  onOpenDepartmentLink: (dept: DepartmentRecord) => void;
  onExploreDepartments: (faculty: FacultyName) => void;
}

function getShortFacultyName(faculty: string): string {
  return faculty.replace(/^Faculty of\s+/i, '').trim();
}

function getFacultyShortCode(fac: FacultyDeanItem): string {
  const token = (fac.code || '').split('·')[0]?.trim();
  if (token) return token;
  return getShortFacultyName(fac.faculty)
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function getDeanScopeCodes(fac: FacultyDeanItem): string {
  const match = /\(([^)]+)\)/.exec(fac.code || '');
  return match ? match[1] : '';
}

function normalizePersonName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(prof\.?|professor|dr\.?|engr\.?|mr\.?|ms\.?|mrs\.?)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getInitials(name: string): string {
  const cleaned = name
    .replace(/\b(prof\.?|professor|dr\.?|md\.?|engr\.?|mr\.?|ms\.?|mrs\.?)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length === 0) return 'PU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function findDeanProfile(
  deanName: string,
  facDepts: DepartmentRecord[]
): { dept: DepartmentRecord; person: DepartmentPersonRecord } | null {
  const target = normalizePersonName(deanName);
  if (!target) return null;

  for (const dept of facDepts) {
    const candidates: DepartmentPersonRecord[] = [
      ...(dept.chairmanProfile ? [dept.chairmanProfile] : []),
      ...(dept.facultyMembers || []),
    ];
    for (const person of candidates) {
      if (normalizePersonName(person.name) === target) {
        return { dept, person };
      }
    }
  }
  return null;
}

function resolveFacultyCover(fac: FacultyDeanItem, facDepts: DepartmentRecord[]): string {
  const leadDept = facDepts[0];
  if (leadDept) {
    return resolveDepartmentImage(leadDept);
  }
  return resolveDepartmentImage({
    code: '',
    name: '',
    faculty: fac.faculty,
  });
}

export function FacultyDirectoryView({
  facultyDeans,
  departments,
  copiedContact,
  onCopyContact,
  openingDeptCode,
  getDepartmentHref,
  prefetchDepartment,
  onOpenDepartmentLink,
  onExploreDepartments,
}: FacultyDirectoryViewProps) {
  const [selectedFaculty, setSelectedFaculty] = useState<'All' | FacultyName>('All');
  const [query, setQuery] = useState('');

  const enrichedFaculties = useMemo(() => {
    return facultyDeans.map((fac, idx) => {
      const facDepts = departments
        .filter((d) => d.faculty === fac.faculty)
        .sort((a, b) => {
          const codeA = Number(a.officialCode || 999);
          const codeB = Number(b.officialCode || 999);
          if (!Number.isNaN(codeA) && !Number.isNaN(codeB) && codeA !== codeB) {
            return codeA - codeB;
          }
          return a.name.localeCompare(b.name);
        });
      const facTeachers = facDepts.reduce((sum, d) => sum + (d.facultyCount ?? 0), 0);
      const facSeats = facDepts.reduce((sum, d) => sum + (d.intakeSeats ?? 0), 0);
      const facWorks = facDepts.reduce((sum, d) => sum + (d.researchTotal ?? 0), 0);
      const shortCode = getFacultyShortCode(fac);
      const shortName = getShortFacultyName(fac.faculty);
      const scopeCodes = getDeanScopeCodes(fac);
      const deanMatch = findDeanProfile(fac.dean, facDepts);
      const coverUrl = resolveFacultyCover(fac, facDepts);
      const anchorId = `faculty-dossier-${shortCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

      return {
        fac,
        index: idx,
        facDepts,
        facTeachers,
        facSeats,
        facWorks,
        shortCode,
        shortName,
        scopeCodes,
        deanMatch,
        coverUrl,
        anchorId,
      };
    });
  }, [facultyDeans, departments]);

  const visibleFaculties = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedFaculties.filter((entry) => {
      if (selectedFaculty !== 'All' && entry.fac.faculty !== selectedFaculty) {
        return false;
      }
      if (!q) return true;

      const matchesFacultyMeta =
        entry.fac.faculty.toLowerCase().includes(q) ||
        entry.shortCode.toLowerCase().includes(q) ||
        entry.fac.dean.toLowerCase().includes(q) ||
        (entry.fac.qualification || '').toLowerCase().includes(q) ||
        (entry.fac.researchArea || '').toLowerCase().includes(q) ||
        entry.fac.depts.toLowerCase().includes(q);

      if (matchesFacultyMeta) return true;

      return entry.facDepts.some(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.code.toLowerCase().includes(q) ||
          (d.officialCode || '').toLowerCase().includes(q) ||
          d.chairmanName.toLowerCase().includes(q) ||
          d.building.toLowerCase().includes(q)
      );
    });
  }, [enrichedFaculties, selectedFaculty, query]);

  function scrollToFacultyDossier(anchorId: string) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(anchorId);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <div className="editable-region space-y-10">
      {/* Editorial Utility Strip & CMS Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--app-border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--app-accent-text)]">
            Statutory Academic Leadership · Verified via pust.ac.bd
          </p>
          <p className="text-sm text-[var(--app-text-muted)] max-w-2xl leading-relaxed">
            Browse the {facultyDeans.length} constituent academic faculties, statutory Dean offices,
            research specializations, and {departments.length > 0 ? departments.length : 21}{' '}
            affiliated degree-granting departments.
          </p>
        </div>
        <EditTriggerButton
          target={{ kind: 'faculty-deans' }}
          label="Edit Faculty Deans"
          variant="compact"
        />
      </div>

      {/* Filter, Search & Quick-Jump Academic Index */}
      <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:flex-1 lg:min-w-[240px]">
            <label htmlFor="faculty-directory-search" className="sr-only">
              Search faculty, dean name, research area, or constituent department
            </label>
            <Search className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="faculty-directory-search"
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search faculty, Dean name, research focus, or department..."
              className="w-full pl-10 pr-11 py-2 min-h-[44px] text-sm rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)] transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear faculty search"
                className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-1.5 inline-flex items-center justify-center rounded-lg text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer"
              >
                <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            )}
          </div>

          <p className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums shrink-0">
            Showing {visibleFaculties.length} of {enrichedFaculties.length} Faculties
          </p>
        </div>

        <ScrollableFilterBar
          as="div"
          variant="plain"
          aria-label="Filter faculties"
          className="w-full"
          trackClassName="gap-1.5"
        >
          <button
            type="button"
            onClick={() => setSelectedFaculty('All')}
            aria-pressed={selectedFaculty === 'All'}
            className={`px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedFaculty === 'All'
                ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                : 'bg-[var(--app-surface-2)] text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
            }`}
          >
            All {enrichedFaculties.length} Faculties
          </button>
          {enrichedFaculties.map((entry) => {
            const active = selectedFaculty === entry.fac.faculty;
            return (
              <button
                key={entry.fac.faculty}
                type="button"
                onClick={() => setSelectedFaculty(entry.fac.faculty)}
                aria-pressed={active}
                className={`px-3.5 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                    : 'bg-[var(--app-surface-2)] text-[var(--app-text-secondary)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
                }`}
              >
                <span className="font-mono opacity-80 mr-1.5">{entry.shortCode}</span>
                {entry.shortName}
              </button>
            );
          })}
        </ScrollableFilterBar>

        {/* Architectural Quick-Jump Matrix (visible when showing all faculties without text filter) */}
        {selectedFaculty === 'All' && !query.trim() && enrichedFaculties.length > 0 && (
          <div className="pt-4 border-t border-[var(--app-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--app-border)]">
            {enrichedFaculties.map((entry) => (
              <button
                key={entry.fac.faculty}
                type="button"
                onClick={() => scrollToFacultyDossier(entry.anchorId)}
                className="group text-left min-h-[44px] py-3 sm:py-1 sm:px-4 first:sm:pl-0 last:sm:pr-0 hover:bg-[var(--app-surface-2)]/60 sm:rounded-lg transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--app-accent-text)] tabular-nums">
                    {String(entry.index + 1).padStart(2, '0')} · {entry.shortCode}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
                    {entry.facDepts.length} {entry.facDepts.length === 1 ? 'Dept' : 'Depts'}
                  </span>
                </div>
                <p className="font-serif text-sm font-medium text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] transition-colors line-clamp-1">
                  {entry.shortName}
                </p>
                <p className="text-xs text-[var(--app-text-muted)] truncate">{entry.fac.dean}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty State */}
      {enrichedFaculties.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-2)] text-sm text-[var(--app-text-muted)]">
          No faculty dean records have been published yet.
        </div>
      ) : visibleFaculties.length === 0 ? (
        <div className="p-10 rounded-2xl border border-[var(--app-border)] card-surface-gradient text-center space-y-3">
          <p className="font-serif text-lg font-medium text-[var(--app-text)]">
            No faculties matched your search
          </p>
          <p className="text-sm text-[var(--app-text-muted)] max-w-md mx-auto">
            Try searching by faculty acronym (FET, FS, FBS, FHSS, FLES), Dean surname, research
            keyword, or department code.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedFaculty('All');
              setQuery('');
            }}
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors cursor-pointer"
          >
            Show All Faculties
          </button>
        </div>
      ) : (
        /* Editorial Asymmetric Faculty Dossiers */
        <div className="space-y-12 lg:space-y-16">
          {visibleFaculties.map((entry) => {
            const {
              fac,
              index,
              facDepts,
              facTeachers,
              facSeats,
              facWorks,
              shortCode,
              shortName,
              scopeCodes,
              deanMatch,
              coverUrl,
              anchorId,
            } = entry;

            const isPrimaryCopied = copiedContact === fac.email;
            const deanPhoto =
              deanMatch?.person.photoUrl && isSafeMediaUrl(deanMatch.person.photoUrl)
                ? deanMatch.person.photoUrl
                : null;
            const deanProfileHref = deanMatch
              ? getDepartmentPersonHref(deanMatch.dept.code, deanMatch.person.id)
              : null;

            return (
              <MotionReveal key={fac.faculty} delay={index * 0.03}>
                <article
                  id={anchorId}
                  className="scroll-mt-24 pt-8 lg:pt-10 border-t border-[var(--app-border-strong)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
                >
                  {/* LEFT RAIL: Faculty Masthead, Visual Plate & Quantitative Scope */}
                  <div className="lg:col-span-5 space-y-5">
                    <div className="space-y-2">
                      <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--app-accent-text)] font-medium tabular-nums">
                        {String(index + 1).padStart(2, '0')} / {shortCode}
                        {scopeCodes ? ` · ${scopeCodes}` : ''}
                      </p>
                      <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)] tracking-tight leading-[1.15] [text-wrap:balance]">
                        {fac.faculty}
                      </h2>
                    </div>

                    <figure className="space-y-2">
                      <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-[var(--app-border)] bg-[var(--app-surface-2)]">
                        <ResilientImage
                          src={coverUrl}
                          alt={`${fac.faculty} academic precinct`}
                          containerClassName="w-full h-full"
                          frameClassName="w-full h-full"
                          fallbackMinHeightClassName="min-h-0 h-full"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent pointer-events-none" />
                        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-3 pointer-events-none">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-white/95">
                            {shortCode} Precinct
                          </span>
                          <span className="font-mono text-[11px] text-amber-200 tabular-nums">
                            {facDepts.length}{' '}
                            {facDepts.length === 1 ? 'Department' : 'Departments'}
                          </span>
                        </div>
                      </div>
                      <figcaption className="text-xs font-serif italic text-[var(--app-text-faint)] leading-snug">
                        Fig. {String(index + 1).padStart(2, '0')} — Academic wing &amp; constituent
                        programs of the {fac.faculty}.
                      </figcaption>
                    </figure>

                    {/* Quantitative Scope Grid */}
                    <dl className="grid grid-cols-2 border-t border-b border-[var(--app-border)] divide-x divide-[var(--app-border)]">
                      <div className="py-3.5 pr-4 space-y-0.5">
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                          Departments
                        </dt>
                        <dd className="font-serif text-xl font-semibold text-[var(--app-text)] tabular-nums">
                          {String(facDepts.length || 0).padStart(2, '0')}
                        </dd>
                      </div>
                      <div className="py-3.5 pl-4 space-y-0.5">
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                          Faculty Strength
                        </dt>
                        <dd className="font-serif text-xl font-semibold text-[var(--app-text)] tabular-nums">
                          {facTeachers > 0 ? facTeachers : '—'}
                        </dd>
                      </div>
                      <div className="py-3.5 pr-4 border-t border-[var(--app-border)] space-y-0.5">
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                          Annual Intake
                        </dt>
                        <dd className="font-serif text-xl font-semibold text-[var(--app-text)] tabular-nums">
                          {facSeats > 0 ? `${facSeats} Seats` : '—'}
                        </dd>
                      </div>
                      <div className="py-3.5 pl-4 border-t border-[var(--app-border)] space-y-0.5">
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                          Research Output
                        </dt>
                        <dd className="font-serif text-xl font-semibold text-[var(--app-accent-text)] tabular-nums">
                          {facWorks > 0 ? facWorks.toLocaleString('en-US') : '—'}
                        </dd>
                      </div>
                    </dl>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onExploreDepartments(fac.faculty)}
                        className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 text-xs font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4 cursor-pointer text-left"
                      >
                        <span>Explore {shortName} in Department Directory</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>

                  {/* RIGHT RAIL: Office of the Dean + Constituent Departments Roster */}
                  <div className="lg:col-span-7 space-y-7">
                    {/* Office of the Dean Surface (Single Elevation Layer) */}
                    <section
                      aria-label={`Office of the Dean — ${fac.faculty}`}
                      className="rounded-2xl border border-[var(--app-border)] card-surface-gradient p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          {deanPhoto ? (
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] shrink-0">
                              <ResilientImage
                                src={deanPhoto}
                                alt={fac.dean}
                                containerClassName="w-full h-full"
                                frameClassName="w-full h-full"
                                fallbackMinHeightClassName="min-h-0 h-full"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div
                              aria-hidden="true"
                              className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[var(--app-accent-border)] bg-[var(--app-accent-dim)] flex items-center justify-center shrink-0"
                            >
                              <span className="font-serif text-lg sm:text-xl font-semibold text-[var(--app-accent-text)]">
                                {getInitials(fac.dean)}
                              </span>
                            </div>
                          )}

                          <div className="min-w-0 space-y-1">
                            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-medium">
                              Office of the Dean · {shortCode}
                            </p>
                            <h3 className="font-serif text-xl sm:text-2xl font-medium text-[var(--app-text)] leading-snug">
                              {fac.dean}
                            </h3>
                            {fac.qualification && (
                              <p className="text-xs text-[var(--app-text-secondary)] leading-relaxed">
                                {fac.qualification}
                              </p>
                            )}
                          </div>
                        </div>

                        {typeof fac.publicationCount === 'number' && (
                          <div className="sm:text-right shrink-0 sm:pl-4 sm:border-l sm:border-[var(--app-border)]">
                            <p className="font-serif text-2xl font-semibold text-[var(--app-accent-text)] tabular-nums leading-none">
                              {fac.publicationCount}
                            </p>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)] mt-1">
                              Dean Publications
                            </p>
                          </div>
                        )}
                      </div>

                      {fac.researchArea && (
                        <div className="pt-1">
                          <p className="text-xs sm:text-sm text-[var(--app-text-muted)] leading-relaxed max-w-[66ch]">
                            <span className="font-semibold text-[var(--app-text-secondary)]">
                              Research Specialization:{' '}
                            </span>
                            {fac.researchArea}
                          </p>
                        </div>
                      )}

                      <div className="pt-4 border-t border-[var(--app-border)] flex flex-wrap items-center gap-x-5 gap-y-2.5">
                        <div className="inline-flex items-center gap-2 min-w-0">
                          <a
                            href={`mailto:${fac.email}`}
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--app-accent-text)] hover:underline break-all"
                          >
                            <Mail className="w-3.5 h-3.5 shrink-0" />
                            {fac.email}
                          </a>
                          <button
                            type="button"
                            onClick={() => onCopyContact(fac.email)}
                            aria-label={`Copy ${fac.email}`}
                            className="inline-flex items-center gap-1 px-3 sm:px-2.5 py-1 min-h-[44px] sm:min-h-[30px] rounded-md border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[11px] font-medium text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer shrink-0"
                          >
                            {isPrimaryCopied ? (
                              <>
                                <Check className="w-3 h-3 text-[var(--app-accent-text)]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>

                        {fac.phone && (
                          <a
                            href={`tel:${sanitizeTelHref(fac.phone)}`}
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5 shrink-0 text-[var(--app-text-faint)]" />
                            {fac.phone}
                          </a>
                        )}

                        {fac.personalEmail && (
                          <a
                            href={`mailto:${fac.personalEmail}`}
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] hover:underline break-all"
                          >
                            <Mail className="w-3.5 h-3.5 shrink-0 text-[var(--app-text-faint)]" />
                            {fac.personalEmail}
                          </a>
                        )}

                        {deanProfileHref && (
                          <Link
                            href={deanProfileHref}
                            className="sm:ml-auto min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap"
                          >
                            <UserCheck className="w-3.5 h-3.5 shrink-0" />
                            Academic Profile
                          </Link>
                        )}
                      </div>
                    </section>

                    {/* Constituent Departments Editorial Ledger */}
                    <section
                      aria-label={`Constituent departments under ${fac.faculty}`}
                      className="space-y-3"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-mono text-xs uppercase tracking-[0.14em] font-semibold text-[var(--app-text-secondary)]">
                          Constituent Departments ({facDepts.length})
                        </h3>
                        <span className="text-xs text-[var(--app-text-faint)]">
                          Select a department for faculty roster, syllabus &amp; notices
                        </span>
                      </div>

                      {facDepts.length > 0 ? (
                        <ul className="border-t border-b border-[var(--app-border)] divide-y divide-[var(--app-border)]">
                          {facDepts.map((dept) => {
                            const isOpening = openingDeptCode === dept.code;
                            return (
                              <li key={dept.id}>
                                <Link
                                  href={getDepartmentHref(dept)}
                                  prefetch={true}
                                  aria-busy={isOpening}
                                  onMouseEnter={() => prefetchDepartment(dept)}
                                  onFocus={() => prefetchDepartment(dept)}
                                  onClick={() => onOpenDepartmentLink(dept)}
                                  className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3.5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer ${
                                    isOpening
                                      ? 'bg-[var(--app-accent-dim)]'
                                      : 'hover:bg-[var(--app-surface-2)]'
                                  }`}
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3 min-w-0">
                                    <span className="font-mono text-xs font-semibold text-[var(--app-accent-text)] tabular-nums shrink-0 sm:w-[5.5rem]">
                                      {dept.officialCode
                                        ? `${dept.officialCode} · ${dept.code}`
                                        : dept.code}
                                    </span>
                                    <div className="min-w-0 space-y-0.5">
                                      <p className="font-serif text-base font-medium text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] transition-colors leading-snug">
                                        {dept.name}
                                      </p>
                                      <p className="text-xs text-[var(--app-text-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <span className="truncate">Chair: {dept.chairmanName}</span>
                                        <span aria-hidden="true">·</span>
                                        <span className="inline-flex items-center gap-1 truncate">
                                          <Building2 className="w-3 h-3 text-[var(--app-text-faint)] shrink-0" />
                                          {dept.building}
                                        </span>
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                    <span className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
                                      {dept.intakeSeats} seats · {dept.degrees.join(', ')}
                                    </span>
                                    {isOpening ? (
                                      <Loader2 className="w-4 h-4 animate-spin text-[var(--app-accent-text)] shrink-0" />
                                    ) : (
                                      <ArrowUpRight className="w-4 h-4 text-[var(--app-text-faint)] group-hover:text-[var(--app-accent-text)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                                    )}
                                  </div>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <div className="py-4 px-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] text-sm text-[var(--app-text-secondary)]">
                          {fac.depts}
                        </div>
                      )}
                    </section>
                  </div>
                </article>
              </MotionReveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
