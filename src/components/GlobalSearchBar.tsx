'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Compass,
  FileText,
  GraduationCap,
  Search,
  X,
} from 'lucide-react';
import { DEFAULT_ADMIN_OFFICES } from '../lib/adminOffices';
import { NAV_GROUPS, type AppRoute } from '../lib/routes';
import type { DepartmentRecord, NoticeRecord } from '../types/pust';
import { usePust } from './PustContext';

type SearchResultGroup = 'Departments' | 'Notices' | 'Academic & Campus Resources';

interface SearchEntry {
  id: string;
  group: SearchResultGroup;
  title: string;
  subtitle: string;
  keywords: string;
  rankBoost?: number;
  department?: DepartmentRecord;
  notice?: NoticeRecord;
  route?: AppRoute | string;
}

const STATIC_RESOURCE_ENRICHMENTS: Partial<Record<string, string>> = {
  '/academics/departments': '21 departments chairmen directory prospectus cse eee eece ice ce arch urp math physics pharmacy chemistry statistics bba thm economics bangla social work english public administration history geography',
  '/academics/programs': 'undergraduate bsc ba bba bpharm barch b.u.r.p graduate msc ma mba m.pharm mphil phd emba iied institute degree credit curriculum',
  '/academics/faculty': '5 faculties all deans leadership engineering science business humanities social science life earth dean.et dean.s dean.bs dean.hss dean.les email phone',
  '/academics/forms-download': 'forms download official pdf docx fillable form print html transcript testimonial temporary certificate id card readmission clearance syllabus',
  '/academics/calendar': 'academic calendar 2026 2027 20 weeks 14 weeks semester ics export add to calendar exam schedule deadlines midterm final classes vacation holiday',
  '/academics/scholarship': 'scholarship stipend fellowship merit need financial aid waiver tuition',
  '/academics/seminars': 'seminars workshops colloquium conference symposium research event iqac ics calendar',
  '/academics/publications': 'peer reviewed research papers articles journals pust studies jhss jbs issn ieee elsevier doi faculty publications citation',
  '/admissions': 'gst admission 2026 2027 undergraduate unit a b c architecture eligibility checker gpa inquiry status tracker',
  '/admissions/undergraduate': 'gst unit a b c undergraduate eligibility checker gpa criteria architecture drawing',
  '/admissions/graduate': 'msc meng mba graduate admission circular postgraduate',
  '/admissions/evening-programs': 'evening emba weekend professional program',
  '/facilities/library': 'central library clic books e-journals ieee springerlink acm digital library card',
  '/facilities/residence': 'residential halls july 06 hall swadhinota matribhasha ganatantra provost dormitory seat',
  '/facilities/medical': 'medical center doctor ambulance health clinic emergency',
  '/facilities/transport': 'bus route schedule transport pool rajapur pabna town shuttle',
  '/facilities/ict-sheba': 'ict cell wifi eduroam institutional email portal support helpdesk',
  '/governance/pust-act': 'university act 2001 act 43 gazette charter statute',
  '/governance/regent-board': 'regent board syndicate governing body statutory',
  '/governance/academic-council': 'academic council curriculum regulations ordinance',
  '/governance/finance-committee': 'finance committee budget ugc audit',
  '/governance/academic-ordinance': 'academic ordinance grading scale cgpa sgpa calculator grade point semester rules',
  '/administration/vc-office': 'vice chancellor vc prof dr abul hasnat md shamim office',
  '/administration/pro-vc-office': 'pro vice chancellor prof dr md nazrul islam',
  '/administration/treasurer-office': 'treasurer prof dr md shamim ahsan accounts finance',
  '/administration/registrar-office': 'registrar bijon kumar brahma official orders administration',
  '/administration/proctor-office': 'proctor dr kamruzzaman khan campus discipline security clearance',
  '/administration/student-advisor-office': 'student advisor dsw dr md rashedul haque welfare counseling',
  '/administration/apa': 'apa annual performance agreement ugc transparency',
  '/verify': 'verify certificate admit card clearance library card receipt qr hash authenticity',
  '/dashboard': 'digital campus dashboard portal student login signup token fee payment clearance exam form',
  '/gallery': 'gallery photos videos convocation festival campus life archive',
};

function resolveOfficeRoute(text: string): AppRoute {
  const lower = text.toLowerCase();
  if (lower.includes('pro-vice') || lower.includes('pro vice')) return '/administration/pro-vc-office';
  if (lower.includes('vice-chancellor') || lower.includes('vc')) return '/administration/vc-office';
  if (lower.includes('treasurer')) return '/administration/treasurer-office';
  if (lower.includes('registrar')) return '/administration/registrar-office';
  if (lower.includes('establishment')) return '/administration/establishment-council';
  if (lower.includes('academic section')) return '/administration/academic-section';
  if (lower.includes('planning')) return '/administration/planning-development';
  if (lower.includes('controller')) return '/administration/controller-office';
  if (lower.includes('finance') || lower.includes('accounts')) return '/administration/finance-accounts';
  if (lower.includes('public relations') || lower.includes('pro ')) return '/administration/public-relations';
  if (lower.includes('engineering')) return '/administration/engineering-office';
  if (lower.includes('proctor')) return '/administration/proctor-office';
  if (lower.includes('student advisor') || lower.includes('welfare') || lower.includes('dsw')) {
    return '/administration/student-advisor-office';
  }
  if (lower.includes('cafeteria')) return '/administration/central-cafeteria';
  if (lower.includes('ict')) return '/administration/ict-cell';
  if (lower.includes('library') || lower.includes('clic')) return '/administration/central-library';
  if (lower.includes('medical')) return '/administration/medical-section';
  if (lower.includes('transport')) return '/administration/transportation-pool';
  if (lower.includes('male hall 1') || lower.includes('july 06')) return '/administration/male-hall-1';
  if (lower.includes('female hall -1') || lower.includes('matribhasha')) return '/administration/female-hall-1';
  if (lower.includes('male hall -2') || lower.includes('swadhinota')) return '/administration/male-hall-2';
  if (lower.includes('female hall -2') || lower.includes('ganatantra')) return '/administration/female-hall-2';
  if (lower.includes('store')) return '/administration/central-store';
  if (lower.includes('security')) return '/administration/security-section';
  if (lower.includes('iqac')) return '/administration/iqac';
  if (lower.includes('mosque')) return '/administration/central-mosque';
  if (lower.includes('estate')) return '/administration/estate-section';
  if (lower.includes('dormitory')) return '/administration/dormitory';
  if (lower.includes('physical education')) return '/administration/physical-education';
  if (lower.includes('guest house')) return '/administration/guest-house';
  if (lower.includes('iied') || lower.includes('innovation')) return '/administration/iied';
  if (lower.includes('rttc') || lower.includes('technology transfer')) return '/administration/rttc';
  if (lower.includes('collaboration')) return '/administration/collaboration-cell';
  return '/administration/all-office';
}

interface GlobalSearchBarProps {
  variant: 'desktop' | 'mobile';
  autoFocus?: boolean;
  onActionComplete?: () => void;
}

export function GlobalSearchBar({
  variant,
  autoFocus = false,
  onActionComplete,
}: GlobalSearchBarProps) {
  const {
    departments,
    notices,
    publications,
    profile,
    aboutSections,
    navigateTo,
    setActiveNotice,
  } = usePust();

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const listboxId = `pust-global-search-list-${variant}`;

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  // Global keyboard shortcut: Cmd/Ctrl+K or '/' focuses and opens the desktop search bar
  useEffect(() => {
    if (variant !== 'desktop') return;
    function handleGlobalKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (containerRef.current && containerRef.current.offsetParent !== null) {
          e.preventDefault();
          setOpen(true);
          requestAnimationFrame(() => inputRef.current?.focus());
        }
      } else if (e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (containerRef.current && containerRef.current.offsetParent !== null) {
          e.preventDefault();
          setOpen(true);
          requestAnimationFrame(() => inputRef.current?.focus());
        }
      }
    }
    document.addEventListener('keydown', handleGlobalKey);
    return () => document.removeEventListener('keydown', handleGlobalKey);
  }, [variant]);

  // Outside click closes dropdown while keeping desktop search bar expanded
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isSearchActive = open;

  const searchIndex = useMemo<SearchEntry[]>(() => {
    if (!isSearchActive) return [];
    const entries: SearchEntry[] = [];

    // 1. Departments
    for (const dept of departments) {
      entries.push({
        id: `dept-${dept.id}`,
        group: 'Departments',
        title: `${dept.name} (${dept.code})`,
        subtitle: `${dept.faculty} · Chair: ${dept.chairmanName}`,
        keywords: [
          dept.code,
          dept.name,
          dept.faculty,
          dept.chairmanName,
          dept.building,
          dept.summary,
          ...dept.degrees,
          ...dept.researchFocus,
          ...dept.laboratories,
        ]
          .join(' ')
          .toLowerCase(),
        rankBoost: 15,
        department: dept,
      });
    }

    // 2. Notices & Circulars
    for (const notice of notices) {
      entries.push({
        id: `notice-${notice.id}`,
        group: 'Notices',
        title: notice.title,
        subtitle: `${notice.publishedAt} · ${notice.category} · ${notice.referenceNo}`,
        keywords: [
          notice.title,
          notice.referenceNo,
          notice.category,
          notice.departmentCode,
          notice.publishedAt,
          notice.summary,
          notice.body,
        ]
          .join(' ')
          .toLowerCase(),
        rankBoost: notice.pinned ? 12 : 8,
        notice,
      });
    }

    // 3. Navigation Pages & Academic Resources
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        entries.push({
          id: `nav-${item.route}`,
          group: 'Academic & Campus Resources',
          title: item.label,
          subtitle: `${group.label} · University Section`,
          keywords: `${item.label} ${group.label} ${item.route} ${
            STATIC_RESOURCE_ENRICHMENTS[item.route] ?? ''
          }`.toLowerCase(),
          rankBoost: 10,
          route: item.route,
        });
      }
    }

    entries.push(
      {
        id: 'nav-verify',
        group: 'Academic & Campus Resources',
        title: 'Verify Digital Documents & Certificates',
        subtitle: 'Public Authenticity Registry · Serial & QR Verification',
        keywords: STATIC_RESOURCE_ENRICHMENTS['/verify'] || 'verify certificate receipt',
        rankBoost: 10,
        route: '/verify',
      },
      {
        id: 'nav-dashboard',
        group: 'Academic & Campus Resources',
        title: 'Digital Campus Dashboard',
        subtitle: 'Student & Officer Workflows · Fee Payment, Library, Halls & Exams',
        keywords: STATIC_RESOURCE_ENRICHMENTS['/dashboard'] || 'dashboard portal login student',
        rankBoost: 10,
        route: '/dashboard',
      },
      {
        id: 'nav-gallery',
        group: 'Academic & Campus Resources',
        title: 'News, Convocation & Campus Gallery',
        subtitle: 'Campus Life, Events & Photo/Video Archive',
        keywords: STATIC_RESOURCE_ENRICHMENTS['/gallery'] || 'gallery photos videos',
        rankBoost: 6,
        route: '/gallery',
      },
      {
        id: 'tool-cgpa-calculator',
        group: 'Academic & Campus Resources',
        title: 'PUST SGPA & Cumulative CGPA Calculator',
        subtitle: 'Interactive 4.00 Grading Ordinance Tool',
        keywords: 'cgpa sgpa calculator grade point marks credit calculator grading scale',
        rankBoost: 12,
        route: '/governance/academic-ordinance#cgpa-calculator',
      },
      {
        id: 'tool-gst-eligibility',
        group: 'Academic & Campus Resources',
        title: 'GST Admission Eligibility & Department Matcher',
        subtitle: 'Check SSC/HSC GPA & Unit A/B/C Qualification',
        keywords: 'gst eligibility checker unit a b c ssc hsc gpa department matcher admissions',
        rankBoost: 12,
        route: '/admissions/undergraduate#gst-eligibility-checker',
      }
    );

    // 4. Journals, Forms, Scholarships, Deans, Seminars, Leadership, Publications
    for (const j of profile?.journals ?? []) {
      entries.push({
        id: `journal-${j.id}`,
        group: 'Academic & Campus Resources',
        title: j.title,
        subtitle: `Official PUST Journal · ${j.issn} · ${j.currentIssue}`,
        keywords: `${j.title} ${j.issn} ${j.scope} ${j.currentIssue} journal`.toLowerCase(),
        rankBoost: 7,
        route: '/academics/publications',
      });
    }

    for (const form of profile?.academicExtras?.downloadForms ?? []) {
      entries.push({
        id: `form-${form.code}`,
        group: 'Academic & Campus Resources',
        title: `${form.title} (${form.code})`,
        subtitle: `Digital Forms Hub · ${form.office}`,
        keywords: `${form.code} ${form.title} ${form.office} ${form.note} form download`.toLowerCase(),
        rankBoost: 7,
        route: '/academics/forms-download',
      });
    }

    for (const sch of profile?.academicExtras?.scholarships ?? []) {
      entries.push({
        id: `sch-${sch.title}`,
        group: 'Academic & Campus Resources',
        title: sch.title,
        subtitle: 'Scholarships & Financial Aid',
        keywords: `${sch.title} ${sch.detail} scholarship stipend aid`.toLowerCase(),
        rankBoost: 6,
        route: '/academics/scholarship',
      });
    }

    for (const dean of profile?.academicExtras?.facultyDeans ?? []) {
      entries.push({
        id: `dean-${dean.faculty}`,
        group: 'Academic & Campus Resources',
        title: `${dean.dean} — Dean, ${dean.faculty}`,
        subtitle: `${dean.code} · ${dean.email}`,
        keywords: `${dean.dean} ${dean.faculty} ${dean.email} ${dean.depts} ${dean.qualification || ''} ${dean.researchArea || ''} dean`.toLowerCase(),
        rankBoost: 6,
        route: '/academics/faculty',
      });
    }

    for (const sem of profile?.upcomingSeminars ?? []) {
      entries.push({
        id: `sem-${sem.id}`,
        group: 'Academic & Campus Resources',
        title: sem.title,
        subtitle: `Seminar · ${sem.date} · ${sem.organizer}`,
        keywords: `${sem.title} ${sem.organizer} ${sem.date} seminar workshop`.toLowerCase(),
        rankBoost: 5,
        route: '/academics/seminars',
      });
    }

    for (const officer of profile?.leadership ?? []) {
      entries.push({
        id: `officer-${officer.role}-${officer.name}`,
        group: 'Academic & Campus Resources',
        title: `${officer.name} (${officer.role})`,
        subtitle: `${officer.office} · ${officer.email}`,
        keywords: `${officer.name} ${officer.role} ${officer.office} ${officer.email} ${officer.phone}`.toLowerCase(),
        rankBoost: 6,
        route: resolveOfficeRoute(`${officer.role} ${officer.office}`),
      });
    }

    const adminOffices = profile?.adminOffices?.length ? profile.adminOffices : DEFAULT_ADMIN_OFFICES;
    for (const office of adminOffices) {
      const peopleText = [
        office.head
          ? `${office.head.name} ${office.head.designation} ${office.head.qualification || ''} ${(office.head.emails || []).map((e) => e.value).join(' ')} ${(office.head.phones || []).map((p) => p.value).join(' ')}`
          : '',
        ...office.officers.map(
          (o) =>
            `${o.name} ${o.designation} ${o.qualification || ''} ${(o.emails || []).map((e) => e.value).join(' ')} ${(o.phones || []).map((p) => p.value).join(' ')}`
        ),
      ].join(' ');
      entries.push({
        id: `admin-office-${office.slug}`,
        group: 'Academic & Campus Resources',
        title: office.name,
        subtitle: `${office.category}${office.officeEmail ? ` · ${office.officeEmail}` : ''}${office.head ? ` · ${office.head.name}` : ''}`,
        keywords: `${office.name} ${office.code} ${office.category} ${office.summary} ${office.officeEmail || ''} ${office.officePhone || ''} ${office.deskEmail || ''} ${office.location || ''} ${peopleText}`.toLowerCase(),
        rankBoost: 9,
        route: office.route,
      });
    }

    for (const pub of publications) {
      entries.push({
        id: `pub-${pub.id}`,
        group: 'Academic & Campus Resources',
        title: pub.title,
        subtitle: `Research (${pub.departmentCode}, ${pub.year}) · ${pub.authors}`,
        keywords: `${pub.title} ${pub.authors} ${pub.departmentCode} ${pub.domain} ${pub.venue} ${pub.year} publication paper`.toLowerCase(),
        rankBoost: 4,
        route: '/academics/publications',
      });
    }

    for (const sec of aboutSections) {
      entries.push({
        id: `about-${sec.id}`,
        group: 'Academic & Campus Resources',
        title: sec.title,
        subtitle: 'About PUST · Institutional Charter & Overview',
        keywords: `${sec.title} ${sec.body} about pust`.toLowerCase(),
        rankBoost: 4,
        route: `/about/${sec.slug}`,
      });
    }

    return entries;
  }, [isSearchActive, departments, notices, publications, profile, aboutSections]);

  const { groupedResults, flatResults } = useMemo(() => {
    if (!isSearchActive) {
      return { groupedResults: [], flatResults: [] };
    }
    const trimmed = query.trim().toLowerCase();

    if (!trimmed) {
      // Quick curated suggestions when user focuses an empty search input
      const quickIds = [
        'nav-/academics/departments',
        'nav-/academics/calendar',
        'nav-/academics/forms-download',
        'nav-/admissions/undergraduate',
        'nav-/facilities/library',
        'nav-/verify',
      ];
      const quickItems: SearchEntry[] = [];
      for (const qid of quickIds) {
        const found = searchIndex.find((e) => e.id === qid);
        if (found) quickItems.push(found);
      }
      if (departments[0]) {
        quickItems.unshift({
          id: `quick-dept-${departments[0].id}`,
          group: 'Departments',
          title: `${departments[0].name} (${departments[0].code})`,
          subtitle: `${departments[0].faculty} · Chair: ${departments[0].chairmanName}`,
          keywords: '',
          department: departments[0],
        });
      }
      if (notices[0]) {
        quickItems.splice(1, 0, {
          id: `quick-notice-${notices[0].id}`,
          group: 'Notices',
          title: notices[0].title,
          subtitle: `${notices[0].publishedAt} · ${notices[0].category} · ${notices[0].referenceNo}`,
          keywords: '',
          notice: notices[0],
        });
      }

      const groups: Array<{ label: SearchResultGroup; items: SearchEntry[] }> = (
        ['Departments', 'Notices', 'Academic & Campus Resources'] as SearchResultGroup[]
      )
        .map((label) => ({
          label,
          items: quickItems.filter((item) => item.group === label),
        }))
        .filter((g) => g.items.length > 0);

      return {
        groupedResults: groups,
        flatResults: groups.flatMap((g) => g.items),
      };
    }

    const terms = trimmed.split(/\s+/).filter(Boolean);

    const scored: Array<{ entry: SearchEntry; score: number }> = [];
    for (const entry of searchIndex) {
      const titleLower = entry.title.toLowerCase();
      const subtitleLower = entry.subtitle.toLowerCase();
      const haystack = `${titleLower} ${subtitleLower} ${entry.keywords}`;

      const matchesAll = terms.every((t) => haystack.includes(t));
      if (!matchesAll) continue;

      let score = entry.rankBoost ?? 0;
      if (titleLower === trimmed) score += 100;
      else if (titleLower.startsWith(trimmed)) score += 60;
      else if (titleLower.includes(trimmed)) score += 40;

      if (entry.department && entry.department.code.toLowerCase() === trimmed) {
        score += 120;
      }
      for (const t of terms) {
        if (titleLower.includes(t)) score += 18;
        if (subtitleLower.includes(t)) score += 8;
      }

      scored.push({ entry, score });
    }

    scored.sort((a, b) => b.score - a.score);

    const deptHits = scored
      .filter((s) => s.entry.group === 'Departments')
      .slice(0, 4)
      .map((s) => s.entry);
    const noticeHits = scored
      .filter((s) => s.entry.group === 'Notices')
      .slice(0, 4)
      .map((s) => s.entry);
    const resourceHits = scored
      .filter((s) => s.entry.group === 'Academic & Campus Resources')
      .slice(0, 5)
      .map((s) => s.entry);

    const groups: Array<{ label: SearchResultGroup; items: SearchEntry[] }> = [
      { label: 'Departments' as const, items: deptHits },
      { label: 'Notices' as const, items: noticeHits },
      { label: 'Academic & Campus Resources' as const, items: resourceHits },
    ].filter((g) => g.items.length > 0);

    return {
      groupedResults: groups,
      flatResults: groups.flatMap((g) => g.items),
    };
  }, [isSearchActive, query, searchIndex, departments, notices]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, flatResults.length]);

  function selectEntry(entry: SearchEntry) {
    setOpen(false);
    setQuery('');
    onActionComplete?.();
    if (entry.department) {
      navigateTo(`/academics/departments/${encodeURIComponent(entry.department.code.toLowerCase())}`);
    } else if (entry.notice) {
      setActiveNotice(entry.notice);
    } else if (entry.route) {
      navigateTo(entry.route);
    }
  }

  function handleKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
    }

    if (flatResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(flatResults.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = flatResults[activeIndex] || flatResults[0];
      if (chosen) selectEntry(chosen);
    }
  }

  function renderIcon(group: SearchResultGroup) {
    if (group === 'Departments') return <GraduationCap className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />;
    if (group === 'Notices') return <Bell className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />;
    return <BookOpen className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />;
  }

  const activeItem = flatResults[activeIndex];

  useEffect(() => {
    if (!open || !activeItem) return;
    const activeEl = itemRefs.current[activeItem.id];
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [open, activeItem]);

  return (
    <div
      ref={containerRef}
      className={
        variant === 'desktop'
          ? 'relative w-36 md:w-44 lg:w-52 xl:w-64 shrink-0'
          : 'relative w-full'
      }
    >
      <div className="relative flex items-center">
        <label htmlFor={`pust-global-search-input-${variant}`} className="sr-only">
          Search departments, notices, and academic resources
        </label>
        <Search
          className={`absolute pointer-events-none text-[var(--app-text-faint)] ${
            variant === 'mobile' ? 'w-4 h-4 left-3.5' : 'w-3.5 h-3.5 left-2.5'
          }`}
          aria-hidden="true"
        />
        <input
          id={`pust-global-search-input-${variant}`}
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={activeItem ? `${listboxId}-${activeItem.id}` : undefined}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            variant === 'desktop'
              ? 'Search depts, notices...'
              : 'Search depts, notices, resources...'
          }
          className={`w-full transition-colors focus:outline-none ${
            variant === 'desktop'
              ? 'pl-8 pr-8 text-xs rounded-lg border h-8 bg-[var(--app-surface)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] border-[var(--app-border)] shadow-xs focus:border-[var(--app-accent)] focus:ring-2 focus:ring-[var(--app-accent-dim)]'
              : 'pl-10 pr-12 text-[13px] rounded-xl border min-h-[44px] py-2.5 bg-[var(--app-surface-2)]/70 text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] border-[var(--app-border)] focus:bg-[var(--app-surface)] focus:border-[var(--app-accent)] focus:ring-2 focus:ring-[var(--app-accent-dim)]'
          }`}
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className={`absolute inline-flex items-center justify-center rounded-lg text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer ${
              variant === 'mobile' ? 'right-0.5 w-11 h-11 min-w-[44px] min-h-[44px]' : 'right-1.5 w-7 h-7'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        ) : variant === 'desktop' ? (
          <kbd
            aria-hidden="true"
            className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono leading-none text-[var(--app-text-faint)] bg-[var(--app-surface-2)] rounded border border-[var(--app-border)] pointer-events-none absolute right-2"
          >
            /
          </kbd>
        ) : null}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            id={listboxId}
            role="listbox"
            aria-label="Site-wide search results"
            className={`absolute z-50 mt-2 rounded-xl border border-[var(--app-glass-border)] nav-frosted-glass-strong overflow-hidden ${
              variant === 'desktop'
                ? 'right-0 w-[min(92vw,480px)]'
                : 'left-0 right-0 w-full'
            }`}
          >
            <div className="sr-only" aria-live="polite">
              {flatResults.length === 0
                ? 'No matching results found.'
                : `${flatResults.length} result${flatResults.length === 1 ? '' : 's'} available.`}
            </div>
            <div className="px-3.5 py-2 border-b border-[var(--app-border)] bg-[var(--app-surface-2)] flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--app-accent-text)] font-semibold">
                {query.trim() ? `Matches for "${query.trim()}"` : 'Quick Academic & Campus Access'}
              </span>
              <span className="font-mono text-[10px] text-[var(--app-text-faint)] tabular-nums">
                {flatResults.length} shown
              </span>
            </div>

            <div className="max-h-[65vh] overflow-y-auto overscroll-contain divide-y divide-[var(--app-border)]">
              {flatResults.length === 0 ? (
                <div className="p-5 text-center space-y-3">
                  <p className="text-xs text-[var(--app-text-muted)]">
                    No departments, circulars, or academic resources matched{' '}
                    <span className="font-semibold text-[var(--app-text)]">“{query.trim()}”</span>.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigateTo('/academics/departments');
                        onActionComplete?.();
                      }}
                      className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-medium bg-[var(--app-surface-2)] border border-[var(--app-border)] text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] cursor-pointer"
                    >
                      Browse 21 Departments
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigateTo('/notices');
                        onActionComplete?.();
                      }}
                      className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-medium bg-[var(--app-surface-2)] border border-[var(--app-border)] text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] cursor-pointer"
                    >
                      All Official Notices
                    </button>
                  </div>
                </div>
              ) : (
                groupedResults.map((group) => (
                  <div key={group.label} className="py-1.5">
                    <div className="px-3.5 py-1 flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--app-text-faint)]">
                        {group.label}
                      </span>
                      {group.label === 'Departments' && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            navigateTo('/academics/departments');
                            onActionComplete?.();
                          }}
                          className="min-h-[44px] sm:min-h-0 px-2 -mr-2 inline-flex items-center font-mono text-[10px] text-[var(--app-accent-text)] hover:underline cursor-pointer"
                        >
                          All 21 →
                        </button>
                      )}
                      {group.label === 'Notices' && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            navigateTo('/notices');
                            onActionComplete?.();
                          }}
                          className="min-h-[44px] sm:min-h-0 px-2 -mr-2 inline-flex items-center font-mono text-[10px] text-[var(--app-accent-text)] hover:underline cursor-pointer"
                        >
                          Notice Board →
                        </button>
                      )}
                    </div>

                    {group.items.map((entry) => {
                      const itemIdx = flatResults.findIndex((f) => f.id === entry.id);
                      const isActive = itemIdx === activeIndex;

                      return (
                        <button
                          key={entry.id}
                          ref={(el) => {
                            itemRefs.current[entry.id] = el;
                          }}
                          id={`${listboxId}-${entry.id}`}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(itemIdx)}
                          onClick={() => selectEntry(entry)}
                          className={`w-full text-left px-3.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                            variant === 'mobile' ? 'min-h-[48px] py-3' : 'py-2.5'
                          } ${
                            isActive
                              ? 'bg-[var(--app-accent-dim)] text-[var(--app-text)]'
                              : 'hover:bg-[var(--app-surface-2)]'
                          }`}
                        >
                          <span className="mt-0.5">{renderIcon(entry.group)}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[var(--app-text)] truncate">
                              {entry.title}
                            </p>
                            <p className="font-mono text-[11px] text-[var(--app-text-faint)] truncate mt-0.5">
                              {entry.subtitle}
                            </p>
                          </div>
                          <ArrowRight
                            className={`w-3.5 h-3.5 mt-1 shrink-0 transition-colors ${
                              isActive ? 'text-[var(--app-accent-text)]' : 'text-[var(--app-border-strong)]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="px-3.5 py-2 border-t border-[var(--app-border)] bg-[var(--app-surface-2)] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--app-text-faint)]">
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> Depts
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <FileText className="w-3 h-3" /> Notices
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Compass className="w-3 h-3" /> Resources
                </span>
              </span>
              <span className="hidden sm:inline">↑↓ Navigate · ↵ Open · Esc Close</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
