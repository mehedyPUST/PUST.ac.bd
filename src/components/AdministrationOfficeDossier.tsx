'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { getAlternatingOfficeCardClass } from '../lib/cardTheme';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionCard, MotionReveal } from './MotionPrimitives';
import { ScrollableFilterBar } from './ScrollableFilterBar';
import type {
  AdministrationOfficeRecord,
  AdminOfficeCategory,
  AdminOfficePersonnel,
} from '../types/pust';

const OFFICE_CATEGORIES: Array<'All' | AdminOfficeCategory> = [
  'All',
  'Executive Leadership',
  'Administrative Sections & Offices',
  'Student Welfare & Campus Services',
  'Residential Halls & Accommodation',
  'Research, ICT & Quality Cells',
];

function getWingAccent(category: AdminOfficeCategory): {
  text: string;
  hoverBorder: string;
  activeBg: string;
} {
  switch (category) {
    case 'Executive Leadership':
      return {
        text: 'text-[var(--app-accent-text)]',
        hoverBorder: 'hover:border-[var(--app-accent-border)]',
        activeBg: 'bg-[var(--app-accent-dim)] border-[var(--app-accent)]',
      };
    case 'Administrative Sections & Offices':
      return {
        text: 'text-[var(--app-info-text)]',
        hoverBorder: 'hover:border-[var(--app-info-border)]',
        activeBg: 'bg-[var(--app-info-bg)] border-[var(--app-info-border)]',
      };
    case 'Student Welfare & Campus Services':
      return {
        text: 'text-[var(--app-accent-text)]',
        hoverBorder: 'hover:border-[var(--app-accent-border)]',
        activeBg: 'bg-[var(--app-accent-dim)] border-[var(--app-accent-border)]',
      };
    case 'Residential Halls & Accommodation':
      return {
        text: 'text-[var(--app-warning-text)]',
        hoverBorder: 'hover:border-[var(--app-warning-border)]',
        activeBg: 'bg-[var(--app-warning-bg)] border-[var(--app-warning-border)]',
      };
    case 'Research, ICT & Quality Cells':
      return {
        text: 'text-[var(--app-info-text)]',
        hoverBorder: 'hover:border-[var(--app-info-border)]',
        activeBg: 'bg-[var(--app-info-bg)] border-[var(--app-info-border)]',
      };
  }
}

function sanitizeTel(phone: string): string {
  const digits = phone.replace(/[^+\d]/g, '');
  return digits || phone;
}

function PersonnelEntry({
  person,
  isHead = false,
  accentClass = 'text-[var(--app-accent-text)]',
  surfaceClass = 'card-surface-gradient-alt border-[var(--app-border)] hover:border-[var(--app-border-strong)]',
  copiedEmail,
  onCopyEmail,
}: {
  person: AdminOfficePersonnel;
  isHead?: boolean;
  accentClass?: string;
  surfaceClass?: string;
  copiedEmail: string | null;
  onCopyEmail: (email: string) => void;
}) {
  const emails = person.emails ?? [];
  const phones = person.phones ?? [];

  return (
    <article
      className={`h-full rounded-xl border p-5 sm:p-6 flex flex-col justify-between gap-5 text-left transition-colors duration-150 ${
        isHead
          ? 'card-surface-gradient-alt border-[var(--app-accent-border)]'
          : surfaceClass
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--app-border)] pb-3">
          <p className={`text-xs font-semibold tracking-wide ${accentClass}`}>
            {person.designation}
          </p>
          {isHead && (
            <span className="font-mono text-[11px] text-[var(--app-text-muted)] tabular-nums">
              Head of Office
            </span>
          )}
        </div>

        <h3 className="font-serif text-xl font-medium text-[var(--app-text)] leading-snug text-left">
          {person.name}
        </h3>

        {person.qualification && (
          <div className="flex items-start gap-2 text-[13px] text-[var(--app-text-secondary)] leading-relaxed">
            <GraduationCap className={`w-4 h-4 shrink-0 mt-0.5 ${accentClass}`} aria-hidden="true" />
            <p className="text-left">{person.qualification}</p>
          </div>
        )}

        {person.researchArea && (
          <p className="text-[13px] text-[var(--app-text-muted)] leading-relaxed pt-1 text-left">
            <span className="font-semibold text-[var(--app-text)]">Research Focus:</span>{' '}
            {person.researchArea}
          </p>
        )}
      </div>

      {(phones.length > 0 || emails.length > 0) && (
        <dl className="pt-4 border-t border-[var(--app-border)] space-y-2.5 text-xs font-mono tabular-nums">
          {phones.map((p, idx) => (
            <div key={`${p.value}-${idx}`} className="flex items-center justify-between gap-3">
              <dt className="sr-only">{p.type} phone</dt>
              <dd className="min-w-0">
                <a
                  href={`tel:${sanitizeTel(p.value)}`}
                  className="inline-flex items-center gap-1.5 text-[var(--app-text)] hover:text-[var(--app-accent-text)] transition-colors break-all"
                >
                  <Phone className={`w-3.5 h-3.5 shrink-0 ${accentClass}`} aria-hidden="true" />
                  {p.value}
                </a>
              </dd>
              <span className="font-sans text-[11px] font-medium text-[var(--app-text-muted)] shrink-0">
                {p.type}
              </span>
            </div>
          ))}

          {emails.map((em, idx) => {
            const isCopied = copiedEmail === em.value;
            return (
              <div key={`${em.value}-${idx}`} className="flex items-center justify-between gap-2">
                <dt className="sr-only">{em.type} email</dt>
                <dd className="min-w-0">
                  <a
                    href={`mailto:${em.value}`}
                    className="inline-flex items-center gap-1.5 text-[var(--app-accent-text)] hover:underline min-w-0 break-all"
                  >
                    <Mail className={`w-3.5 h-3.5 shrink-0 ${accentClass}`} aria-hidden="true" />
                    <span className="truncate sm:whitespace-normal">{em.value}</span>
                  </a>
                </dd>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-sans text-[11px] font-medium text-[var(--app-text-muted)]">
                    {em.type}
                  </span>
                  <button
                    type="button"
                    onClick={() => onCopyEmail(em.value)}
                    aria-label={`Copy ${em.value}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] text-[11px] font-sans font-medium text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--app-accent-text)]" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </dl>
      )}
    </article>
  );
}

export function AdministrationOfficeDossier({
  office,
  copiedEmail,
  onCopyEmail,
}: {
  office: AdministrationOfficeRecord;
  copiedEmail: string | null;
  onCopyEmail: (email: string) => void;
}) {
  const [rosterQuery, setRosterQuery] = useState('');
  const accent = getWingAccent(office.category);

  const filteredOfficers = useMemo(() => {
    const q = rosterQuery.trim().toLowerCase();
    if (!q) return office.officers;
    return office.officers.filter((o) => {
      const phones = (o.phones || []).map((p) => p.value).join(' ');
      const emails = (o.emails || []).map((e) => e.value).join(' ');
      return (
        o.name.toLowerCase().includes(q) ||
        o.designation.toLowerCase().includes(q) ||
        (o.qualification || '').toLowerCase().includes(q) ||
        phones.toLowerCase().includes(q) ||
        emails.toLowerCase().includes(q)
      );
    });
  }, [office.officers, rosterQuery]);

  const totalPersonnel = (office.head ? 1 : 0) + office.officers.length;

  return (
    <MotionReveal>
      <section className="editable-region rounded-2xl border border-[var(--app-border)] card-surface-gradient p-6 sm:p-8 space-y-8">
      {/* Office Accession Desk Header & Contact Strip */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--app-border)] pb-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--app-text-muted)]">
              <span className={`font-mono font-semibold tabular-nums ${accent.text}`}>
                {office.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{office.category}</span>
              {totalPersonnel > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[var(--app-text-secondary)]">
                    {totalPersonnel} {totalPersonnel === 1 ? 'Listed Official' : 'Listed Officials'}
                  </span>
                </>
              )}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--app-text)] text-left">
              {office.name} — Office Desk &amp; Personnel Roster
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-auto">
            <EditTriggerButton
              target={{ kind: 'admin-office', officeSlug: office.slug }}
              label="Edit Office Dossier"
              variant="compact"
            />
            <Link
              href="/administration/all-office"
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold bg-[var(--app-surface-2)] border border-[var(--app-border-strong)] text-[var(--app-text)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Browse All 33 Offices
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {(office.officeEmail || office.officePhone || office.deskEmail || office.location) && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--app-border)] rounded-xl bg-[var(--app-surface-2)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--app-border)]">
            {office.officeEmail && (
              <div className="px-5 py-4 space-y-1">
                <dt className="text-xs font-medium text-[var(--app-text-muted)]">Official Office Email</dt>
                <dd className="font-mono text-xs font-semibold text-[var(--app-accent-text)] break-all">
                  <a href={`mailto:${office.officeEmail}`} className="hover:underline">
                    {office.officeEmail}
                  </a>
                </dd>
              </div>
            )}
            {office.officePhone && (
              <div className="px-5 py-4 space-y-1">
                <dt className="text-xs font-medium text-[var(--app-text-muted)]">Office Telephone</dt>
                <dd className="font-mono text-xs font-semibold text-[var(--app-text)] tabular-nums">
                  <a href={`tel:${sanitizeTel(office.officePhone)}`} className="hover:text-[var(--app-accent-text)]">
                    {office.officePhone}
                  </a>
                </dd>
              </div>
            )}
            {office.deskEmail && office.deskEmail !== office.officeEmail && (
              <div className="px-5 py-4 space-y-1">
                <dt className="text-xs font-medium text-[var(--app-text-muted)]">Front Desk Email</dt>
                <dd className="font-mono text-xs font-semibold text-[var(--app-info-text)] break-all">
                  <a href={`mailto:${office.deskEmail}`} className="hover:underline">
                    {office.deskEmail}
                  </a>
                </dd>
              </div>
            )}
            {office.location && (
              <div className="px-5 py-4 space-y-1">
                <dt className="text-xs font-medium text-[var(--app-text-muted)]">Campus Location</dt>
                <dd className="text-xs font-medium text-[var(--app-text)] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{office.location}</span>
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>

      {/* Head of Office Section */}
      {office.head && (
        <div className="space-y-4">
          <div className="border-b border-[var(--app-border)] pb-3">
            <p className={`text-xs font-semibold ${accent.text}`}>Executive Lead</p>
            <h3 className="font-serif text-xl font-medium text-[var(--app-text)] mt-0.5">
              Head of Office
            </h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MotionCard delay={0.04} className="h-full">
              <PersonnelEntry
                person={office.head}
                isHead
                accentClass={accent.text}
                copiedEmail={copiedEmail}
                onCopyEmail={onCopyEmail}
              />
            </MotionCard>
          </div>
        </div>
      )}

      {/* Officers Roster */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--app-border)] pb-4">
          <div className="space-y-1">
            <p className={`text-xs font-semibold ${accent.text}`}>
              Administrative Staff &amp; Section Wing
            </p>
            <h3 className="font-serif text-xl sm:text-2xl font-medium text-[var(--app-text)]">
              {office.officersLabel || 'Officers'} ({office.officers.length})
            </h3>
          </div>

          {office.officers.length > 4 && (
            <div className="w-full sm:w-72 relative">
              <label htmlFor={`roster-search-${office.slug}`} className="sr-only">
                Filter office officers
              </label>
              <Search
                className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={`roster-search-${office.slug}`}
                type="text"
                role="searchbox"
                value={rosterQuery}
                onChange={(e) => setRosterQuery(e.target.value)}
                placeholder="Filter officers by name or role..."
                aria-label="Filter office officers"
                className="w-full pl-9 pr-8 py-2 min-h-[40px] text-xs bg-[var(--app-surface-2)] border border-[var(--app-border-strong)] rounded-lg text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:outline-none focus:border-[var(--app-accent)] focus:bg-[var(--app-surface)]"
              />
              {rosterQuery && (
                <button
                  type="button"
                  onClick={() => setRosterQuery('')}
                  aria-label="Clear officer filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {office.officers.length === 0 ? (
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-6 text-sm text-[var(--app-text-muted)]">
            Official section desk inquiries for{' '}
            <span className="font-medium text-[var(--app-text)]">{office.name}</span> are coordinated
            through the office contact desk and the central Registrar Registry.
          </div>
        ) : filteredOfficers.length === 0 ? (
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-8 text-center space-y-3">
            <p className="text-sm text-[var(--app-text-muted)] text-center">
              No officer matched <span className="font-medium text-[var(--app-text)]">“{rosterQuery}”</span>.
            </p>
            <button
              type="button"
              onClick={() => setRosterQuery('')}
              className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
            {filteredOfficers.map((officer, idx) => (
              <MotionCard key={officer.id} delay={(idx % 6) * 0.04} className="h-full">
                <PersonnelEntry
                  person={officer}
                  accentClass={accent.text}
                  surfaceClass={
                    idx % 2 === 0
                      ? 'card-surface-gradient border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                      : 'card-surface-gradient-alt border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                  }
                  copiedEmail={copiedEmail}
                  onCopyEmail={onCopyEmail}
                />
              </MotionCard>
            ))}
          </div>
        )}
      </div>
      </section>
    </MotionReveal>
  );
}

export function AllOfficesDirectory({
  offices,
  activeRoute,
}: {
  offices: AdministrationOfficeRecord[];
  activeRoute: string;
}) {
  const [category, setCategory] = useState<'All' | AdminOfficeCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return offices.filter((office) => {
      if (category !== 'All' && office.category !== category) return false;
      if (!q) return true;
      const peopleText = [
        office.head ? `${office.head.name} ${office.head.designation}` : '',
        ...office.officers.map((o) => `${o.name} ${o.designation}`),
      ]
        .join(' ')
        .toLowerCase();
      return (
        office.name.toLowerCase().includes(q) ||
        office.code.toLowerCase().includes(q) ||
        office.summary.toLowerCase().includes(q) ||
        (office.officeEmail || '').toLowerCase().includes(q) ||
        peopleText.includes(q)
      );
    });
  }, [offices, category, query]);

  return (
    <MotionReveal>
      <section
        id="all-offices-directory"
        className="editable-region rounded-2xl border border-[var(--app-border)] card-surface-gradient p-6 sm:p-8 space-y-8"
      >
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 border-b border-[var(--app-border)] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[var(--app-accent-text)] text-left">
            Complete Administrative Registry · {offices.length} Official Offices, Halls &amp; Cells
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--app-text)]">
            Directory of All {offices.length} University Offices
          </h2>
          <p className="text-sm text-[var(--app-text-muted)] leading-relaxed">
            Select any administrative office, statutory section, residential hall, or specialized
            cell to inspect direct contact details, leadership, and full officer rosters.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full xl:w-auto">
          <EditTriggerButton
            target={{ kind: 'admin-office' }}
            label="Manage 33 Offices"
            variant="compact"
          />
          <div className="w-full lg:w-80 relative">
            <label htmlFor="all-offices-search" className="sr-only">
              Filter all 33 administration offices
            </label>
            <Search
              className="w-4 h-4 text-[var(--app-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="all-offices-search"
              type="text"
              role="searchbox"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 33 offices, heads, or staff..."
              aria-label="Filter all 33 administration offices"
              className="w-full pl-10 pr-9 py-2.5 min-h-[42px] text-sm bg-[var(--app-surface-2)] border border-[var(--app-border-strong)] rounded-lg text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:outline-none focus:border-[var(--app-accent)] focus:bg-[var(--app-surface)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear directory search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Wing Segmented Filter Bar */}
      <ScrollableFilterBar
        variant="tray"
        role="group"
        aria-label="Filter administration offices by wing"
        className="p-1 bg-[var(--app-surface-2)] border border-[var(--app-border)] rounded-lg"
        trackClassName="gap-1"
      >
        {OFFICE_CATEGORIES.map((cat) => {
          const active = category === cat;
          const count =
            cat === 'All'
              ? offices.length
              : offices.filter((o) => o.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] font-semibold'
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </ScrollableFilterBar>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-10 text-center space-y-3">
          <p className="text-sm text-[var(--app-text-muted)] text-center">
            No administration office matched <span className="font-medium text-[var(--app-text)]">“{query}”</span>.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] cursor-pointer"
          >
            Show All {offices.length} Offices
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
          {(() => {
            const categoryCounts: Record<string, number> = {};
            return filtered.map((office) => {
              const occIdx = categoryCounts[office.category] ?? 0;
              categoryCounts[office.category] = occIdx + 1;
              const isCurrent = activeRoute === office.route;
              const officerCount = office.officers.length;
              const accent = getWingAccent(office.category);
              const cardSurface = getAlternatingOfficeCardClass(office.category, occIdx);
              return (
                <MotionCard key={office.slug} delay={(occIdx % 6) * 0.03} className="h-full">
                  <Link
                    href={office.route}
                    className={`group h-full flex flex-col justify-between p-5 rounded-xl border transition-all duration-150 text-left ${
                      isCurrent ? `${accent.activeBg} ring-1 ring-[var(--app-accent-border)]` : cardSurface
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--app-text-muted)] font-mono tabular-nums">
                        <span className={`font-semibold ${accent.text}`}>{office.code}</span>
                        <span>
                          {officerCount > 0
                            ? `${officerCount} ${officerCount === 1 ? 'Officer' : 'Officers'}`
                            : office.head
                            ? 'Head Listed'
                            : 'Unit Desk'}
                        </span>
                      </div>
                      <h3 className="font-serif text-lg font-medium text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] transition-colors leading-snug text-left">
                        {office.name}
                      </h3>
                      <p className="text-xs text-[var(--app-text-muted)] leading-relaxed line-clamp-2 text-left">
                        {office.summary}
                      </p>
                    </div>

                    <div className="pt-4 mt-5 border-t border-[var(--app-border)] space-y-2">
                      {office.head && (
                        <p className="text-xs font-medium text-[var(--app-text)] truncate text-left">
                          {office.head.name} ·{' '}
                          <span className="text-[var(--app-text-muted)] font-normal">{office.head.designation}</span>
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-[11px] text-[var(--app-text-muted)] truncate">
                          {office.officeEmail || office.officePhone || 'Rajapur Campus'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold group-hover:translate-x-0.5 transition-transform shrink-0 ${accent.text}`}
                        >
                          Open Dossier
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </MotionCard>
              );
            });
          })()}
        </div>
      )}
      </section>
    </MotionReveal>
  );
}
