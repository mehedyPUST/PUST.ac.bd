'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  GraduationCap,
  Landmark,
  LayoutGrid,
  Library,
  LogOut,
  Megaphone,
  Menu,
  Microscope,
  Pencil,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { resolveContextualEditTarget } from '../lib/cmsDefaults';
import { NAV_GROUPS, type AppRoute } from '../lib/routes';
import type {
  AboutContentRecord,
  AuthUser,
  DepartmentRecord,
  EditModalTarget,
  FacultyName,
  GovernanceTabKind,
  UniversityProfile,
} from '../types/pust';
import { AdminModeSwitch } from './AdminModeSwitch';
import { GlobalSearchBar } from './GlobalSearchBar';
import { PustCrest } from './PustCrest';
import { PwaInstallButton } from './PwaManager';
import { ThemeSwitcher } from './ThemeSwitcher';

interface NavbarProps {
  route: AppRoute;
  user: AuthUser | null;
  profile?: UniversityProfile | null;
  departments?: DepartmentRecord[];
  editMode?: boolean;
  onToggleEditMode?: () => void;
  onOpenEditModal?: (target: EditModalTarget) => void;
  onOpenCmsDirectory?: () => void;
  onSignOut?: () => void;
  onNavigate: (route: AppRoute | string) => void;
}

type NavIconKey =
  | 'award'
  | 'book'
  | 'building'
  | 'calendar'
  | 'compass'
  | 'file'
  | 'graduation'
  | 'landmark'
  | 'library'
  | 'megaphone'
  | 'microscope'
  | 'scale'
  | 'shield'
  | 'sparkles'
  | 'users';

function NavMenuIcon({ icon, className = 'w-3.5 h-3.5' }: { icon: NavIconKey; className?: string }) {
  switch (icon) {
    case 'award':
      return <Award className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'file':
      return <FileText className={className} />;
    case 'graduation':
      return <GraduationCap className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'library':
      return <Library className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'microscope':
      return <Microscope className={className} />;
    case 'scale':
      return <Scale className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'users':
      return <Users className={className} />;
  }
}

const DROPDOWN_MOTION = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.98 },
  transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const },
};

function NavDropdownWrapper({
  menuKey,
  widthClass,
  children,
}: {
  menuKey: string;
  widthClass: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ left: number; caretX: number; ready: boolean }>({
    left: 0,
    caretX: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const updatePosition = () => {
      const el = ref.current;
      const parent = el?.parentElement;
      if (!el || !parent || typeof window === 'undefined') return;
      const parentRect = parent.getBoundingClientRect();
      const panelWidth = el.offsetWidth;
      const margin = 16;
      const viewportWidth = window.innerWidth;

      // Center the submenu panel directly beneath the hovered nav link
      const idealLeft = parentRect.width / 2 - panelWidth / 2;
      const minLeft = margin - parentRect.left;
      const maxLeft = viewportWidth - margin - panelWidth - parentRect.left;
      const clampedLeft =
        minLeft > maxLeft ? minLeft : Math.min(Math.max(idealLeft, minLeft), maxLeft);

      // Anchor the top caret pointer directly beneath the center of the hovered link
      const rawCaretX = parentRect.width / 2 - clampedLeft;
      const caretX = Math.min(Math.max(rawCaretX, 20), Math.max(20, panelWidth - 20));

      setCoords((prev) =>
        prev.ready &&
        Math.abs(prev.left - clampedLeft) < 0.5 &&
        Math.abs(prev.caretX - caretX) < 0.5
          ? prev
          : { left: clampedLeft, caretX, ready: true }
      );
    };

    updatePosition();
    window.addEventListener('resize', updatePosition, { passive: true });
    return () => window.removeEventListener('resize', updatePosition);
  }, [menuKey]);

  return (
    <div
      ref={ref}
      style={{
        left: `${coords.left}px`,
        visibility: coords.ready ? 'visible' : 'hidden',
      }}
      className={`absolute top-full pt-2 max-w-[calc(100vw-2rem)] z-50 ${widthClass}`}
    >
      <motion.div
        {...DROPDOWN_MOTION}
        style={{ transformOrigin: `${coords.caretX}px top` }}
        className="relative"
      >
        <span
          aria-hidden="true"
          style={{ left: `${coords.caretX}px` }}
          className="pointer-events-none absolute -top-[5px] -translate-x-1/2 z-10 w-2.5 h-2.5 rotate-45 border-l border-t border-[var(--app-border-strong)] bg-[var(--app-surface-2)]"
        />
        {children}
      </motion.div>
    </div>
  );
}

const HOME_SUBTOPICS: Array<{
  label: string;
  fullLabel: string;
  href: string;
  description: string;
  icon: NavIconKey;
}> = [
  {
    label: 'Vice-Chancellor’s Message',
    fullLabel: 'Vice-Chancellor’s Message',
    href: '/#vc-message',
    description: 'Executive vision and academic priorities for PUST',
    icon: 'landmark',
  },
  {
    label: 'Notice Board',
    fullLabel: 'Notice Board',
    href: '/#notice-board',
    description: 'Latest official circulars, dates, and schedules',
    icon: 'megaphone',
  },
  {
    label: 'Recent Publications',
    fullLabel: 'Recent Publications',
    href: '/#recent-publications',
    description: 'Peer-reviewed research and faculty highlights',
    icon: 'microscope',
  },
  {
    label: 'News and Events',
    fullLabel: 'News & Events',
    href: '/#news-events',
    description: 'Convocations, seminars, and campus milestones',
    icon: 'sparkles',
  },
  {
    label: 'Campus Map',
    fullLabel: 'Campus Map',
    href: '/#campus-map',
    description: 'Interactive guide to Rajapur academic blocks',
    icon: 'compass',
  },
];

const DESKTOP_MENU_META: Record<
  'home' | 'governance' | 'about' | 'administration' | 'academic' | 'facilities' | 'notices' | 'admission',
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    overviewHref: AppRoute;
    overviewLabel: string;
  }
> = {
  home: {
    eyebrow: 'Campus Frontpage',
    title: 'University Highlights',
    subtitle: 'Jump directly to key sections on the main landing page',
    overviewHref: '/',
    overviewLabel: 'Home',
  },
  governance: {
    eyebrow: 'Statutory Charter',
    title: 'University Governance',
    subtitle: 'Parliamentary Act, statutory bodies, and academic ordinances',
    overviewHref: '/governance',
    overviewLabel: 'Overview',
  },
  about: {
    eyebrow: 'Institutional Profile',
    title: 'About PUST',
    subtitle: 'Heritage, mission, and long-term campus development plans',
    overviewHref: '/about',
    overviewLabel: 'Overview',
  },
  administration: {
    eyebrow: 'Central Directorate',
    title: 'University Administration',
    subtitle: 'Executive offices, campus directorates, residential halls, and specialized cells',
    overviewHref: '/administration',
    overviewLabel: 'All Administration',
  },
  academic: {
    eyebrow: 'Faculties & Research',
    title: 'Academic Directory',
    subtitle: '5 faculties, 21 departments, degree programs, and academic schedules',
    overviewHref: '/academics',
    overviewLabel: 'Academic Home',
  },
  facilities: {
    eyebrow: 'Student & Campus Life',
    title: 'Campus Facilities',
    subtitle: 'Library, medical center, residential halls, transport, and ICT services',
    overviewHref: '/facilities',
    overviewLabel: 'Overview',
  },
  notices: {
    eyebrow: 'Official Gazette',
    title: 'Notices & Circulars',
    subtitle: 'Academic notices, recruitment, tenders, NOCs, and results',
    overviewHref: '/notices',
    overviewLabel: 'All Notices',
  },
  admission: {
    eyebrow: 'Enrollment Desk',
    title: 'Admissions & Entry',
    subtitle: 'GST undergraduate intake, graduate study, and executive programs',
    overviewHref: '/admissions',
    overviewLabel: 'Admissions Home',
  },
};

const ROUTE_NAV_DETAILS: Partial<Record<AppRoute, { description: string; icon: NavIconKey }>> = {
  '/governance/pust-act': {
    description: 'Act No. 43 of 2001 establishing PUST',
    icon: 'scale',
  },
  '/governance/regent-board': {
    description: 'Supreme executive and policy-making body',
    icon: 'landmark',
  },
  '/governance/academic-council': {
    description: 'Curriculum, degrees, and academic standards',
    icon: 'graduation',
  },
  '/governance/finance-committee': {
    description: 'Annual budget, audit, and fiscal oversight',
    icon: 'file',
  },
  '/governance/academic-ordinance': {
    description: 'Grading rules, credits, and exam regulations',
    icon: 'book',
  },
  '/about/our-university': {
    description: '30-acre Rajapur campus facts and leadership',
    icon: 'landmark',
  },
  '/about/mission-vision': {
    description: 'Core educational pillars and scientific ethos',
    icon: 'compass',
  },
  '/about/history': {
    description: 'Founding timeline from 2001 Act to today',
    icon: 'book',
  },
  '/about/plans': {
    description: 'Master plan, infrastructure, and research roadmap',
    icon: 'sparkles',
  },
  '/academics/programs': {
    description: 'Undergraduate, Master’s, MPhil, and PhD degrees',
    icon: 'graduation',
  },
  '/academics/faculty': {
    description: 'Five academic faculties and Dean leadership',
    icon: 'users',
  },
  '/academics/departments': {
    description: 'Browse all 21 academic departments',
    icon: 'building',
  },
  '/academics/calendar': {
    description: 'Semester dates, holidays, and exam windows',
    icon: 'calendar',
  },
  '/academics/forms-download': {
    description: 'Transcript, migration, and clearance forms',
    icon: 'file',
  },
  '/academics/scholarship': {
    description: 'Merit stipends, waivers, and research grants',
    icon: 'award',
  },
  '/academics/seminars': {
    description: 'Colloquia, workshops, and guest lectures',
    icon: 'sparkles',
  },
  '/academics/publications': {
    description: 'PUST journals and peer-reviewed output',
    icon: 'microscope',
  },
  '/facilities/library': {
    description: 'Central reading rooms and digital archives',
    icon: 'library',
  },
  '/facilities/transport': {
    description: 'Scheduled student and staff bus routes',
    icon: 'compass',
  },
  '/facilities/residence': {
    description: 'Four student halls and residential life',
    icon: 'building',
  },
  '/facilities/medical': {
    description: 'On-campus health clinic and emergency care',
    icon: 'shield',
  },
  '/facilities/ict-sheba': {
    description: 'Campus network, eduroam, and dashboard helpdesk',
    icon: 'sparkles',
  },
  '/notices/general': {
    description: 'University-wide circulars and announcements',
    icon: 'megaphone',
  },
  '/notices/job': {
    description: 'Faculty recruitment, staff, and tender notices',
    icon: 'file',
  },
  '/notices/press-release': {
    description: 'Official press briefings and statements',
    icon: 'book',
  },
  '/notices/noc': {
    description: 'Passport NOCs and official office orders',
    icon: 'shield',
  },
  '/notices/result': {
    description: 'Published semester and degree results',
    icon: 'award',
  },
  '/admissions/undergraduate': {
    description: 'GST cluster intake, units, and eligibility check',
    icon: 'graduation',
  },
  '/admissions/graduate': {
    description: 'MSc, MA, MBA, MPhil, and PhD admissions',
    icon: 'microscope',
  },
  '/admissions/evening-programs': {
    description: 'Professional and weekend postgraduate tracks',
    icon: 'calendar',
  },
  '/admissions/notice': {
    description: 'Latest merit lists, seat plans, and circulars',
    icon: 'megaphone',
  },
};

const ADMIN_MENU_WINGS: Array<{
  title: string;
  icon: NavIconKey;
  routes: AppRoute[];
}> = [
  {
    title: 'Executive & Central Offices',
    icon: 'landmark',
    routes: [
      '/administration/vc-office',
      '/administration/pro-vc-office',
      '/administration/treasurer-office',
      '/administration/registrar-office',
      '/administration/establishment-council',
      '/administration/academic-section',
      '/administration/controller-office',
      '/administration/finance-accounts',
      '/administration/planning-development',
      '/administration/public-relations',
    ],
  },
  {
    title: 'Campus Services & Welfare',
    icon: 'building',
    routes: [
      '/administration/proctor-office',
      '/administration/student-advisor-office',
      '/administration/central-library',
      '/administration/medical-section',
      '/administration/engineering-office',
      '/administration/transportation-pool',
      '/administration/central-cafeteria',
      '/administration/central-store',
      '/administration/security-section',
      '/administration/estate-section',
      '/administration/central-mosque',
      '/administration/physical-education',
    ],
  },
  {
    title: 'Residential Halls & Cells',
    icon: 'shield',
    routes: [
      '/administration/male-hall-1',
      '/administration/female-hall-1',
      '/administration/male-hall-2',
      '/administration/female-hall-2',
      '/administration/dormitory',
      '/administration/guest-house',
      '/administration/ict-cell',
      '/administration/iqac',
      '/administration/iied',
      '/administration/rttc',
      '/administration/collaboration-cell',
    ],
  },
];

const FACULTY_DISPLAY_ORDER: FacultyName[] = [
  'Faculty of Engineering and Technology',
  'Faculty of Science',
  'Faculty of Business Studies',
  'Faculty of Humanities and Social Science',
  'Faculty of Life and Earth Science',
];

const MOBILE_GROUP_FULL_LABELS: Record<string, string> = {
  governance: 'Governance',
  about: 'About University',
  administration: 'Administration',
  academic: 'Academics',
  facilities: 'Facilities',
  notices: 'Notices',
  admission: 'Admissions',
};

const MOBILE_ROUTE_FULL_LABELS: Partial<Record<AppRoute, string>> = {
  '/governance/pust-act': 'PUST Act (2001)',
  '/governance/regent-board': 'Regent Board',
  '/governance/academic-council': 'Academic Council',
  '/governance/finance-committee': 'Finance Committee',
  '/governance/academic-ordinance': 'Academic Ordinance & Grading',
  '/about/our-university': 'Our University',
  '/about/mission-vision': 'Mission & Vision',
  '/about/history': 'History & Heritage',
  '/about/plans': 'Strategic Plans',
  '/administration/vc-office': 'Office of the Vice-Chancellor',
  '/administration/pro-vc-office': 'Office of the Pro-Vice-Chancellor',
  '/administration/treasurer-office': 'Office of the Treasurer',
  '/administration/registrar-office': 'Office of the Registrar',
  '/administration/controller-office': 'Controller of Examinations',
  '/administration/male-hall-1': 'July 06 Hall (Male Hall – 1)',
  '/administration/female-hall-1': 'Matribhasha Hall (Female Hall – 1)',
  '/administration/ict-cell': 'ICT Cell',
  '/administration/iqac': 'Quality Assurance Cell (IQAC)',
  '/administration/male-hall-2': 'Swadhinota Hall (Male Hall – 2)',
  '/administration/female-hall-2': 'Ganatantra Hall (Female Hall – 2)',
  '/administration/rttc': 'Research & Technology Transfer Cell',
  '/administration/all-office': 'All Offices Directory',
  '/administration/apa': 'Annual Performance Agreement (APA)',
  '/academics': 'Academic Overview',
  '/academics/programs': 'Academic Degree Programs',
  '/academics/faculty': 'Faculties & Deans',
  '/academics/departments': 'Departments & Chairmen',
  '/academics/calendar': 'Academic Calendar',
  '/academics/forms-download': 'Academic Forms Download',
  '/academics/scholarship': 'Scholarships & Financial Aid',
  '/academics/seminars': 'Seminars & Workshops',
  '/academics/publications': 'Journals & Publications',
  '/facilities/library': 'Central Library',
  '/facilities/transport': 'Transport Service',
  '/facilities/residence': 'Residential Halls',
  '/facilities/medical': 'Medical Center',
  '/facilities/ict-sheba': 'ICT Cell & Digital Services',
  '/notices/general': 'General Notices',
  '/notices/job': 'Job & Tender Notices',
  '/notices/press-release': 'Press Releases',
  '/notices/noc': 'NOC & Official Orders',
  '/notices/result': 'Examination Results',
  '/admissions/undergraduate': 'Undergraduate Admissions (GST)',
  '/admissions/graduate': 'Graduate & Postgraduate Admissions',
  '/admissions/evening-programs': 'Evening & Executive Programs',
  '/admissions/notice': 'Admission Notices',
};

export function Navbar({
  route,
  user,
  profile,
  departments = [],
  editMode = false,
  onToggleEditMode,
  onOpenEditModal,
  onOpenCmsDirectory,
  onSignOut,
  onNavigate,
}: NavbarProps) {
  const pathname = usePathname() || '/';
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerCloseRef = useRef<HTMLButtonElement>(null);
  const wasMobileMenuOpenRef = useRef(false);

  const groupedDepartments = useMemo(() => {
    const groups: Array<{ faculty: string; items: DepartmentRecord[] }> = [];
    const seen = new Set<string>();

    for (const faculty of FACULTY_DISPLAY_ORDER) {
      const items = departments.filter((d) => d.faculty === faculty);
      if (items.length > 0) {
        groups.push({ faculty, items });
        seen.add(faculty);
      }
    }

    for (const dept of departments) {
      if (!seen.has(dept.faculty)) {
        seen.add(dept.faculty);
        groups.push({
          faculty: dept.faculty,
          items: departments.filter((d) => d.faculty === dept.faculty),
        });
      }
    }

    return groups;
  }, [departments]);

  useEffect(() => {
    setHoveredGroup(null);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  }, [pathname, route]);

  useEffect(() => {
    if (mobileMenuOpen) {
      wasMobileMenuOpenRef.current = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const raf = window.requestAnimationFrame(() => {
        mobileDrawerCloseRef.current?.focus();
      });
      return () => {
        window.cancelAnimationFrame(raf);
        document.body.style.overflow = previousOverflow;
      };
    } else if (wasMobileMenuOpenRef.current) {
      wasMobileMenuOpenRef.current = false;
      mobileMenuTriggerRef.current?.focus();
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent | TouchEvent) {
      const target = e.target as Node;
      const insideHeader = navRef.current?.contains(target) ?? false;
      const insideDrawer = drawerRef.current?.contains(target) ?? false;
      if (!insideHeader && !insideDrawer) {
        setHoveredGroup(null);
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setHoveredGroup(null);
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  function openOrToggleMobileDrawer() {
    setMobileSearchOpen(false);
    setMobileMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        if (pathname.startsWith('/academics/departments')) {
          setMobileExpanded('departments');
        } else if (route.startsWith('/academics')) {
          setMobileExpanded('academic');
        } else {
          const activeGroup = NAV_GROUPS.find(
            (group) =>
              route === group.defaultRoute ||
              group.items.some((item) => item.route === route) ||
              route.startsWith(
                `/${
                  group.id === 'academic'
                    ? 'academics'
                    : group.id === 'admission'
                    ? 'admissions'
                    : group.id
                }`
              )
          );
          setMobileExpanded(activeGroup?.id ?? null);
        }
      }
      return next;
    });
  }

  function go(target: AppRoute | string) {
    setHoveredGroup(null);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    onNavigate(target);
  }

  const aboutGroup = NAV_GROUPS.find((g) => g.id === 'about')!;
  const governanceGroup = NAV_GROUPS.find((g) => g.id === 'governance')!;
  const adminGroup = NAV_GROUPS.find((g) => g.id === 'administration')!;
  const academicGroup = NAV_GROUPS.find((g) => g.id === 'academic')!;
  const facilitiesGroup = NAV_GROUPS.find((g) => g.id === 'facilities')!;
  const noticesGroup = NAV_GROUPS.find((g) => g.id === 'notices')!;
  const admissionGroup = NAV_GROUPS.find((g) => g.id === 'admission')!;

  return (
    <>
      <header
        ref={navRef}
        className="sticky top-0 z-40 bg-transparent shadow-[0_1px_4px_-1px_rgba(24,24,27,0.1)] dark:shadow-[0_1px_6px_rgba(0,0,0,0.45)] print:hidden"
      >
      <div className="relative z-20">
        {/* Full-bleed upper institutional title band backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 bottom-0 lg:bottom-auto lg:h-[64px] xl:h-[68px] header-frosted-glass border-b border-[var(--app-header-border)]"
        />

        <div className="relative pust-container flex items-stretch">
          {/* Left Column: Official University Crest */}
          <Link
            href="/"
            onClick={() => {
              setHoveredGroup(null);
              setMobileMenuOpen(false);
              setMobileSearchOpen(false);
            }}
            title="Pabna University of Science and Technology"
            className="relative z-10 my-0.5 lg:my-0 min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 rounded-xl lg:rounded-none bg-white/95 lg:bg-white ring-1 ring-white/25 lg:ring-0 shadow-xs lg:shadow-none p-1.5 lg:p-2.5 xl:p-3 flex items-center justify-center shrink-0 self-center lg:self-stretch transition-transform active:scale-95 lg:active:scale-100"
          >
            <PustCrest size={22} className="lg:hidden" />
            <PustCrest size={74} className="hidden lg:block xl:hidden" />
            <PustCrest size={84} className="hidden xl:block" />
          </Link>

          {/* Right Column: Tier 1 University Title & Search + Tier 2 Nav & Portal */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Tier 1: University Title Band + Stacked Est. Tagline (md+) & Always-Expanded Search (Right) */}
            <div className="min-h-[50px] sm:h-[54px] lg:h-[64px] xl:h-[68px] py-0.5 lg:py-0 pl-2.5 sm:pl-4 pr-0 lg:pl-5 lg:pr-0 xl:pl-6 xl:pr-0 flex items-center justify-between gap-2 sm:gap-4 text-white">
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <Link
                  href="/"
                  onClick={() => {
                    setHoveredGroup(null);
                    setMobileMenuOpen(false);
                    setMobileSearchOpen(false);
                  }}
                  className="block font-serif text-[clamp(0.8rem,3.2vw,0.95rem)] leading-[1.16] sm:text-[15px] md:text-base lg:text-[clamp(1.15rem,0.95rem+0.45vw,1.45rem)] sm:leading-tight font-medium tracking-tight text-white hover:text-amber-200 transition-colors line-clamp-2 sm:line-clamp-none sm:truncate"
                >
                  Pabna University of Science and Technology
                </Link>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                {user?.role === 'admin' && editMode && onOpenEditModal && (
                  <button
                    type="button"
                    onClick={() => onOpenEditModal({ kind: 'hero-profile' })}
                    aria-label="Edit navbar tagline and hero profile"
                    title="Edit Tagline & Profile"
                    className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--app-warning-bg)] border border-[var(--app-warning-border)] text-[var(--app-warning-text)] text-[11px] font-semibold hover:brightness-95 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit Title
                  </button>
                )}

                {/* Theme toggle — left of search */}
                <div className="hidden sm:block">
                  <ThemeSwitcher variant="header" />
                </div>

                <div className="hidden sm:block">
                  <GlobalSearchBar variant="desktop" />
                </div>

                {/* Sign out — right of search */}
                {user && onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      setHoveredGroup(null);
                      setMobileMenuOpen(false);
                      onSignOut();
                    }}
                    title="Sign out"
                    aria-label="Sign out"
                    className="hidden sm:inline-flex min-h-[34px] items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/20 bg-black/20 text-white/95 hover:bg-white/15 hover:border-white/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="hidden md:inline">Sign out</span>
                  </button>
                )}

                {/* Mobile Admin Mode Toggle Switch */}
                {user?.role === 'admin' && onToggleEditMode && (
                  <AdminModeSwitch
                    checked={editMode}
                    onToggle={onToggleEditMode}
                    variant="mobile"
                  />
                )}

                {/* Mobile Search Toggle Button (< sm) */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setMobileSearchOpen((v) => !v);
                  }}
                  aria-label={mobileSearchOpen ? 'Close search bar' : 'Search university dashboard and site'}
                  aria-expanded={mobileSearchOpen}
                  aria-controls="mobile-header-search-strip"
                  className={`sm:hidden min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-xl border transition-all active:scale-95 cursor-pointer ${
                    mobileSearchOpen
                      ? 'bg-black/30 border-white/30 text-white'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                  }`}
                >
                  {mobileSearchOpen ? (
                    <X className="w-[18px] h-[18px]" />
                  ) : (
                    <Search className="w-[18px] h-[18px]" />
                  )}
                </button>

                {/* Mobile Menu Trigger */}
                <button
                  ref={mobileMenuTriggerRef}
                  type="button"
                  onClick={openOrToggleMobileDrawer}
                  aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileMenuOpen}
                  aria-controls="mobile-off-canvas-drawer"
                  className={`lg:hidden min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-xl border transition-all active:scale-95 cursor-pointer ${
                    mobileMenuOpen
                      ? 'bg-black/30 border-white/30 text-white'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                  }`}
                >
                  {mobileMenuOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
                </button>
              </div>
            </div>

            {/* Tier 2: Desktop Navigation Links Strip + Portal */}
            <div className="hidden lg:flex h-10 pl-3 pr-0 lg:pl-4 lg:pr-0 xl:pl-6 xl:pr-0 nav-frosted-glass items-center justify-between gap-2 xl:gap-4 min-w-0">
              <nav
                aria-label="Primary navigation"
                className="flex items-center gap-2 lg:gap-2.5 xl:gap-4 2xl:gap-5 text-[13px] xl:text-[13.5px] 2xl:text-sm font-medium text-[var(--app-text)] min-w-0"
              >
                {/* Home */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('home')}
                  onMouseLeave={() => setHoveredGroup((prev) => (prev === 'home' ? null : prev))}
                  onFocusCapture={() => setHoveredGroup('home')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'home' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/"
                    aria-current={route === '/' ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'home'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route === '/'
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>Home</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'home' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'home' && (
                      <NavDropdownWrapper key="desktop-menu-home" menuKey="desktop-menu-home" widthClass="w-[320px]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-4 py-3 flex items-center justify-between gap-3 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.home.eyebrow}
                              </p>
                              <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)] truncate mt-0.5">
                                {DESKTOP_MENU_META.home.title}
                              </p>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.home.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.home.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                          <div className="p-2 space-y-1">
                            {HOME_SUBTOPICS.map((item) => (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={(e) => {
                                  if (
                                    !e.defaultPrevented &&
                                    e.button === 0 &&
                                    !e.metaKey &&
                                    !e.ctrlKey &&
                                    !e.shiftKey &&
                                    !e.altKey
                                  ) {
                                    e.preventDefault();
                                    go(item.href);
                                  } else {
                                    setHoveredGroup(null);
                                  }
                                }}
                                className="group flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)] transition-colors"
                              >
                                <span className="w-7 h-7 rounded-md border border-[var(--app-border)] bg-[var(--app-surface-2)] group-hover:border-[var(--app-accent-border)] group-hover:bg-[var(--app-accent-dim)] flex items-center justify-center shrink-0 text-[var(--app-accent-text)] transition-colors">
                                  <NavMenuIcon icon={item.icon} className="w-3.5 h-3.5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                                    <span className="truncate">{item.label}</span>
                                    <ArrowRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0 transition-all shrink-0" />
                                  </span>
                                  <span className="block text-[11px] text-[var(--app-text-muted)] truncate mt-0.5">
                                    {item.description}
                                  </span>
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Governance */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('governance')}
                  onMouseLeave={() =>
                    setHoveredGroup((prev) => (prev === 'governance' ? null : prev))
                  }
                  onFocusCapture={() => setHoveredGroup('governance')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'governance' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/governance"
                    aria-current={route.startsWith('/governance') ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'governance'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route.startsWith('/governance')
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>Governance</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'governance' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'governance' && (
                      <NavDropdownWrapper key="desktop-menu-governance" menuKey="desktop-menu-governance" widthClass="w-[340px]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-4 py-3 flex items-center justify-between gap-3 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.governance.eyebrow}
                              </p>
                              <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)] truncate mt-0.5">
                                {DESKTOP_MENU_META.governance.title}
                              </p>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.governance.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.governance.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                          <div className="p-2 space-y-1">
                            {governanceGroup.items.map((item) => {
                              const isActive =
                                route === item.route ||
                                (route === '/governance/university-act' &&
                                  item.route === '/governance/pust-act');
                              const meta = ROUTE_NAV_DETAILS[item.route];
                              return (
                                <Link
                                  key={item.route}
                                  href={item.route}
                                  onClick={() => setHoveredGroup(null)}
                                  className={`group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                                    isActive
                                      ? 'bg-[var(--app-accent-dim)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                      : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)]'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isActive
                                        ? 'border-[var(--app-accent-border)] bg-[var(--app-surface)] text-[var(--app-accent-text)]'
                                        : 'border-[var(--app-border)] bg-[var(--app-surface-2)] group-hover:border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                    }`}
                                  >
                                    <NavMenuIcon icon={meta?.icon ?? 'scale'} className="w-3.5 h-3.5" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                                      <span className="truncate">{item.label}</span>
                                      <ArrowRight
                                        className={`w-3 h-3 transition-all shrink-0 ${
                                          isActive
                                            ? 'opacity-80 text-[var(--app-accent-text)]'
                                            : 'opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0'
                                        }`}
                                      />
                                    </span>
                                    {meta?.description && (
                                      <span className="block text-[11px] text-[var(--app-text-muted)] truncate mt-0.5">
                                        {meta.description}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* About */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('about')}
                  onMouseLeave={() => setHoveredGroup((prev) => (prev === 'about' ? null : prev))}
                  onFocusCapture={() => setHoveredGroup('about')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'about' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/about"
                    aria-current={route.startsWith('/about') ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'about'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route.startsWith('/about')
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>About</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'about' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'about' && (
                      <NavDropdownWrapper key="desktop-menu-about" menuKey="desktop-menu-about" widthClass="w-[320px]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-4 py-3 flex items-center justify-between gap-3 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.about.eyebrow}
                              </p>
                              <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)] truncate mt-0.5">
                                {DESKTOP_MENU_META.about.title}
                              </p>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.about.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.about.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                          <div className="p-2 space-y-1">
                            {aboutGroup.items.map((item) => {
                              const isActive = route === item.route;
                              const meta = ROUTE_NAV_DETAILS[item.route];
                              return (
                                <Link
                                  key={item.route}
                                  href={item.route}
                                  onClick={() => setHoveredGroup(null)}
                                  className={`group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                                    isActive
                                      ? 'bg-[var(--app-accent-dim)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                      : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)]'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isActive
                                        ? 'border-[var(--app-accent-border)] bg-[var(--app-surface)] text-[var(--app-accent-text)]'
                                        : 'border-[var(--app-border)] bg-[var(--app-surface-2)] group-hover:border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                    }`}
                                  >
                                    <NavMenuIcon icon={meta?.icon ?? 'landmark'} className="w-3.5 h-3.5" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                                      <span className="truncate">{item.label}</span>
                                      <ArrowRight
                                        className={`w-3 h-3 transition-all shrink-0 ${
                                          isActive
                                            ? 'opacity-80 text-[var(--app-accent-text)]'
                                            : 'opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0'
                                        }`}
                                      />
                                    </span>
                                    {meta?.description && (
                                      <span className="block text-[11px] text-[var(--app-text-muted)] truncate mt-0.5">
                                        {meta.description}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Administration */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('administration')}
                  onMouseLeave={() =>
                    setHoveredGroup((prev) => (prev === 'administration' ? null : prev))
                  }
                  onFocusCapture={() => setHoveredGroup('administration')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'administration' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/administration"
                    aria-current={route.startsWith('/administration') ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'administration'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route.startsWith('/administration')
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>Administration</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'administration' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'administration' && (
                      <NavDropdownWrapper key="desktop-menu-administration" menuKey="desktop-menu-administration" widthClass="w-[min(720px,calc(100vw-2rem))] xl:w-[760px]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-5 py-3 flex items-center justify-between gap-4 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.administration.eyebrow}
                              </p>
                              <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
                                <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)]">
                                  {DESKTOP_MENU_META.administration.title}
                                </p>
                                <span className="text-[11px] text-[var(--app-text-muted)] truncate">
                                  {DESKTOP_MENU_META.administration.subtitle}
                                </span>
                              </div>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.administration.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-3 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.administration.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>

                          <div className="p-4 max-h-[68vh] overflow-y-auto grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                            {ADMIN_MENU_WINGS.map((wing) => {
                              const wingItems = wing.routes
                                .map((targetRoute) =>
                                  adminGroup.items.find((entry) => entry.route === targetRoute)
                                )
                                .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

                              return (
                                <div key={wing.title} className="min-w-0 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-3">
                                  <div className="flex items-center gap-2 pb-2 mb-2 border-b border-[var(--app-border)]">
                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]">
                                      <NavMenuIcon icon={wing.icon} className="w-3.5 h-3.5" />
                                    </span>
                                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] font-semibold text-[var(--app-accent-text)]">
                                      {wing.title}
                                    </span>
                                  </div>
                                  <div className="space-y-0.5">
                                    {wingItems.map((item) => {
                                      const isActive = route === item.route;
                                      return (
                                        <Link
                                          key={item.route}
                                          href={item.route}
                                          onClick={() => setHoveredGroup(null)}
                                          className={`group flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[11.5px] leading-snug transition-colors ${
                                            isActive
                                              ? 'bg-[var(--app-surface)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)] font-semibold'
                                              : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]'
                                          }`}
                                        >
                                          <span className="truncate">{item.label}</span>
                                          <ArrowRight
                                            className={`w-3 h-3 shrink-0 transition-all ${
                                              isActive
                                                ? 'opacity-75'
                                                : 'opacity-0 -translate-x-1 group-hover:opacity-65 group-hover:translate-x-0'
                                            }`}
                                          />
                                        </Link>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="border-t border-[var(--app-border)] card-surface-gradient-alt px-5 py-2.5 flex items-center justify-between gap-4">
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-text-faint)]">
                              Directory &amp; Governance Compliance
                            </span>
                            <div className="flex items-center gap-4">
                              <Link
                                href="/administration/all-office"
                                onClick={() => setHoveredGroup(null)}
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                                  route === '/administration/all-office'
                                    ? 'text-[var(--app-accent-text)] underline'
                                    : 'text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)]'
                                }`}
                              >
                                <Building2 className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                                All Offices Directory
                              </Link>
                              <span className="text-[var(--app-border-strong)]" aria-hidden="true">
                                ·
                              </span>
                              <Link
                                href="/administration/apa"
                                onClick={() => setHoveredGroup(null)}
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                                  route === '/administration/apa'
                                    ? 'text-[var(--app-accent-text)] underline'
                                    : 'text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)]'
                                }`}
                              >
                                <FileText className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                                Annual Performance Agreement (APA)
                              </Link>
                            </div>
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Academic */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('academic')}
                  onMouseLeave={() =>
                    setHoveredGroup((prev) => (prev === 'academic' ? null : prev))
                  }
                  onFocusCapture={() => setHoveredGroup('academic')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'academic' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/academics"
                    aria-current={route.startsWith('/academics') ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'academic'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route.startsWith('/academics')
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>Academic</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'academic' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'academic' && (
                      <NavDropdownWrapper key="desktop-menu-academic" menuKey="desktop-menu-academic" widthClass="w-[min(520px,calc(100vw-2rem))]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-4 py-3 flex items-center justify-between gap-3 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.academic.eyebrow}
                              </p>
                              <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)] truncate mt-0.5">
                                {DESKTOP_MENU_META.academic.title}
                              </p>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.academic.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.academic.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>

                          <div className="p-2.5 grid grid-cols-2 gap-1">
                            {academicGroup.items.map((item) => {
                              const isActive = route === item.route;
                              const meta = ROUTE_NAV_DETAILS[item.route];
                              return (
                                <Link
                                  key={item.route}
                                  href={item.route}
                                  onClick={() => setHoveredGroup(null)}
                                  className={`group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                                    isActive
                                      ? 'bg-[var(--app-accent-dim)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                      : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)]'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isActive
                                        ? 'border-[var(--app-accent-border)] bg-[var(--app-surface)] text-[var(--app-accent-text)]'
                                        : 'border-[var(--app-border)] bg-[var(--app-surface-2)] group-hover:border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                    }`}
                                  >
                                    <NavMenuIcon
                                      icon={meta?.icon ?? 'graduation'}
                                      className="w-3.5 h-3.5"
                                    />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                                      <span className="truncate">{item.label}</span>
                                      <ArrowRight
                                        className={`w-3 h-3 transition-all shrink-0 ${
                                          isActive
                                            ? 'opacity-80 text-[var(--app-accent-text)]'
                                            : 'opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0'
                                        }`}
                                      />
                                    </span>
                                    {meta?.description && (
                                      <span className="block text-[11px] text-[var(--app-text-muted)] truncate mt-0.5">
                                        {meta.description}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>

                          <div className="border-t border-[var(--app-border)] bg-[var(--app-surface-2)] px-4 py-2.5 flex items-center justify-between gap-3">
                            <Link
                              href="/academics/departments"
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-text)] hover:text-[var(--app-accent-text)] transition-colors"
                            >
                              <Building2 className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                              Browse All {departments.length || 21} Departments
                            </Link>
                            <Link
                              href="/governance/academic-ordinance"
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:underline shrink-0"
                            >
                              SGPA / CGPA Calculator
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Facilities */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('facilities')}
                  onMouseLeave={() =>
                    setHoveredGroup((prev) => (prev === 'facilities' ? null : prev))
                  }
                  onFocusCapture={() => setHoveredGroup('facilities')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'facilities' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/facilities"
                    aria-current={route.startsWith('/facilities') ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'facilities'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route.startsWith('/facilities')
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>Facilities</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'facilities' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'facilities' && (
                      <NavDropdownWrapper key="desktop-menu-facilities" menuKey="desktop-menu-facilities" widthClass="w-[330px]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-4 py-3 flex items-center justify-between gap-3 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.facilities.eyebrow}
                              </p>
                              <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)] truncate mt-0.5">
                                {DESKTOP_MENU_META.facilities.title}
                              </p>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.facilities.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.facilities.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                          <div className="p-2 space-y-1">
                            {facilitiesGroup.items.map((item) => {
                              const isActive = route === item.route;
                              const meta = ROUTE_NAV_DETAILS[item.route];
                              return (
                                <Link
                                  key={item.route}
                                  href={item.route}
                                  onClick={() => setHoveredGroup(null)}
                                  className={`group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                                    isActive
                                      ? 'bg-[var(--app-accent-dim)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                      : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)]'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isActive
                                        ? 'border-[var(--app-accent-border)] bg-[var(--app-surface)] text-[var(--app-accent-text)]'
                                        : 'border-[var(--app-border)] bg-[var(--app-surface-2)] group-hover:border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                    }`}
                                  >
                                    <NavMenuIcon icon={meta?.icon ?? 'library'} className="w-3.5 h-3.5" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                                      <span className="truncate">{item.label}</span>
                                      <ArrowRight
                                        className={`w-3 h-3 transition-all shrink-0 ${
                                          isActive
                                            ? 'opacity-80 text-[var(--app-accent-text)]'
                                            : 'opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0'
                                        }`}
                                      />
                                    </span>
                                    {meta?.description && (
                                      <span className="block text-[11px] text-[var(--app-text-muted)] truncate mt-0.5">
                                        {meta.description}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Notices */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('notices')}
                  onMouseLeave={() =>
                    setHoveredGroup((prev) => (prev === 'notices' ? null : prev))
                  }
                  onFocusCapture={() => setHoveredGroup('notices')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'notices' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/notices"
                    aria-current={route.startsWith('/notices') ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'notices'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route.startsWith('/notices')
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>Notices</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'notices' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'notices' && (
                      <NavDropdownWrapper key="desktop-menu-notices" menuKey="desktop-menu-notices" widthClass="w-[330px]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-4 py-3 flex items-center justify-between gap-3 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.notices.eyebrow}
                              </p>
                              <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)] truncate mt-0.5">
                                {DESKTOP_MENU_META.notices.title}
                              </p>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.notices.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.notices.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                          <div className="p-2 space-y-1">
                            {noticesGroup.items.map((item) => {
                              const isActive = route === item.route;
                              const meta = ROUTE_NAV_DETAILS[item.route];
                              return (
                                <Link
                                  key={item.route}
                                  href={item.route}
                                  onClick={() => setHoveredGroup(null)}
                                  className={`group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                                    isActive
                                      ? 'bg-[var(--app-accent-dim)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                      : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)]'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isActive
                                        ? 'border-[var(--app-accent-border)] bg-[var(--app-surface)] text-[var(--app-accent-text)]'
                                        : 'border-[var(--app-border)] bg-[var(--app-surface-2)] group-hover:border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                    }`}
                                  >
                                    <NavMenuIcon
                                      icon={meta?.icon ?? 'megaphone'}
                                      className="w-3.5 h-3.5"
                                    />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                                      <span className="truncate">{item.label}</span>
                                      <ArrowRight
                                        className={`w-3 h-3 transition-all shrink-0 ${
                                          isActive
                                            ? 'opacity-80 text-[var(--app-accent-text)]'
                                            : 'opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0'
                                        }`}
                                      />
                                    </span>
                                    {meta?.description && (
                                      <span className="block text-[11px] text-[var(--app-text-muted)] truncate mt-0.5">
                                        {meta.description}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Admission */}
                <div
                  className="relative"
                  onMouseEnter={() => setHoveredGroup('admission')}
                  onMouseLeave={() =>
                    setHoveredGroup((prev) => (prev === 'admission' ? null : prev))
                  }
                  onFocusCapture={() => setHoveredGroup('admission')}
                  onBlurCapture={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setHoveredGroup((prev) => (prev === 'admission' ? null : prev));
                    }
                  }}
                >
                  <Link
                    href="/admissions"
                    aria-current={route.startsWith('/admissions') ? 'page' : undefined}
                    aria-haspopup="true"
                    aria-expanded={hoveredGroup === 'admission'}
                    onClick={() => setHoveredGroup(null)}
                    className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                      route.startsWith('/admissions')
                        ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                        : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                    }`}
                  >
                    <span>Admission</span>
                    <ChevronDown
                      className={`w-3 h-3 ml-1 opacity-55 transition-transform duration-150 ${
                        hoveredGroup === 'admission' ? 'rotate-180 opacity-90' : ''
                      }`}
                    />
                  </Link>
                  <AnimatePresence>
                    {hoveredGroup === 'admission' && (
                      <NavDropdownWrapper key="desktop-menu-admission" menuKey="desktop-menu-admission" widthClass="w-[340px]">
                        <div className="rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-surface)] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_2px_8px_-2px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65),0_4px_12px_-4px_rgba(0,0,0,0.4)] overflow-hidden">
                          <div className="border-b border-[var(--app-border)] px-4 py-3 flex items-center justify-between gap-3 bg-[var(--app-surface-2)]">
                            <div className="min-w-0">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--app-accent-text)] font-semibold">
                                {DESKTOP_MENU_META.admission.eyebrow}
                              </p>
                              <p className="font-serif text-[0.95rem] font-semibold text-[var(--app-text)] truncate mt-0.5">
                                {DESKTOP_MENU_META.admission.title}
                              </p>
                            </div>
                            <Link
                              href={DESKTOP_MENU_META.admission.overviewHref}
                              onClick={() => setHoveredGroup(null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] px-2.5 py-1.5 text-[11px] font-semibold hover:brightness-110 transition-all shrink-0"
                            >
                              {DESKTOP_MENU_META.admission.overviewLabel}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                          <div className="p-2 space-y-1">
                            {admissionGroup.items.map((item) => {
                              const isActive = route === item.route;
                              const meta = ROUTE_NAV_DETAILS[item.route];
                              return (
                                <Link
                                  key={item.route}
                                  href={item.route}
                                  onClick={() => setHoveredGroup(null)}
                                  className={`group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                                    isActive
                                      ? 'bg-[var(--app-accent-dim)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                      : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)]'
                                  }`}
                                >
                                  <span
                                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isActive
                                        ? 'border-[var(--app-accent-border)] bg-[var(--app-surface)] text-[var(--app-accent-text)]'
                                        : 'border-[var(--app-border)] bg-[var(--app-surface-2)] group-hover:border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                                    }`}
                                  >
                                    <NavMenuIcon
                                      icon={meta?.icon ?? 'graduation'}
                                      className="w-3.5 h-3.5"
                                    />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                                      <span className="truncate">{item.label}</span>
                                      <ArrowRight
                                        className={`w-3 h-3 transition-all shrink-0 ${
                                          isActive
                                            ? 'opacity-80 text-[var(--app-accent-text)]'
                                            : 'opacity-0 -translate-x-1 group-hover:opacity-75 group-hover:translate-x-0'
                                        }`}
                                      />
                                    </span>
                                    {meta?.description && (
                                      <span className="block text-[11px] text-[var(--app-text-muted)] truncate mt-0.5">
                                        {meta.description}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </NavDropdownWrapper>
                    )}
                  </AnimatePresence>
                </div>

                {/* Verify */}
                <Link
                  href="/verify"
                  aria-current={route === '/verify' ? 'page' : undefined}
                  onClick={() => setHoveredGroup(null)}
                  className={`h-10 inline-flex items-center border-y-2 border-t-transparent transition-colors whitespace-nowrap shrink-0 ${
                    route === '/verify'
                      ? 'border-b-[var(--app-accent-text)] text-[var(--app-accent-text)] font-semibold'
                      : 'border-b-transparent hover:text-[var(--app-accent-text)] hover:border-b-[var(--app-accent-border)]'
                  }`}
                >
                  Verify
                </Link>
              </nav>

              {/* Desktop Admin Mode Toggle, Dashboard & Sign Out */}
              <div className="flex items-center gap-2 shrink-0">
                {user?.role === 'admin' && onToggleEditMode && (
                  <AdminModeSwitch
                    checked={editMode}
                    onToggle={onToggleEditMode}
                    variant="desktop"
                  />
                )}

                <Link
                  href={route === '/dashboard' ? '/' : '/dashboard'}
                  onClick={() => {
                    setHoveredGroup(null);
                    setMobileMenuOpen(false);
                  }}
                  className="px-3 xl:px-4 py-1.5 rounded-lg text-xs font-semibold btn-primary-sheen transition-all whitespace-nowrap shrink-0"
                >
                  {route === '/dashboard'
                    ? 'Public Website'
                    : user
                    ? `${user.name.split(' ')[0]} · Dashboard`
                    : 'Dashboard'}
                </Link>

              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slim Active Admin Edit Mode Banner */}
      {user?.role === 'admin' && editMode && (() => {
        const contextual = resolveContextualEditTarget(route);
        function openContextual() {
          if (!contextual || !onOpenEditModal) return;
          const k = contextual.targetKind;
          if (k === 'governance') {
            const tab: GovernanceTabKind =
              route === '/governance/regent-board'
                ? 'regent-board'
                : route === '/governance/academic-council'
                ? 'academic-council'
                : route === '/governance/finance-committee'
                ? 'finance-committee'
                : route === '/governance/academic-ordinance'
                ? 'academic-ordinance'
                : 'pust-act';
            onOpenEditModal({ kind: 'governance', tab });
          } else if (k === 'about') {
            const slug: AboutContentRecord['slug'] =
              route === '/about/history'
                ? 'history'
                : route === '/about/mission-vision'
                ? 'mission-vision'
                : route === '/about/plans'
                ? 'plans'
                : 'our-university';
            onOpenEditModal({ kind: 'about', slug });
          } else if (k === 'facility') {
            onOpenEditModal({ kind: 'facility', route });
          } else if (k === 'department') {
            onOpenEditModal({ kind: 'department', department: null });
          } else if (k === 'gallery') {
            onOpenEditModal({ kind: 'gallery', item: null });
          } else if (k === 'notice') {
            onOpenEditModal({
              kind: 'notice',
              notice: null,
              defaultCategory: contextual.noticeCategory,
            });
          } else if (k === 'admin-office') {
            onOpenEditModal({ kind: 'admin-office', officeSlug: contextual.officeSlug });
          } else if (
            k === 'hero-profile' ||
            k === 'verify-page' ||
            k === 'admissions-info' ||
            k === 'degree-programs' ||
            k === 'faculty-deans' ||
            k === 'academic-calendar' ||
            k === 'scholarships' ||
            k === 'download-forms' ||
            k === 'seminars' ||
            k === 'apa-benchmarks' ||
            k === 'journals'
          ) {
            onOpenEditModal({ kind: k });
          }
        }

        return (
          <div className="relative z-10 border-t border-amber-300/90 dark:border-amber-700/60 grad-surface-amber backdrop-blur-xs text-amber-950 dark:text-amber-100 shadow-[0_2px_10px_-4px_rgba(180,83,9,0.18)]">
            <div className="pust-container py-1.5 md:py-2 flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 md:gap-2 text-xs">
              <div className="hidden md:flex items-center gap-2 shrink-0">
                <Pencil className="w-3.5 h-3.5 text-amber-800 dark:text-amber-300 shrink-0" />
                <span className="font-semibold">Admin Edit Mode Active</span>
                <kbd className="hidden xl:inline px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-900/70 border border-amber-300 dark:border-amber-700 font-mono text-[10px] font-semibold text-amber-950 dark:text-amber-200">
                  Alt+E
                </kbd>
                <span className="hidden 2xl:inline text-amber-900 dark:text-amber-200/90">
                  — Edit sections inline or open any module from the CMS Directory.
                </span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar md:flex-wrap pb-0.5 md:pb-0">
                {onOpenCmsDirectory && (
                  <button
                    type="button"
                    onClick={onOpenCmsDirectory}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md btn-primary-sheen text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LayoutGrid className="w-3 h-3" />
                    CMS Directory
                  </button>
                )}
                {onOpenEditModal && (
                  <>
                    {contextual && (
                      <button
                        type="button"
                        onClick={openContextual}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md grad-surface-orange border text-orange-950 dark:text-orange-100 font-semibold hover:brightness-95 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        {contextual.label}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenEditModal({ kind: 'hero-profile' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md portal-surface-gradient border border-amber-400/80 dark:border-amber-700 text-amber-950 dark:text-amber-200 font-semibold hover:brightness-97 dark:hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Hero &amp; Tagline
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEditModal({ kind: 'banner' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md portal-surface-gradient border border-amber-400/80 dark:border-amber-700 text-amber-950 dark:text-amber-200 font-semibold hover:brightness-97 dark:hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Banners
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEditModal({ kind: 'notice', notice: null })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md portal-surface-gradient border border-amber-400/80 dark:border-amber-700 text-amber-950 dark:text-amber-200 font-semibold hover:brightness-97 dark:hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      New Notice
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEditModal({ kind: 'campus-building' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md portal-surface-gradient border border-amber-400/80 dark:border-amber-700 text-amber-950 dark:text-amber-200 font-semibold hover:brightness-97 dark:hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Campus Map
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenEditModal({ kind: 'footer-config' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md portal-surface-gradient border border-amber-400/80 dark:border-amber-700 text-amber-950 dark:text-amber-200 font-semibold hover:brightness-97 dark:hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Footer
                    </button>
                  </>
                )}
                {onToggleEditMode && (
                  <button
                    type="button"
                    onClick={onToggleEditMode}
                    className="px-2.5 py-1 rounded-md bg-slate-900 dark:bg-slate-800 text-white font-semibold hover:bg-slate-800 dark:hover:bg-slate-700 border border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Done Editing
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* On-Demand Expandable Mobile Search Strip (< sm) */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            id="mobile-header-search-strip"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="sm:hidden relative z-30 border-b border-[var(--app-glass-border)] nav-frosted-glass-strong px-3.5 py-2.5 overflow-visible"
          >
            <GlobalSearchBar
              variant="mobile"
              autoFocus
              onActionComplete={() => setMobileSearchOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>
      </header>

      {/* Slide-Out Off-Canvas Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="lg:hidden print:hidden">
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-[55] bg-slate-950/60 backdrop-blur-sm"
            />

            <motion.aside
              ref={drawerRef}
              id="mobile-off-canvas-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile university navigation drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36, mass: 0.9 }}
              className="fixed inset-y-0 right-0 z-[56] w-[min(88vw,340px)] h-dvh rounded-l-2xl nav-frosted-glass-strong border-l border-[var(--app-glass-border)] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drawer Institutional Header */}
              <div className="shrink-0 bg-transparent px-4 py-3 border-b border-[var(--app-glass-border)] flex items-center justify-between gap-2.5">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 min-w-0 min-h-[44px] flex-1 text-left"
                >
                  <span className="w-9 h-9 shrink-0 rounded-xl bg-[var(--app-surface-2)] border border-[var(--app-border)] flex items-center justify-center shadow-2xs">
                    <PustCrest size={22} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-serif text-[13px] font-semibold leading-tight text-[var(--app-text)] truncate text-left">
                      Pabna University of Science and Technology
                    </p>
                    <p className="text-[11px] text-[var(--app-accent-text)] font-medium leading-tight text-left mt-0.5">
                      University Directory
                    </p>
                  </div>
                </Link>
                <button
                  ref={mobileDrawerCloseRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  className="w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-2)] active:scale-95 transition-all shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Search Strip */}
              <div className="shrink-0 relative z-30 px-3.5 py-2.5 bg-transparent border-b border-[var(--app-glass-border)]">
                <GlobalSearchBar
                  variant="mobile"
                  onActionComplete={() => setMobileMenuOpen(false)}
                />
              </div>

              {/* Scrollable Navigation Sections */}
              <nav
                aria-label="Mobile navigation"
                className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-2.5 space-y-0.5 text-[13.5px]"
              >
                <div className="grid grid-cols-3 gap-1.5 pb-2.5 mb-2 border-b border-[var(--app-border)]">
                  {[
                    { label: 'Departments', href: '/academics/departments', active: pathname.startsWith('/academics/departments') },
                    { label: 'Notices', href: '/notices', active: pathname.startsWith('/notices') },
                    { label: 'Admissions', href: '/admissions', active: pathname.startsWith('/admissions') },
                  ].map((quick) => (
                    <button
                      key={quick.href}
                      type="button"
                      onClick={() => go(quick.href)}
                      className={`min-h-[40px] px-2 py-1.5 rounded-lg text-center text-xs font-semibold border transition-colors cursor-pointer truncate ${
                        quick.active
                          ? 'bg-[var(--app-accent-dim)] border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                          : 'bg-[var(--app-surface)]/80 border-[var(--app-border)] text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)]'
                      }`}
                    >
                      {quick.label}
                    </button>
                  ))}
                </div>

                <p className="px-2.5 pb-1 text-[11px] font-medium text-[var(--app-text-faint)] text-left">
                  Explore
                </p>

                {/* Home */}
                <div>
                  <div
                    className={`flex items-center justify-between gap-1 rounded-lg transition-colors ${
                      route === '/'
                        ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]'
                        : 'hover:bg-[var(--app-surface-2)]/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => go('/')}
                      className={`flex-1 min-h-[44px] text-left py-2 px-2.5 cursor-pointer ${
                        route === '/' ? 'text-[var(--app-accent-text)] font-semibold' : 'text-[var(--app-text)] font-medium'
                      }`}
                    >
                      Home
                    </button>
                    <button
                      type="button"
                      aria-label="Toggle Home sections"
                      aria-expanded={mobileExpanded === 'home'}
                      onClick={() => setMobileExpanded(mobileExpanded === 'home' ? null : 'home')}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] cursor-pointer shrink-0"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${
                          mobileExpanded === 'home' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                  {mobileExpanded === 'home' && (
                    <div className="ml-3 pl-3 my-1 border-l border-[var(--app-border)] space-y-0.5 py-0.5">
                      {HOME_SUBTOPICS.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={(e) => {
                            if (
                              !e.defaultPrevented &&
                              e.button === 0 &&
                              !e.metaKey &&
                              !e.ctrlKey &&
                              !e.shiftKey &&
                              !e.altKey
                            ) {
                              e.preventDefault();
                              go(item.href);
                            } else {
                              setMobileMenuOpen(false);
                            }
                          }}
                          className="flex items-center min-h-[44px] w-full text-left py-2 px-2.5 text-[13px] leading-snug rounded-md text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:bg-[var(--app-surface-2)]/80 transition-colors"
                        >
                          {item.fullLabel}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* All Primary Navigation Groups + Dedicated Full-Form Academic Departments */}
                {NAV_GROUPS.map((group) => {
                  const expanded = mobileExpanded === group.id;
                  const isGroupActive =
                    route === group.defaultRoute ||
                    group.items.some((item) => item.route === route) ||
                    route.startsWith(
                      `/${
                        group.id === 'academic'
                          ? 'academics'
                          : group.id === 'admission'
                          ? 'admissions'
                          : group.id
                      }`
                    );
                  const groupFullLabel = MOBILE_GROUP_FULL_LABELS[group.id] || group.label;

                  return (
                    <div key={group.id} className="space-y-0.5">
                      <div>
                        <div
                          className={`flex items-center justify-between gap-1 rounded-lg transition-colors ${
                            isGroupActive
                              ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]'
                              : 'hover:bg-[var(--app-surface-2)]/80'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => go(group.defaultRoute)}
                            className={`flex-1 min-h-[44px] text-left py-2 px-2.5 leading-snug cursor-pointer ${
                              isGroupActive
                                ? 'text-[var(--app-accent-text)] font-semibold'
                                : 'text-[var(--app-text)] font-medium'
                            }`}
                          >
                            {groupFullLabel}
                          </button>
                          <button
                            type="button"
                            aria-label={`Toggle ${groupFullLabel}`}
                            aria-expanded={expanded}
                            onClick={() => setMobileExpanded(expanded ? null : group.id)}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] cursor-pointer shrink-0"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
                            />
                          </button>
                        </div>

                        {expanded && (
                          <div className="ml-3 pl-3 my-1 border-l border-[var(--app-border)] space-y-0.5 py-0.5">
                            {group.id === 'academic' && (
                              <button
                                type="button"
                                onClick={() => go('/academics')}
                                className={`flex items-center min-h-[44px] w-full text-left py-2 px-2.5 text-[13px] leading-snug rounded-md cursor-pointer transition-colors ${
                                  pathname === '/academics'
                                    ? 'text-[var(--app-accent-text)] font-semibold bg-[var(--app-accent-dim)]'
                                    : 'text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:bg-[var(--app-surface-2)]/80'
                                }`}
                              >
                                {MOBILE_ROUTE_FULL_LABELS['/academics']}
                              </button>
                            )}

                            {group.items.map((item) => {
                              const fullLabel = MOBILE_ROUTE_FULL_LABELS[item.route] || item.label;
                              const isItemActive =
                                route === item.route ||
                                (route === '/governance/university-act' &&
                                  item.route === '/governance/pust-act');
                              return (
                                <button
                                  key={item.route}
                                  type="button"
                                  onClick={() => go(item.route)}
                                  className={`flex items-center min-h-[44px] w-full text-left py-2 px-2.5 text-[13px] leading-snug rounded-md cursor-pointer transition-colors ${
                                    isItemActive
                                      ? 'text-[var(--app-accent-text)] font-semibold bg-[var(--app-accent-dim)]'
                                      : 'text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:bg-[var(--app-surface-2)]/80'
                                  }`}
                                >
                                  {fullLabel}
                                </button>
                              );
                            })}

                            {group.id === 'academic' && departments.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setMobileExpanded('departments')}
                                className="mt-1 flex items-center justify-between gap-2 min-h-[44px] w-full text-left py-2 px-2.5 text-[13px] font-medium rounded-md text-[var(--app-accent-text)] hover:bg-[var(--app-accent-dim)]/70 transition-colors cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-2 min-w-0">
                                  <GraduationCap className="w-4 h-4 shrink-0 text-[var(--app-accent-text)]" />
                                  <span>Browse All {departments.length} Departments</span>
                                </span>
                                <ChevronRight className="w-4 h-4 shrink-0 text-[var(--app-accent-text)]" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Full-Form Academic Departments Directory right under Academic */}
                      {group.id === 'academic' && departments.length > 0 && (
                        <div>
                          <div
                            className={`flex items-center justify-between gap-1 rounded-lg transition-colors ${
                              pathname.startsWith('/academics/departments')
                                ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)]'
                                : 'hover:bg-[var(--app-surface-2)]/80'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => go('/academics/departments')}
                              className={`flex-1 min-h-[44px] text-left py-2 px-2.5 leading-snug cursor-pointer flex items-center justify-between gap-2 ${
                                pathname.startsWith('/academics/departments')
                                  ? 'text-[var(--app-accent-text)] font-semibold'
                                  : 'text-[var(--app-text)] font-medium'
                              }`}
                            >
                              <span>Departments</span>
                              <span className="font-mono text-[11px] font-medium text-[var(--app-text-faint)] tabular-nums shrink-0">
                                {departments.length}
                              </span>
                            </button>
                            <button
                              type="button"
                              aria-label="Toggle All Academic Departments by Faculty"
                              aria-expanded={mobileExpanded === 'departments'}
                              onClick={() =>
                                setMobileExpanded(
                                  mobileExpanded === 'departments' ? null : 'departments'
                                )
                              }
                              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] cursor-pointer shrink-0"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform duration-150 ${
                                  mobileExpanded === 'departments' ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          </div>

                          {mobileExpanded === 'departments' && (
                            <div className="ml-3 pl-3 my-1 border-l border-[var(--app-border)] space-y-2.5 py-1">
                              {groupedDepartments.map((facultyGroup) => (
                                <div key={facultyGroup.faculty} className="space-y-0.5">
                                  <p className="px-2 pt-1 pb-0.5 text-[11px] font-semibold text-[var(--app-accent-text)] text-left">
                                    {facultyGroup.faculty}
                                  </p>
                                  {facultyGroup.items.map((dept) => {
                                    const deptHref = `/academics/departments/${encodeURIComponent(
                                      dept.code.toLowerCase()
                                    )}`;
                                    const isDeptActive =
                                      pathname.toLowerCase() === deptHref.toLowerCase();
                                    return (
                                      <button
                                        key={dept.id}
                                        type="button"
                                        onClick={() => go(deptHref)}
                                        className={`flex items-start justify-between gap-2 min-h-[44px] w-full text-left py-2 px-2.5 text-[13px] leading-snug rounded-md cursor-pointer transition-colors ${
                                          isDeptActive
                                            ? 'text-[var(--app-accent-text)] font-semibold bg-[var(--app-accent-dim)]'
                                            : 'text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] hover:bg-[var(--app-surface-2)]/80'
                                        }`}
                                      >
                                        <span className="min-w-0 text-left">
                                          Department of {dept.name}
                                        </span>
                                        <span className="font-mono text-[10.5px] text-[var(--app-text-faint)] shrink-0 mt-0.5 tabular-nums">
                                          {dept.code}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="pt-2.5 mt-2 border-t border-[var(--app-border)] space-y-0.5">
                  <p className="px-2.5 pb-1 text-[11px] font-medium text-[var(--app-text-faint)] text-left">
                    Quick Access
                  </p>
                  <button
                    type="button"
                    onClick={() => go('/verify')}
                    className={`w-full min-h-[44px] text-left py-2 px-2.5 rounded-lg leading-snug cursor-pointer transition-colors ${
                      route === '/verify'
                        ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)] font-semibold'
                        : 'text-[var(--app-text)] font-medium hover:bg-[var(--app-surface-2)]/80'
                    }`}
                  >
                    Document Verification
                  </button>
                  <button
                    type="button"
                    onClick={() => go('/gallery')}
                    className={`w-full min-h-[44px] text-left py-2 px-2.5 rounded-lg leading-snug cursor-pointer transition-colors ${
                      route === '/gallery'
                        ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)] font-semibold'
                        : 'text-[var(--app-text)] font-medium hover:bg-[var(--app-surface-2)]/80'
                    }`}
                  >
                    News &amp; Events Gallery
                  </button>
                </div>
              </nav>

              {/* Drawer Pinned Footer Actions */}
              <div className="shrink-0 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-transparent border-t border-[var(--app-glass-border)] space-y-2">
                <ThemeSwitcher variant="drawer" />
                {user?.role === 'admin' && (
                  <div className="flex items-center gap-2">
                    {onToggleEditMode && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={editMode}
                        onClick={onToggleEditMode}
                        className={`flex-1 min-h-[44px] inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          editMode
                            ? 'bg-[var(--app-warning-bg)] border-[var(--app-warning-border)] text-[var(--app-warning-text)]'
                            : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-text)] hover:border-[var(--app-border-strong)]'
                        }`}
                      >
                        <span>Admin Mode</span>
                        <span
                          aria-hidden="true"
                          className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                            editMode ? 'bg-slate-950' : 'bg-[var(--app-surface-2)] border border-[var(--app-border-strong)]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 rounded-full transition-transform duration-150 ${
                              editMode ? 'translate-x-3 bg-amber-300' : 'translate-x-0 bg-[var(--app-text-muted)]'
                            }`}
                          />
                        </span>
                      </button>
                    )}
                    {onOpenCmsDirectory && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onOpenCmsDirectory();
                        }}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-all cursor-pointer shrink-0"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        CMS
                      </button>
                    )}
                  </div>
                )}
                <PwaInstallButton variant="drawer" />
                {user && onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:text-[var(--app-danger-text)] hover:border-[var(--app-danger-border)] hover:bg-[var(--app-danger-bg)] active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span>Sign out{user.name ? ` · ${user.name.split(' ')[0]}` : ''}</span>
                  </button>
                )}

                <Link
                  href={route === '/dashboard' ? '/' : '/dashboard'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-[13px] font-semibold btn-primary-sheen active:scale-[0.99] transition-all"
                >
                  {route === '/dashboard'
                    ? 'Public Website'
                    : user
                    ? `${user.name.split(' ')[0]} · Dashboard`
                    : 'Digital Campus Dashboard'}
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
