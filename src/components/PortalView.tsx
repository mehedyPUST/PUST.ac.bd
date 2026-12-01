'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  Home,
  Landmark,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { APP_THEMES } from '../lib/theme';
import { getAvailableRoleContexts } from '../lib/roleContext';
import { pustApi } from '../lib/api';
import { AdminModeSwitch } from './AdminModeSwitch';
import { DASHBOARD_MOBILE_LAUNCHER_EVENT } from './MobileBottomNav';
import { PustCrest } from './PustCrest';
import { usePust } from './PustContext';
import { ThemeSwitcher } from './ThemeSwitcher';
import { AdminAuditLogPanel } from './portal/AdminAuditLogPanel';
import { AdminCmsPanel } from './portal/AdminCmsPanel';
import { AdminUserDirectoryPanel } from './portal/AdminUserDirectoryPanel';
import { ApprovalDashboardPanel } from './portal/ApprovalDashboardPanel';
import { CertificatePanel } from './portal/CertificatePanel';
import {
  DepartmentPeoplePanel,
  type DepartmentPeopleSection,
} from './portal/DepartmentPeoplePanel';
import { DigitalDocumentModal, type DigitalDocumentData } from './portal/DigitalDocumentModal';
import { ExamPanel } from './portal/ExamPanel';
import { HallPanel } from './portal/HallPanel';
import { LibraryPanel } from './portal/LibraryPanel';
import { MobileDashboardLauncher } from './portal/MobileDashboardLauncher';
import { OfficeFlowPanel } from './portal/OfficeFlowPanel';
import { PortalAuthGateway } from './portal/PortalAuthGateway';
import { PortalOverviewPanel } from './portal/PortalOverviewPanel';
import { PortalProfilePanel } from './portal/PortalProfilePanel';
import { PortalStudentLedgerPanel } from './portal/PortalStudentLedgerPanel';
import { RoleSwitcherControl } from './portal/RoleSwitcherControl';
import { StudentDashboardSection } from './portal/StudentDashboardSection';
import { TeacherProfilePanel } from './portal/TeacherProfilePanel';
import {
  getActiveRoleTabs,
  ROLE_LABELS,
  VALID_PORTAL_TABS,
  type PortalTab,
  type PortalTabItem,
} from './portal/portalMeta';
import { PORTAL_ROLE } from './portal/portalTheme';
import type {
  AboutContentRecord,
  AuthUser,
  BannerSlideRecord,
  BookmarkRecord,
  BootstrapStatus,
  DepartmentRecord,
  GalleryItemRecord,
  NoticeRecord,
  PaymentReceiptRecord,
  StudentRecord,
  ViceChancellorRecord,
} from '../types/pust';

interface PortalViewProps {
  user: AuthUser | null;
  departments: DepartmentRecord[];
  bookmarks: BookmarkRecord[];
  bootstrapStatus: BootstrapStatus;
  aboutSections: AboutContentRecord[];
  vcProfiles: ViceChancellorRecord[];
  galleryItems: GalleryItemRecord[];
  bannerSlides?: BannerSlideRecord[];
  notices?: NoticeRecord[];
  onUserChange: (user: AuthUser | null) => void;
  onBookmarksChange: () => Promise<void>;
  onNoticesChange: () => Promise<void>;
  onCmsChange: () => Promise<void>;
  onBackToSite: () => void;
}

const CAMPUS_GROUP_TABS = new Set<PortalTab>([
  'overview',
  'student-dashboard',
  'exams',
  'library',
  'halls',
  'certificates',
]);

const WORKFLOW_GROUP_TABS = new Set<PortalTab>([
  'students',
  'approvals',
  'workflow',
]);

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Prof\.|Dr\.|Md\.|Mr\.|Ms\.)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PortalView({
  user,
  departments,
  bookmarks,
  bootstrapStatus,
  aboutSections,
  vcProfiles,
  galleryItems,
  bannerSlides = [],
  notices = [],
  onUserChange,
  onBookmarksChange,
  onNoticesChange,
  onCmsChange,
  onBackToSite,
}: PortalViewProps) {
  const {
    navigateTo,
    setActiveNotice,
    editMode,
    toggleEditMode,
    openCmsDirectory,
    loadStudentDashboard,
    profile,
    theme,
    setTheme,
  } = usePust();

  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [roleSwitchError, setRoleSwitchError] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [refreshingWorkspace, setRefreshingWorkspace] = useState(false);

  const shouldReduceMotion = useReducedMotion();
  const workspaceTopRef = useRef<HTMLElement>(null);
  const navRailRef = useRef<HTMLElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const notificationsButtonRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerCloseRef = useRef<HTMLButtonElement>(null);
  const wasMobileMenuOpenRef = useRef(false);
  const tabButtonRefs = useRef<Partial<Record<PortalTab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (!notificationsOpen) return;
    function handleOutside(e: MouseEvent) {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setNotificationsOpen(false);
        notificationsButtonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    if (mobileMenuOpen) {
      wasMobileMenuOpenRef.current = true;
      const frame = window.requestAnimationFrame(() => {
        mobileDrawerCloseRef.current?.focus();
      });
      function handleDrawerEsc(e: KeyboardEvent) {
        if (e.key === 'Escape') {
          setMobileMenuOpen(false);
        }
      }
      document.addEventListener('keydown', handleDrawerEsc);
      return () => {
        window.cancelAnimationFrame(frame);
        document.removeEventListener('keydown', handleDrawerEsc);
      };
    } else if (wasMobileMenuOpenRef.current) {
      wasMobileMenuOpenRef.current = false;
      mobileDrawerTriggerRef.current?.focus();
    }
  }, [mobileMenuOpen]);

  // Combinable Student Database & Receipts State
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [receipts, setReceipts] = useState<PaymentReceiptRecord[]>([]);
  const [activeDoc, setActiveDoc] = useState<DigitalDocumentData | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [stuDeptFilter, setStuDeptFilter] = useState('ALL');
  const [stuSessionFilter, setStuSessionFilter] = useState('ALL');
  const [stuSearch, setStuSearch] = useState('');

  const loadStudents = useCallback(async () => {
    if (!user) return;
    setLoadingStudents(true);
    try {
      const effectiveDept =
        user.role === 'chairman' || user.role === 'teacher'
          ? user.departmentCode
          : stuDeptFilter;
      const [res, rcptRes] = await Promise.all([
        pustApi.getStudents({
          department: effectiveDept,
          session: stuSessionFilter,
          search: stuSearch,
        }),
        user.role === 'student' || user.role === 'admin'
          ? pustApi.getPaymentReceipts().catch(() => ({ receipts: [] }))
          : Promise.resolve({ receipts: [] }),
      ]);
      setStudents(res.students);
      setReceipts(rcptRes.receipts);
    } catch {
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, [user, stuDeptFilter, stuSessionFilter, stuSearch]);

  const searchParams = useSearchParams();
  const requestedTabParam = searchParams.get('tab') as PortalTab | null;
  const requestedActionParam = searchParams.get('action');
  const requestedSectionParam = searchParams.get('section');
  const [pendingDirectoryAction, setPendingDirectoryAction] = useState<
    'create-admin' | 'create-officer' | null
  >(null);
  const [pendingDirectorySection, setPendingDirectorySection] = useState<
    'accounts' | 'existing-profiles' | 'faculty-requests' | DepartmentPeopleSection | null
  >(null);
  const [pendingFacultyRequestCount, setPendingFacultyRequestCount] = useState(0);

  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;
  const userMustChangePassword = Boolean(user?.mustChangePassword);
  const [mobileShowLauncher, setMobileShowLauncher] = useState<boolean>(
    () => !requestedTabParam && !userMustChangePassword
  );

  useEffect(() => {
    function handleOpenMobileLauncher() {
      setMobileMenuOpen(false);
      setNotificationsOpen(false);
      setMobileShowLauncher(true);
      if (typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      url.searchParams.delete('action');
      url.searchParams.delete('section');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
    window.addEventListener(DASHBOARD_MOBILE_LAUNCHER_EVENT, handleOpenMobileLauncher);
    return () => {
      window.removeEventListener(DASHBOARD_MOBILE_LAUNCHER_EVENT, handleOpenMobileLauncher);
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
    if (userMustChangePassword) {
      setActiveTab('profile');
      setMobileShowLauncher(false);
      return;
    }
    if (requestedTabParam && VALID_PORTAL_TABS.includes(requestedTabParam)) {
      setActiveTab(requestedTabParam);
      setMobileShowLauncher(false);
    } else if (!requestedTabParam) {
      setActiveTab((curr) => (curr === 'overview' ? curr : curr));
    }
    if (
      userRole === 'admin' &&
      (requestedActionParam === 'create-admin' || requestedActionParam === 'create-officer')
    ) {
      setPendingDirectoryAction(requestedActionParam);
    }
    if (
      userRole === 'admin' &&
      (requestedSectionParam === 'accounts' ||
        requestedSectionParam === 'existing-profiles' ||
        requestedSectionParam === 'faculty-requests')
    ) {
      setPendingDirectorySection(requestedSectionParam);
    } else if (
      userRole === 'chairman' &&
      (requestedSectionParam === 'teachers' ||
        requestedSectionParam === 'existing-profiles' ||
        requestedSectionParam === 'faculty-requests' ||
        requestedSectionParam === 'students' ||
        requestedSectionParam === 'activity')
    ) {
      setPendingDirectorySection(requestedSectionParam);
    }
  }, [
    userId,
    userRole,
    userMustChangePassword,
    requestedTabParam,
    requestedActionParam,
    requestedSectionParam,
  ]);

  useEffect(() => {
    if (!user || (user.role !== 'admin' && user.role !== 'chairman')) {
      setPendingFacultyRequestCount(0);
      return;
    }
    let cancelled = false;
    pustApi
      .getAdminFacultyProfileRequests()
      .then((res) => {
        if (!cancelled) {
          setPendingFacultyRequestCount(
            res.requests.filter((r) => r.status === 'pending').length
          );
        }
      })
      .catch(() => {
        if (!cancelled) setPendingFacultyRequestCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'chairman' || user.role === 'teacher') {
      setStuDeptFilter(user.departmentCode);
    } else {
      setStuDeptFilter('ALL');
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadStudents();
    }
  }, [user, loadStudents]);

  const targetedNotifications = useMemo(() => {
    if (!user) return [];
    return notices
      .filter((n) => {
        if (['admin', 'registrar', 'vc'].includes(user.role)) return true;
        if (n.boardScope === 'central') return true;
        if (n.departmentCode === user.departmentCode) {
          if (!n.targetSession || !user.session) return true;
          return n.targetSession === user.session;
        }
        return false;
      })
      .slice(0, 6);
  }, [notices, user]);

  const selectTab = useCallback(
    (
      nextTab: PortalTab,
      options?: { scrollToTop?: boolean; keepMobileLauncher?: boolean }
    ) => {
      const effectiveTab: PortalTab =
        user?.mustChangePassword && nextTab !== 'profile' ? 'profile' : nextTab;
      setActiveTab(effectiveTab);
      setMobileMenuOpen(false);
      if (!options?.keepMobileLauncher) {
        setMobileShowLauncher(false);
      }
      if (typeof window === 'undefined') return;

      const url = new URL(window.location.href);
      if (effectiveTab === 'overview') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', effectiveTab);
      }
      url.searchParams.delete('action');
      url.searchParams.delete('section');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);

      const shouldScroll = options?.scrollToTop ?? true;
      if (shouldScroll) {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const rawTop = workspaceTopRef.current
          ? workspaceTopRef.current.getBoundingClientRect().top + window.scrollY - 24
          : 0;
        const targetY = rawTop <= 40 ? 0 : rawTop;
        if (Math.abs(window.scrollY - targetY) > 12 && window.scrollY > targetY) {
          window.scrollTo({ top: targetY, behavior: reduced ? 'auto' : 'smooth' });
        }
      }
    },
    [user?.mustChangePassword]
  );

  const returnToMobileLauncher = useCallback(() => {
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
    setMobileShowLauncher(true);
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('tab');
    url.searchParams.delete('action');
    url.searchParams.delete('section');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }, []);

  const ensureActiveSidebarLinkVisible = useCallback(() => {
    if (typeof window === 'undefined') return;
    const navEl = navRailRef.current;
    const btnEl = tabButtonRefs.current[activeTab];
    if (!navEl || !btnEl) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    const isDesktopColumn = window.matchMedia('(min-width: 1024px)').matches;
    if (!isDesktopColumn || navEl.scrollHeight <= navEl.clientHeight + 2) return;

    const navBox = navEl.getBoundingClientRect();
    const elBox = btnEl.getBoundingClientRect();
    const elTop = elBox.top - navBox.top + navEl.scrollTop;
    const elBottom = elTop + btnEl.offsetHeight;
    if (elTop < navEl.scrollTop) {
      navEl.scrollTo({ top: Math.max(0, elTop - 8), behavior });
    } else if (elBottom > navEl.scrollTop + navEl.clientHeight) {
      navEl.scrollTo({ top: elBottom - navEl.clientHeight + 8, behavior });
    }
  }, [activeTab]);

  useEffect(() => {
    if (!user) return;
    const id = window.requestAnimationFrame(() => {
      ensureActiveSidebarLinkVisible();
    });
    return () => window.cancelAnimationFrame(id);
  }, [user, activeTab, ensureActiveSidebarLinkVisible]);

  const roleContexts = useMemo(() => (user ? getAvailableRoleContexts(user) : []), [user]);
  const activeRoleKey = user?.activeRoleKey || 'primary';

  async function handleAuthenticated(authedUser: AuthUser) {
    setLogoutError(null);
    setRoleSwitchError(null);
    setMobileShowLauncher(!authedUser.mustChangePassword && !requestedTabParam);
    onUserChange(authedUser);
    await Promise.all([onBookmarksChange(), onNoticesChange(), onCmsChange()]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }

  async function handleLogout() {
    try {
      await pustApi.logout();
      setRoleSwitchError(null);
      setMobileMenuOpen(false);
      onUserChange(null);
      await Promise.all([onNoticesChange(), onCmsChange()]);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      }
    } catch (err) {
      setLogoutError(err instanceof Error ? err.message : 'Unable to sign out cleanly.');
    }
  }

  async function handleRefreshWorkspace() {
    if (!user || refreshingWorkspace) return;
    setRefreshingWorkspace(true);
    try {
      await Promise.all([
        loadStudents(),
        onNoticesChange(),
        onBookmarksChange(),
        user.role === 'student' ? loadStudentDashboard() : Promise.resolve(),
      ]);
    } finally {
      setRefreshingWorkspace(false);
    }
  }

  async function handleSwitchRole(roleKey: string) {
    if (!user || switchingRole || roleKey === activeRoleKey) return;
    setRoleSwitchError(null);
    setSwitchingRole(true);
    try {
      const res = await pustApi.switchRole(roleKey);
      const nextUser = res.user;
      setPendingDirectoryAction(null);
      setPendingDirectorySection(null);
      onUserChange(nextUser);
      const nextTabs = getActiveRoleTabs(
        nextUser.role,
        nextUser.departmentCode,
        nextUser.hallAffiliation
      );
      const nextTab: PortalTab = nextUser.mustChangePassword
        ? 'profile'
        : nextTabs.some((t) => t.id === activeTab)
        ? activeTab
        : 'overview';
      selectTab(nextTab, {
        scrollToTop: false,
        keepMobileLauncher: !nextUser.mustChangePassword && mobileShowLauncher,
      });
      await onNoticesChange();
    } catch (err) {
      setRoleSwitchError(
        err instanceof Error ? err.message : 'Unable to switch active dashboard role.'
      );
    } finally {
      setSwitchingRole(false);
    }
  }

  function openReceiptModal(rcpt: PaymentReceiptRecord) {
    setActiveDoc({
      kind: 'receipt',
      serialCode: rcpt.receiptNo,
      title: 'Official Digital Payment Receipt',
      subtitle: `${rcpt.title} — PUST Treasury & Finance Ledger`,
      holderName: rcpt.studentName,
      academicId: rcpt.academicId,
      departmentCode: rcpt.departmentCode,
      issuedAt: rcpt.paidAt,
      issuedBy: `${rcpt.gatewayName} / PUST Finance`,
      statusLabel: rcpt.status,
      rows: [
        { label: 'Receipt Reference', value: rcpt.receiptNo },
        { label: 'Gateway Transaction ID', value: rcpt.transactionId },
        { label: 'Payment Channel', value: `${rcpt.gatewayName} (${rcpt.accountMask || 'Digital'})` },
        { label: 'Amount Settled', value: `BDT ${rcpt.amountBdt.toLocaleString('en-US')}` },
        { label: 'Target Record ID', value: rcpt.targetId },
      ],
      footerNote:
        'Computer-generated digital fee receipt verifiable on the PUST Public Verification Registry.',
    });
  }

  if (!user) {
    return (
      <section
        className={`portal-shell flex-1 w-full pb-12 ${PORTAL_ROLE.canvas}`}
      >
        <PortalAuthGateway
          departments={departments}
          bootstrapStatus={bootstrapStatus}
          initialAuthError={logoutError}
          requestedTab={requestedTabParam}
          onAuthenticated={handleAuthenticated}
          onNavigateVerify={() => navigateTo('/verify')}
          onBackToSite={onBackToSite}
        />
      </section>
    );
  }

  const mustChangePassword = Boolean(user.mustChangePassword);
  const portalTabs = getActiveRoleTabs(
    user.role,
    user.departmentCode,
    user.hallAffiliation
  );
  const resolvedTab: PortalTab = mustChangePassword
    ? 'profile'
    : portalTabs.some((t) => t.id === activeTab)
    ? activeTab
    : portalTabs[0].id;
  const activeTabMeta = portalTabs.find((t) => t.id === resolvedTab) || portalTabs[0];
  const studentSelf = user.role === 'student' ? students[0] ?? null : null;
  const isPortalChairman = user.role === 'chairman';
  const isPortalAdmin = user.role === 'admin';

  const campusGroupTabs = portalTabs.filter((t) => CAMPUS_GROUP_TABS.has(t.id));
  const workflowGroupTabs = portalTabs.filter((t) => WORKFLOW_GROUP_TABS.has(t.id));
  const adminGroupTabs = portalTabs.filter(
    (t) => !CAMPUS_GROUP_TABS.has(t.id) && !WORKFLOW_GROUP_TABS.has(t.id)
  );
  const adminGroupTitle =
    user.role === 'admin' || user.role === 'chairman'
      ? 'Administration'
      : 'Account & Governance';

  function getTabCountBadge(tabId: PortalTab): number | null {
    if (
      (tabId === 'users' || tabId === 'approvals') &&
      (user?.role === 'admin' || user?.role === 'chairman') &&
      pendingFacultyRequestCount > 0
    ) {
      return pendingFacultyRequestCount;
    }
    return null;
  }

  function renderNavGroup(
    title: string,
    items: PortalTabItem[],
    collapsed: boolean,
    withTopDivider = false
  ) {
    if (items.length === 0) return null;
    return (
      <div
        className={`space-y-0.5 ${
          withTopDivider
            ? collapsed
              ? 'pt-2.5 border-t border-[var(--color-border-default)]/75'
              : 'pt-3 border-t border-[var(--color-border-default)]/75'
            : ''
        }`}
      >
        {!collapsed && (
          <motion.p
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
            className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-left text-[var(--app-text-faint)] whitespace-nowrap"
          >
            {title}
          </motion.p>
        )}
        {items.map((tab) => {
          const Icon = tab.icon;
          const isActive = resolvedTab === tab.id;
          const isLocked = mustChangePassword && tab.id !== 'profile';
          const countBadge = getTabCountBadge(tab.id);
          return (
            <button
              key={tab.id}
              ref={(el) => {
                if (!collapsed) tabButtonRefs.current[tab.id] = el;
              }}
              type="button"
              disabled={isLocked}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? tab.label : undefined}
              onClick={() => selectTab(tab.id)}
              className={`group relative w-full flex items-center rounded-xl text-[13px] transition-colors text-left ${
                collapsed
                  ? 'justify-center h-10 px-0'
                  : 'gap-2.5 min-h-[44px] lg:min-h-[38px] px-2.5 py-1.5'
              } ${
                isActive
                  ? `${PORTAL_ROLE.navItemActive} border border-[var(--app-accent-border)]/70 font-semibold cursor-pointer`
                  : isLocked
                  ? `${PORTAL_ROLE.navItem} border border-transparent opacity-50 cursor-not-allowed`
                  : `${PORTAL_ROLE.navItem} border border-transparent font-medium cursor-pointer`
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  isActive
                    ? 'text-[var(--app-accent-text)]'
                    : 'text-[var(--app-text-muted)] group-hover:text-[var(--app-text)]'
                }`}
                strokeWidth={isActive ? 2.15 : 1.8}
              />
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="min-w-0 flex-1 flex items-center justify-between gap-1.5"
                >
                  <span className="truncate">{tab.label}</span>
                  {countBadge !== null && !isLocked && (
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--app-highlight)] shrink-0">
                      {countBadge}
                    </span>
                  )}
                  {countBadge === null && tab.sourceBadge && !isLocked && (
                    <span className="shrink-0 font-mono text-[10px] font-medium text-[var(--app-text-faint)]">
                      {tab.sourceBadge}
                    </span>
                  )}
                  {isLocked && <Lock className="w-3 h-3 shrink-0" />}
                </motion.span>
              )}
              {collapsed && countBadge !== null && !isLocked && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[var(--app-highlight)]"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  function renderSidebarFooter(collapsed: boolean) {
    if (!user) return null;
    const currentThemeIdx = APP_THEMES.findIndex((t) => t.id === theme);
    const nextTheme = APP_THEMES[(currentThemeIdx + 1) % APP_THEMES.length];
    const ActiveThemeIcon =
      theme === 'basic' ? Landmark : theme === 'dark' ? Moon : Sun;
    const currentThemeMeta = APP_THEMES[Math.max(0, currentThemeIdx)];

    return (
      <div
        className={`shrink-0 border-t border-[var(--color-border-default)] bg-transparent ${
          collapsed ? 'p-2 space-y-2' : 'p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pb-3 space-y-2.5'
        }`}
      >
        {/* User Identity Card */}
        <div
          className={`flex items-center gap-2.5 ${
            collapsed
              ? 'justify-center py-1'
              : 'rounded-xl border border-[var(--color-border-default)] bg-[var(--color-surface-subtle)]/45 px-2.5 py-2'
          }`}
        >
          <span
            title={`${user.name} (${ROLE_LABELS[user.role]})`}
            className="w-8 h-8 rounded-full bg-[var(--app-accent)] text-[var(--app-accent-ink)] font-semibold text-xs flex items-center justify-center shrink-0"
          >
            {getInitials(user.name)}
          </span>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
              className="min-w-0 flex-1"
            >
              <p className={`text-[12.5px] font-semibold truncate text-left ${PORTAL_ROLE.heading}`}>
                {user.name}
              </p>
              <p className={`text-[11px] font-mono truncate text-left tabular-nums ${PORTAL_ROLE.secondary}`}>
                {ROLE_LABELS[user.role]} · {user.academicId}
              </p>
            </motion.div>
          )}
        </div>

        {!collapsed && roleContexts.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
          >
            <RoleSwitcherControl
              variant="sidebar"
              contexts={roleContexts}
              activeKey={activeRoleKey}
              switching={switchingRole}
              disabled={mustChangePassword}
              onSwitch={handleSwitchRole}
            />
          </motion.div>
        )}

        {/* Theme Switcher */}
        {collapsed ? (
          <button
            type="button"
            title={`Theme: ${currentThemeMeta.label} (click for ${nextTheme.label})`}
            aria-label={`Current theme ${currentThemeMeta.label}, switch to ${nextTheme.label}`}
            onClick={() => setTheme(nextTheme.id)}
            className="w-full h-9 rounded-xl flex items-center justify-center text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] border border-[var(--color-border-default)] transition-colors cursor-pointer"
          >
            <ActiveThemeIcon className="w-4 h-4 shrink-0" />
          </button>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
          >
            <ThemeSwitcher variant="drawer" />
          </motion.div>
        )}

        {/* Outlined Sign Out Control */}
        <button
          type="button"
          title={collapsed ? 'Sign Out' : undefined}
          onClick={handleLogout}
          className={`w-full min-h-[44px] lg:min-h-0 h-11 lg:h-9 flex items-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap ${PORTAL_ROLE.btnSignout} ${
            collapsed ? 'justify-center px-0' : 'px-3'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    );
  }

  return (
    <section
      ref={workspaceTopRef}
      className={`portal-shell flex-1 w-full transition-colors ${PORTAL_ROLE.canvas}`}
    >
      <div
        className={`pust-portal-container min-h-dvh p-0 lg:px-3 lg:pb-3 lg:pt-0 flex flex-col lg:grid lg:grid-rows-[84px_minmax(0,1fr)] lg:gap-x-3 lg:gap-y-0 transition-[grid-template-columns] duration-200 ease-out ${
          sidebarCollapsed
            ? 'lg:grid-cols-[76px_minmax(0,1fr)]'
            : 'lg:grid-cols-[252px_minmax(0,1fr)]'
        }`}
      >
        {/* GRID 1 (Desktop Top-Left): Sticky Floating Brand Cell */}
        <div className="hidden lg:block lg:sticky lg:top-0 lg:z-30 lg:self-start lg:py-3 lg:bg-transparent lg:before:content-[''] lg:before:absolute lg:before:inset-x-0 lg:before:top-0 lg:before:h-10 lg:before:bg-[var(--app-bg)] lg:before:pointer-events-none">
          <div
            data-portal-grid="user-dashboard"
            className={`relative z-10 flex h-[60px] rounded-2xl items-center overflow-hidden ${PORTAL_ROLE.bentoCard} ${
              sidebarCollapsed ? 'justify-center px-2' : 'gap-2.5 px-4'
            }`}
          >
            <div
              title={sidebarCollapsed ? 'PUST Dashboard' : undefined}
              className="w-8 h-8 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-default)]/80 flex items-center justify-center shrink-0"
            >
              <PustCrest size={21} />
            </div>
            {!sidebarCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
                className="min-w-0"
              >
                <p className={`text-[14px] font-bold tracking-tight leading-tight truncate text-left ${PORTAL_ROLE.heading}`}>
                  PUST
                </p>
                <p className="text-[11px] font-medium leading-tight truncate text-left text-[var(--app-accent-text)]">
                  Dashboard
                </p>
              </motion.div>
            )}
          </div>
        </div>

        {/* GRID 2 (Top-Right): Sticky Floating Header Cell */}
        <div className="sticky top-0 z-30 min-w-0 border-b border-[var(--app-glass-border)] nav-frosted-glass lg:self-start lg:py-3 lg:border-0 lg:bg-transparent lg:shadow-none lg:[backdrop-filter:none] lg:[-webkit-backdrop-filter:none] lg:before:content-[''] lg:before:absolute lg:before:inset-x-0 lg:before:top-0 lg:before:h-10 lg:before:bg-[var(--app-bg)] lg:before:pointer-events-none">
          <header
            data-portal-grid="university-name"
            className={`relative z-10 px-2.5 sm:px-5 min-h-[48px] h-12 lg:h-[60px] flex items-center justify-between gap-2 bg-transparent lg:rounded-2xl ${PORTAL_ROLE.bentoMain} lg:bg-[var(--color-surface-raised)]`}
          >
            {/* Left: Mobile Launcher / Back Trigger + Animated Breadcrumb */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
              {mobileShowLauncher ? (
                <div className="lg:hidden flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-default)]/80 flex items-center justify-center shrink-0">
                    <PustCrest size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-[13px] font-bold tracking-tight truncate leading-tight text-left ${PORTAL_ROLE.heading}`}>
                      PUST Dashboard
                    </p>
                    <p className={`text-[10.5px] font-medium truncate leading-tight text-left ${PORTAL_ROLE.secondary}`}>
                      {ROLE_LABELS[user.role]}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="lg:hidden flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={returnToMobileLauncher}
                    aria-label="Back to dashboard apps"
                    className={`min-w-[44px] min-h-[44px] h-11 w-11 min-[400px]:w-auto min-[400px]:px-2.5 inline-flex items-center justify-center gap-1 rounded-xl text-xs font-semibold cursor-pointer shrink-0 active:scale-95 transition-transform ${PORTAL_ROLE.chromeBtn}`}
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                    <span className="hidden min-[400px]:inline">Apps</span>
                  </button>
                  <button
                    ref={mobileDrawerTriggerRef}
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label="Open dashboard navigation menu"
                    aria-expanded={mobileMenuOpen}
                    aria-controls="portal-mobile-drawer"
                    className={`min-w-[44px] min-h-[44px] h-11 w-11 inline-flex items-center justify-center rounded-xl cursor-pointer shrink-0 ${PORTAL_ROLE.chromeBtn}`}
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                </div>
              )}

              <nav
                aria-label="Dashboard breadcrumb"
                className={`${mobileShowLauncher ? 'hidden lg:flex' : 'flex'} items-center gap-2 text-sm min-w-0`}
              >
                <span className={`font-medium hidden sm:inline whitespace-nowrap ${PORTAL_ROLE.secondary}`}>
                  PUST
                </span>
                <span aria-hidden="true" className={`${PORTAL_ROLE.secondary} opacity-45 hidden sm:inline`}>
                  /
                </span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeTabMeta.label}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, y: -3 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className={`font-semibold truncate text-[13px] sm:text-sm ${PORTAL_ROLE.heading}`}
                  >
                    {activeTabMeta.label}
                  </motion.span>
                </AnimatePresence>
                <span
                  aria-hidden="true"
                  className={`hidden xl:inline text-xs ${PORTAL_ROLE.secondary} opacity-50`}
                >
                  ·
                </span>
                <span className={`hidden xl:inline text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  {ROLE_LABELS[user.role]} · {user.officeCode || user.departmentCode}
                </span>
              </nav>
            </div>

            {/* Right: Utility Action Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onBackToSite}
                aria-label="Return to university homepage"
                title="Home"
                className={`hidden sm:inline-flex h-9 w-auto px-3 items-center justify-center gap-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
              >
                <Home className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary}`} />
                <span>Home</span>
              </button>

              {roleContexts.length > 1 && (
                <RoleSwitcherControl
                  variant="header"
                  contexts={roleContexts}
                  activeKey={activeRoleKey}
                  switching={switchingRole}
                  disabled={mustChangePassword}
                  onSwitch={handleSwitchRole}
                />
              )}

              {/* Notifications Popover */}
              <div ref={notificationsRef} className="relative">
                <button
                  ref={notificationsButtonRef}
                  type="button"
                  onClick={() => setNotificationsOpen((v) => !v)}
                  aria-label="Toggle targeted circulars"
                  aria-expanded={notificationsOpen}
                  aria-controls="portal-notifications-popover"
                  className={`relative min-w-[44px] min-h-[44px] w-11 h-11 sm:min-w-0 sm:min-h-0 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-xl active:scale-95 transition-transform cursor-pointer shrink-0 ${PORTAL_ROLE.chromeBtn}`}
                >
                  <Bell className="w-4 h-4" />
                  {targetedNotifications.length > 0 && (
                    <span className={`absolute top-1 right-1 sm:-top-1 sm:-right-1 min-w-[16px] h-4 px-1 rounded-full font-mono text-[10px] font-bold flex items-center justify-center tabular-nums ${PORTAL_ROLE.badgeUrgent}`}>
                      {targetedNotifications.length}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div
                    id="portal-notifications-popover"
                    role="dialog"
                    aria-label="Targeted circulars"
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl nav-frosted-glass-strong border border-[var(--app-glass-border)] shadow-xl z-40 overflow-hidden"
                  >
                    <div className={`px-4 py-3 border-b ${PORTAL_ROLE.dividerSubtle} flex items-center justify-between`}>
                      <p className={`text-xs font-bold ${PORTAL_ROLE.heading}`}>
                        Targeted Circulars
                      </p>
                      <span className={`font-mono text-xs font-semibold tabular-nums ${PORTAL_ROLE.secondary}`}>
                        {targetedNotifications.length} items
                      </span>
                    </div>
                    {targetedNotifications.length === 0 ? (
                      <p className={`p-4 text-xs ${PORTAL_ROLE.secondary}`}>
                        No recent circulars targeted to your unit.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--color-border-default)] max-h-72 overflow-y-auto scrollbar-subtle">
                        {targetedNotifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotificationsOpen(false);
                              setActiveNotice(n);
                            }}
                            className={`w-full text-left px-4 py-2.5 cursor-pointer space-y-0.5 ${PORTAL_ROLE.row}`}
                          >
                            <p className={`text-xs font-semibold line-clamp-1 ${PORTAL_ROLE.heading}`}>
                              {n.title}
                            </p>
                            <p className={`font-mono text-[10px] tabular-nums ${PORTAL_ROLE.secondary}`}>
                              {n.publishedAt} · {n.departmentCode}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className={`px-3 py-2 border-t ${PORTAL_ROLE.dividerSubtle}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          navigateTo('/notices');
                        }}
                        className="w-full min-h-[36px] inline-flex items-center justify-between px-2 rounded-lg text-xs font-semibold text-[var(--app-accent-text)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
                      >
                        <span>All University Notices</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {user.role === 'admin' ? (
                <>
                  <div className="hidden xl:block">
                    <AdminModeSwitch
                      checked={editMode}
                      onToggle={toggleEditMode}
                      variant="desktop"
                      tone="chrome"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openCmsDirectory}
                    aria-label="Open CMS Directory"
                    className={`hidden sm:inline-flex h-9 px-3 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
                  >
                    <LayoutGrid className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconHonor}`} />
                    <span>CMS Directory</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateTo('/verify')}
                  aria-label="Open Verify Registry"
                  className={`hidden sm:inline-flex h-9 px-3 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
                >
                  <ShieldCheck className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconMetric}`} />
                  <span>Verify Registry</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleRefreshWorkspace()}
                disabled={refreshingWorkspace}
                aria-label="Refresh dashboard data"
                className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer shrink-0 disabled:opacity-60 ${PORTAL_ROLE.chromeBtn}`}
              >
                <RefreshCw
                  className={`w-4 h-4 ${refreshingWorkspace ? 'animate-spin' : ''}`}
                />
              </button>
            </div>
          </header>
        </div>

        {/* GRID 3 (Desktop Bottom-Left): Sticky Floating Sidebar Cell + Centered Vertical Seam Collapse Handle */}
        <div className="hidden lg:flex relative group/sidebar min-h-0 lg:sticky lg:top-[84px] lg:h-[calc(100dvh-96px)] lg:self-start lg:z-20">
          <motion.button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.08 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
            className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-surface-raised)] text-[var(--color-text-secondary)] hover:text-[var(--app-accent-text)] hover:border-[var(--app-accent-border)] shadow-sm absolute -right-[20px] top-1/2 -translate-y-1/2 z-30 opacity-0 pointer-events-none group-hover/sidebar:opacity-100 group-hover/sidebar:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto transition-opacity duration-150 cursor-pointer"
          >
            <motion.span
              initial={false}
              animate={{ rotate: sidebarCollapsed ? 180 : 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 28 }
              }
              className="inline-flex items-center justify-center"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </motion.span>
          </motion.button>

          <aside
            data-portal-grid="sidebar-links"
            aria-label="Dashboard workspace navigation"
            className={`w-full h-full rounded-2xl flex flex-col overflow-hidden ${PORTAL_ROLE.bentoCard}`}
          >
            <nav
              ref={navRailRef}
              aria-label="Campus dashboard workspace modules"
              className={`flex-1 min-h-0 overflow-y-auto scrollbar-subtle ${
                sidebarCollapsed ? 'px-2 py-3 space-y-2.5' : 'px-3 py-3.5 space-y-3.5'
              }`}
            >
              {renderNavGroup('Campus & Services', campusGroupTabs, sidebarCollapsed, false)}
              {renderNavGroup(
                'Records & Workflow',
                workflowGroupTabs,
                sidebarCollapsed,
                campusGroupTabs.length > 0
              )}
              {renderNavGroup(
                adminGroupTitle,
                adminGroupTabs,
                sidebarCollapsed,
                campusGroupTabs.length > 0 || workflowGroupTabs.length > 0
              )}
            </nav>

            {renderSidebarFooter(sidebarCollapsed)}
          </aside>
        </div>

        {/* Mobile Floating Bento Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className={`fixed inset-0 ${PORTAL_ROLE.modalBackdrop}`}
              />
              <motion.aside
                id="portal-mobile-drawer"
                role="dialog"
                aria-modal="true"
                initial={{ x: -292 }}
                animate={{ x: 0 }}
                exit={{ x: -292 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                aria-label="Mobile dashboard navigation"
                className="relative z-10 m-3 w-[280px] max-w-[calc(100vw-1.5rem)] rounded-2xl flex flex-col nav-frosted-glass-strong border border-[var(--app-glass-border)] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
              >
                <div className="min-h-[52px] px-3.5 border-b border-[var(--color-border-default)] flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-default)]/80 flex items-center justify-center shrink-0">
                      <PustCrest size={21} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-[14px] font-bold tracking-tight truncate leading-tight ${PORTAL_ROLE.heading}`}>
                        PUST
                      </p>
                      <p className="text-[11px] font-medium leading-tight text-[var(--app-accent-text)]">
                        Dashboard
                      </p>
                    </div>
                  </div>
                  <button
                    ref={mobileDrawerCloseRef}
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close dashboard menu"
                    className="w-11 h-11 inline-flex items-center justify-center rounded-xl text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-subtle px-3 py-3 space-y-3">
                  {renderNavGroup('Campus & Services', campusGroupTabs, false, false)}
                  {renderNavGroup(
                    'Records & Workflow',
                    workflowGroupTabs,
                    false,
                    campusGroupTabs.length > 0
                  )}
                  {renderNavGroup(
                    adminGroupTitle,
                    adminGroupTabs,
                    false,
                    campusGroupTabs.length > 0 || workflowGroupTabs.length > 0
                  )}
                </nav>

                <div className="px-3 pb-2.5 grid grid-cols-3 gap-2 shrink-0 sm:hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onBackToSite();
                    }}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-1 px-2 rounded-xl text-[11px] font-semibold active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
                  >
                    <Home className="w-3.5 h-3.5 shrink-0" />
                    <span>Site</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (user.role === 'admin') {
                        openCmsDirectory();
                      } else {
                        navigateTo('/verify');
                      }
                    }}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-1 px-2 rounded-xl text-[11px] font-semibold active:scale-95 transition-transform cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
                  >
                    {user.role === 'admin' ? (
                      <>
                        <LayoutGrid className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconHonor}`} />
                        <span>CMS</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconMetric}`} />
                        <span>Verify</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={refreshingWorkspace}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void handleRefreshWorkspace();
                    }}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-1 px-2 rounded-xl text-[11px] font-semibold active:scale-95 transition-transform cursor-pointer disabled:opacity-60 ${PORTAL_ROLE.chromeBtn}`}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 shrink-0 ${refreshingWorkspace ? 'animate-spin' : ''}`}
                    />
                    <span>Sync</span>
                  </button>
                </div>

                {renderSidebarFooter(false)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* GRID 4 (Bottom-Right): Main Workspace Cell */}
        <div
          data-portal-grid="main-contents"
          className={`flex-1 min-h-0 min-w-0 flex flex-col lg:min-h-[calc(100dvh-96px)] ${PORTAL_ROLE.bentoMain}`}
        >
          <div className="w-full flex-1 flex flex-col p-3 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:p-5 sm:pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:p-6 space-y-3.5">
            {(logoutError || roleSwitchError) && (
              <div
                role="alert"
                className={`p-3 rounded-xl text-xs font-medium ${PORTAL_ROLE.calloutDanger}`}
              >
                {roleSwitchError || logoutError}
              </div>
            )}

            <div className={mobileShowLauncher ? 'lg:hidden' : 'hidden'}>
              <MobileDashboardLauncher
                user={user}
                studentSelf={studentSelf}
                studentsCount={students.length}
                loadingStudents={loadingStudents}
                targetedNotificationsCount={targetedNotifications.length}
                pendingRequestsCount={pendingFacultyRequestCount}
                mustChangePassword={mustChangePassword}
                campusGroupTabs={campusGroupTabs}
                workflowGroupTabs={workflowGroupTabs}
                adminGroupTabs={adminGroupTabs}
                adminGroupTitle={adminGroupTitle}
                roleContexts={roleContexts}
                activeRoleKey={activeRoleKey}
                switchingRole={switchingRole}
                refreshingWorkspace={refreshingWorkspace}
                getTabCountBadge={getTabCountBadge}
                onSelectModule={(tabId) => selectTab(tabId)}
                onSwitchRole={handleSwitchRole}
                onNavigateCampus={(path) => navigateTo(path)}
                onOpenCmsDirectory={user.role === 'admin' ? openCmsDirectory : undefined}
                onRefreshWorkspace={() => void handleRefreshWorkspace()}
                onLogout={() => void handleLogout()}
              />
            </div>

            <div className={mobileShowLauncher ? 'hidden lg:block w-full flex-1 min-w-0' : 'w-full flex-1 min-w-0'}>
            <motion.div
              key={`${activeRoleKey}-${resolvedTab}`}
              initial={{ opacity: 0.85, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="w-full flex-1 min-w-0"
            >
              {resolvedTab === 'overview' && (
                <div className="space-y-2.5">
                  <PortalOverviewPanel
                    user={user}
                    portalTabs={portalTabs}
                    studentSelf={studentSelf}
                    studentsCount={students.length}
                    loadingStudents={loadingStudents}
                    receipts={receipts}
                    targetedNotifications={targetedNotifications}
                    totalNoticesCount={notices.length}
                    bookmarks={bookmarks}
                    roleContexts={roleContexts}
                    activeRoleKey={activeRoleKey}
                    switchingRole={switchingRole}
                    onSwitchRole={handleSwitchRole}
                    onSelectTab={(tab) => selectTab(tab)}
                    onOpenReceipt={openReceiptModal}
                    onNavigateVerify={() => navigateTo('/verify')}
                    onOpenNotice={(n) => setActiveNotice(n)}
                    onRemoveBookmark={async (itemId) => {
                      await pustApi.removeBookmark(itemId);
                      await onBookmarksChange();
                    }}
                    onAddCoAdmin={
                      user.role === 'admin'
                        ? () => {
                            setPendingDirectoryAction('create-admin');
                            selectTab('users');
                          }
                        : undefined
                    }
                    pendingFacultyRequestsCount={pendingFacultyRequestCount}
                    onReviewFacultyRequests={
                      user.role === 'admin' || user.role === 'chairman'
                        ? () => {
                            setPendingDirectorySection('faculty-requests');
                            selectTab('users');
                          }
                        : undefined
                    }
                  />
                  {user.role === 'student' && (
                    <StudentDashboardSection
                      onSelectTab={(tab) => selectTab(tab)}
                      onOpenReceipt={openReceiptModal}
                    />
                  )}
                </div>
              )}

              {resolvedTab === 'student-dashboard' && (
                <StudentDashboardSection
                  onSelectTab={(tab) => selectTab(tab)}
                  onOpenReceipt={openReceiptModal}
                />
              )}

              {resolvedTab === 'profile' &&
                (user.role === 'teacher' ? (
                  <TeacherProfilePanel
                    user={user}
                    onUserChange={onUserChange}
                    onViewDepartment={(code) =>
                      navigateTo(`/academics/departments/${encodeURIComponent(code.toLowerCase())}`)
                    }
                  />
                ) : (
                  <PortalProfilePanel
                    user={user}
                    portalTabs={portalTabs}
                    studentSelf={studentSelf}
                    studentsCount={students.length}
                    loadingStudents={loadingStudents}
                    receipts={receipts}
                    targetedNotifications={targetedNotifications}
                    bookmarks={bookmarks}
                    roleContexts={roleContexts}
                    activeRoleKey={activeRoleKey}
                    switchingRole={switchingRole}
                    onSwitchRole={handleSwitchRole}
                    onUserChange={onUserChange}
                    onSelectTab={(tab) => selectTab(tab)}
                    onOpenReceipt={openReceiptModal}
                    onNavigateVerify={() => navigateTo('/verify')}
                    onRemoveBookmark={async (itemId) => {
                      await pustApi.removeBookmark(itemId);
                      await onBookmarksChange();
                    }}
                    onViewDepartment={(code) =>
                      navigateTo(`/academics/departments/${encodeURIComponent(code.toLowerCase())}`)
                    }
                  />
                ))}

              {resolvedTab === 'students' && (
                <PortalStudentLedgerPanel
                  user={user}
                  departments={departments}
                  students={students}
                  studentSelf={studentSelf}
                  loadingStudents={loadingStudents}
                  stuDeptFilter={stuDeptFilter}
                  stuSessionFilter={stuSessionFilter}
                  stuSearch={stuSearch}
                  onDeptFilterChange={setStuDeptFilter}
                  onSessionFilterChange={setStuSessionFilter}
                  onSearchChange={setStuSearch}
                  onReloadStudents={loadStudents}
                />
              )}

              {resolvedTab === 'approvals' && (
                <ApprovalDashboardPanel
                  user={user}
                  departments={departments}
                  onOpenTab={(tab) => selectTab(tab as PortalTab)}
                />
              )}

              {resolvedTab === 'workflow' && (
                <OfficeFlowPanel user={user} onOpenTab={(tab) => selectTab(tab as PortalTab)} />
              )}

              {resolvedTab === 'library' && <LibraryPanel user={user} />}
              {resolvedTab === 'halls' && <HallPanel user={user} />}
              {resolvedTab === 'exams' && <ExamPanel user={user} departments={departments} />}
              {resolvedTab === 'certificates' && <CertificatePanel user={user} />}
              {resolvedTab === 'users' && isPortalAdmin && (
                <AdminUserDirectoryPanel
                  currentUser={user}
                  departments={departments}
                  offices={profile?.adminOffices}
                  initialAction={pendingDirectoryAction}
                  initialSection={
                    pendingDirectorySection === 'accounts' ||
                    pendingDirectorySection === 'existing-profiles' ||
                    pendingDirectorySection === 'faculty-requests'
                      ? pendingDirectorySection
                      : null
                  }
                  onConsumeInitialAction={() => setPendingDirectoryAction(null)}
                  onConsumeInitialSection={() => setPendingDirectorySection(null)}
                  onUsersChanged={loadStudents}
                  onCmsChange={onCmsChange}
                  onSelfUpdated={(updated) => onUserChange(updated)}
                  onPendingFacultyRequestsChange={setPendingFacultyRequestCount}
                />
              )}

              {resolvedTab === 'users' && isPortalChairman && !isPortalAdmin && (
                <DepartmentPeoplePanel
                  currentUser={user}
                  departments={departments}
                  initialSection={
                    pendingDirectorySection === 'teachers' ||
                    pendingDirectorySection === 'existing-profiles' ||
                    pendingDirectorySection === 'faculty-requests' ||
                    pendingDirectorySection === 'students' ||
                    pendingDirectorySection === 'activity'
                      ? pendingDirectorySection
                      : null
                  }
                  onConsumeInitialSection={() => setPendingDirectorySection(null)}
                  onUsersChanged={loadStudents}
                  onCmsChange={onCmsChange}
                  onPendingFacultyRequestsChange={setPendingFacultyRequestCount}
                />
              )}

              {resolvedTab === 'audit' && user.role === 'admin' && <AdminAuditLogPanel />}

              {resolvedTab === 'governance' && user.role !== 'student' && (
                <AdminCmsPanel
                  user={user}
                  departments={departments}
                  aboutSections={aboutSections}
                  vcProfiles={vcProfiles}
                  galleryItems={galleryItems}
                  bannerSlides={bannerSlides}
                  notices={notices}
                  onNoticesChange={onNoticesChange}
                  onCmsChange={onCmsChange}
                  onUserChange={onUserChange}
                />
              )}
            </motion.div>
            </div>
          </div>
        </div>
      </div>

      <DigitalDocumentModal
        doc={activeDoc}
        onClose={() => setActiveDoc(null)}
        onOpenVerify={(code) => navigateTo(`/verify?code=${encodeURIComponent(code)}`)}
      />
    </section>
  );
}
