'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { RoleContextOption } from '../../lib/roleContext';
import { deduplicateById } from '../../lib/listKeys';
import type {
  AuthUser,
  BookmarkRecord,
  NoticeRecord,
  PaymentReceiptRecord,
  StudentRecord,
} from '../../types/pust';
import {
  ROLE_LABELS,
  type PortalTab,
  type PortalTabItem,
} from './portalMeta';
import { PORTAL_ROLE } from './portalTheme';
import { ScrollableFilterBar } from '../ScrollableFilterBar';

interface PortalOverviewPanelProps {
  user: AuthUser;
  portalTabs: PortalTabItem[];
  studentSelf: StudentRecord | null;
  studentsCount: number;
  loadingStudents: boolean;
  receipts: PaymentReceiptRecord[];
  targetedNotifications: NoticeRecord[];
  totalNoticesCount?: number;
  bookmarks: BookmarkRecord[];
  roleContexts?: RoleContextOption[];
  activeRoleKey?: string;
  switchingRole?: boolean;
  onSwitchRole?: (roleKey: string) => void;
  onSelectTab: (tab: PortalTab) => void;
  onOpenReceipt: (receipt: PaymentReceiptRecord) => void;
  onNavigateVerify: () => void;
  onOpenNotice: (notice: NoticeRecord) => void;
  onRemoveBookmark: (itemId: string) => Promise<void>;
  onAddCoAdmin?: () => void;
  pendingFacultyRequestsCount?: number;
  onReviewFacultyRequests?: () => void;
}

export function PortalOverviewPanel({
  user,
  portalTabs,
  studentSelf,
  studentsCount,
  loadingStudents,
  receipts,
  targetedNotifications,
  totalNoticesCount,
  bookmarks,
  roleContexts = [],
  activeRoleKey = 'primary',
  switchingRole = false,
  onSwitchRole,
  onSelectTab,
  onOpenReceipt,
  onNavigateVerify,
  onOpenNotice,
  onRemoveBookmark,
  onAddCoAdmin,
  pendingFacultyRequestsCount = 0,
  onReviewFacultyRequests,
}: PortalOverviewPanelProps) {
  const [rightPanelTab, setRightPanelTab] = useState<'notices' | 'records'>(
    targetedNotifications.length > 0 || receipts.length === 0 ? 'notices' : 'records'
  );

  const serviceModules = portalTabs.filter((t) => t.id !== 'overview');
  const availableTabIds = new Set(portalTabs.map((t) => t.id));
  const totalSettledBdt = receipts.reduce((sum, r) => sum + (r.amountBdt || 0), 0);
  const semesterNum = studentSelf?.currentSemester ?? 1;
  const degreeProgressPct = Math.min(100, Math.max(12, Math.round((semesterNum / 8) * 100)));
  const cgpaPct = studentSelf
    ? Math.min(100, Math.max(5, Math.round((studentSelf.cgpa / 4) * 100)))
    : 0;
  const noticeScopeTotal = Math.max(
    totalNoticesCount ?? targetedNotifications.length,
    targetedNotifications.length,
    1
  );
  const noticeCoveragePct = Math.min(
    100,
    Math.round((targetedNotifications.length / noticeScopeTotal) * 100)
  );
  const roleContextCount = Math.max(roleContexts.length, 1);
  const approvalBacklogPct = Math.min(100, pendingFacultyRequestsCount * 20);

  const isReviewRole = user.role === 'admin' || user.role === 'chairman';
  const hasPendingQueue = isReviewRole && pendingFacultyRequestsCount > 0;
  const studentDisplayCgpa = studentSelf ? studentSelf.cgpa.toFixed(2) : loadingStudents ? '...' : '—';
  const studentDisplaySem = studentSelf ? `Sem ${studentSelf.currentSemester}` : loadingStudents ? '...' : 'Syncing';
  const studentDisplayHall = studentSelf
    ? `${studentSelf.hallName} · ${studentSelf.seatNumber}`
    : user.hallAffiliation || 'Syncing allotment';

  const roleStatusLabel = (() => {
    if (isReviewRole) return `${pendingFacultyRequestsCount} pending`;
    if (user.role === 'teacher') return user.claimedFacultyMemberId ? 'Claimed' : 'Action';
    if (user.role === 'student') return studentSelf ? studentSelf.disciplinaryStatus : loadingStudents ? 'Syncing' : 'Active';
    return 'Ready';
  })();

  const fallbackStaffTab: PortalTab =
    serviceModules[0]?.id || 'profile';

  const fourthCardTargetTab: PortalTab = isReviewRole
    ? availableTabIds.has('approvals')
      ? 'approvals'
      : availableTabIds.has('workflow')
      ? 'workflow'
      : fallbackStaffTab
    : user.role === 'teacher'
    ? 'profile'
    : fallbackStaffTab;

  const serviceToneMap: Record<
    PortalTab,
    {
      cardTone: string;
      iconTone: string;
      textTone: string;
      hoverRowTone: string;
    }
  > = {
    overview: {
      cardTone: PORTAL_ROLE.toneEmerald,
      iconTone: 'bg-[var(--app-chip-emerald-bg)] text-[var(--app-chip-emerald-fg)] border-[var(--app-chip-emerald-border)]',
      textTone: 'text-[var(--app-chip-emerald-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-emerald-bg)]/40',
    },
    'student-dashboard': {
      cardTone: PORTAL_ROLE.toneEmerald,
      iconTone: 'bg-[var(--app-chip-emerald-bg)] text-[var(--app-chip-emerald-fg)] border-[var(--app-chip-emerald-border)]',
      textTone: 'text-[var(--app-chip-emerald-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-emerald-bg)]/40',
    },
    exams: {
      cardTone: PORTAL_ROLE.toneBlue,
      iconTone: 'bg-[var(--app-chip-cerulean-bg)] text-[var(--app-chip-cerulean-fg)] border-[var(--app-chip-cerulean-border)]',
      textTone: 'text-[var(--app-chip-cerulean-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-cerulean-bg)]/40',
    },
    library: {
      cardTone: PORTAL_ROLE.toneTeal,
      iconTone: 'bg-[var(--app-chip-teal-bg)] text-[var(--app-chip-teal-fg)] border-[var(--app-chip-teal-border)]',
      textTone: 'text-[var(--app-chip-teal-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-teal-bg)]/40',
    },
    halls: {
      cardTone: PORTAL_ROLE.toneAmber,
      iconTone: 'bg-[var(--app-chip-gold-bg)] text-[var(--app-chip-gold-fg)] border-[var(--app-chip-gold-border)]',
      textTone: 'text-[var(--app-chip-gold-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-gold-bg)]/45',
    },
    certificates: {
      cardTone: PORTAL_ROLE.toneViolet,
      iconTone: 'bg-[var(--app-chip-violet-bg)] text-[var(--app-chip-violet-fg)] border-[var(--app-chip-violet-border)]',
      textTone: 'text-[var(--app-chip-violet-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-violet-bg)]/40',
    },
    approvals: {
      cardTone: PORTAL_ROLE.toneAmber,
      iconTone: 'bg-[var(--app-chip-gold-bg)] text-[var(--app-chip-gold-fg)] border-[var(--app-chip-gold-border)]',
      textTone: 'text-[var(--app-chip-gold-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-gold-bg)]/45',
    },
    workflow: {
      cardTone: PORTAL_ROLE.toneTeal,
      iconTone: 'bg-[var(--app-chip-teal-bg)] text-[var(--app-chip-teal-fg)] border-[var(--app-chip-teal-border)]',
      textTone: 'text-[var(--app-chip-teal-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-teal-bg)]/40',
    },
    governance: {
      cardTone: PORTAL_ROLE.toneBlue,
      iconTone: 'bg-[var(--app-chip-cerulean-bg)] text-[var(--app-chip-cerulean-fg)] border-[var(--app-chip-cerulean-border)]',
      textTone: 'text-[var(--app-chip-cerulean-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-cerulean-bg)]/40',
    },
    students: {
      cardTone: PORTAL_ROLE.toneEmerald,
      iconTone: 'bg-[var(--app-chip-emerald-bg)] text-[var(--app-chip-emerald-fg)] border-[var(--app-chip-emerald-border)]',
      textTone: 'text-[var(--app-chip-emerald-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-emerald-bg)]/40',
    },
    users: {
      cardTone: PORTAL_ROLE.toneViolet,
      iconTone: 'bg-[var(--app-chip-violet-bg)] text-[var(--app-chip-violet-fg)] border-[var(--app-chip-violet-border)]',
      textTone: 'text-[var(--app-chip-violet-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-violet-bg)]/40',
    },
    audit: {
      cardTone: PORTAL_ROLE.toneAmber,
      iconTone: 'bg-[var(--app-chip-gold-bg)] text-[var(--app-chip-gold-fg)] border-[var(--app-chip-gold-border)]',
      textTone: 'text-[var(--app-chip-gold-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-gold-bg)]/45',
    },
    profile: {
      cardTone: PORTAL_ROLE.toneBlue,
      iconTone: 'bg-[var(--app-chip-cerulean-bg)] text-[var(--app-chip-cerulean-fg)] border-[var(--app-chip-cerulean-border)]',
      textTone: 'text-[var(--app-chip-cerulean-fg)]',
      hoverRowTone: 'hover:bg-[var(--app-chip-cerulean-bg)]/40',
    },
  };

  return (
    <div className="space-y-4">
      {/* Band 1: Compact Workspace Header & Immediate Primary Actions */}
      <section
        aria-label="Workspace summary header"
        className={`px-4 py-3.5 sm:px-6 sm:py-4.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${PORTAL_ROLE.card} !bg-gradient-to-r from-[var(--app-chip-primary-bg)]/48 via-[var(--app-surface)] to-[var(--app-chip-cerulean-bg)]/42 ring-1 ring-inset ring-white/40 dark:ring-white/5`}
      >
        <div className="min-w-0 space-y-0.5">
          <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${PORTAL_ROLE.secondary}`}>
            <span className="font-semibold text-[var(--app-accent-text)]">
              {ROLE_LABELS[user.role]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{user.officeCode || user.departmentCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{user.academicId}</span>
            {user.session && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[var(--app-warning-text)] font-medium">
                  {user.session}
                </span>
              </>
            )}
          </div>
          <h1
            className={`font-serif text-lg sm:text-[22px] font-bold tracking-tight leading-snug text-left text-balance ${PORTAL_ROLE.heading}`}
          >
            {user.officeName
              ? user.officeName
              : `PUST ${user.departmentCode} Workspace`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user.role === 'student' && (
            <button
              type="button"
              onClick={() => onSelectTab('student-dashboard')}
              className={`min-h-[44px] sm:min-h-0 sm:h-9 flex-1 sm:flex-initial justify-center inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 ${PORTAL_ROLE.btnPrimary}`}
            >
              <span>Student Hub</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
          {user.role === 'admin' && onAddCoAdmin && (
            <button
              type="button"
              onClick={onAddCoAdmin}
              className={`min-h-[44px] sm:min-h-0 sm:h-9 flex-1 sm:flex-initial justify-center inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 ${PORTAL_ROLE.btnPrimary}`}
            >
              <ShieldPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Add Co-Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateVerify}
            className={`min-h-[44px] sm:min-h-0 sm:h-9 flex-1 sm:flex-initial justify-center inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 ${PORTAL_ROLE.chromeBtn}`}
          >
            <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconMetric}`} />
            <span>Verify Docs</span>
          </button>
        </div>
      </section>

      {/* Multi-Role Switcher Strip (only when user holds multiple appointments) */}
      {roleContexts.length > 1 && onSwitchRole && (
        <div
          className={`px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${PORTAL_ROLE.card}`}
        >
          <div className={`flex items-center gap-2 text-xs font-semibold shrink-0 ${PORTAL_ROLE.heading}`}>
            <ArrowLeftRight className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconHonor}`} />
            <span>Appointments ({roleContexts.length})</span>
          </div>
          <ScrollableFilterBar
            variant="plain"
            role="group"
            aria-label="Switch active role context"
            trackClassName="gap-2 py-0.5"
          >
            {roleContexts.map((ctx) => {
              const isActive = ctx.key === activeRoleKey;
              return (
                <button
                  key={ctx.key}
                  type="button"
                  disabled={switchingRole || isActive}
                  onClick={() => onSwitchRole(ctx.key)}
                  className={`min-h-[44px] sm:min-h-0 sm:h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? `${PORTAL_ROLE.rowSelected} border border-[var(--color-border-brand)] cursor-default`
                      : `${PORTAL_ROLE.btnNeutral} cursor-pointer`
                  }`}
                >
                  {isActive && <Check className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconBrand}`} />}
                  <span>{ctx.title}</span>
                  <span className={`font-mono text-[10px] ${isActive ? PORTAL_ROLE.heading : PORTAL_ROLE.secondary}`}>
                    · {ctx.scopeLabel}
                  </span>
                </button>
              );
            })}
          </ScrollableFilterBar>
        </div>
      )}

      {/* Band 2: Actionable 2x2 / 4-Column Service Metric Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
        {user.role === 'student' ? (
          <>
            <button
              type="button"
              onClick={() => onSelectTab('student-dashboard')}
              className={`group text-left ${PORTAL_ROLE.kpiBrand} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  Cumulative CGPA
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-accent-text)] opacity-70 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-2">
                <p className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-brand-value tabular-nums leading-none">
                  {studentDisplayCgpa}
                  {studentSelf && (
                    <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / 4.00</span>
                  )}
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${cgpaPct}%` }}
                  />
                </div>
                <p className={`text-[11px] truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {studentSelf?.departmentCode || user.departmentCode} · Results &amp; grades
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('exams')}
              className={`group text-left ${PORTAL_ROLE.kpiInfo} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  Current Semester
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-info)] opacity-70 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-2">
                <p className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-info-value tabular-nums leading-none">
                  {studentDisplaySem}
                  {studentSelf && (
                    <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / 8</span>
                  )}
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-[var(--app-info)]"
                    style={{ width: `${studentSelf ? degreeProgressPct : 0}%` }}
                  />
                </div>
                <p className={`text-[11px] tabular-nums truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {studentSelf ? `${degreeProgressPct}% · Exams & admit cards` : 'Exams & admit cards'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                if (receipts.length > 0) {
                  setRightPanelTab('records');
                } else {
                  onSelectTab('student-dashboard');
                }
              }}
              className={`group text-left ${PORTAL_ROLE.kpiAmber} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  Settled Payments
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-warning-text)] opacity-70 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-1.5">
                <p className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-amber-value tabular-nums leading-none">
                  {loadingStudents && receipts.length === 0 ? '...' : `৳${totalSettledBdt.toLocaleString('en-US')}`}
                </p>
                <p className={`text-[11px] tabular-nums truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {receipts.length} receipt(s) · Fees
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('halls')}
              className={`group text-left ${PORTAL_ROLE.kpiViolet} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  Hall &amp; Conduct
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-chip-violet-fg)] opacity-75 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base sm:text-xl font-bold portal-kpi-violet-value leading-tight truncate">
                  {studentSelf?.disciplinaryStatus || (loadingStudents ? 'Syncing...' : 'Clear')}
                </p>
                <p className={`text-[11px] truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {studentDisplayHall}
                </p>
              </div>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() =>
                onSelectTab(availableTabIds.has('students') ? 'students' : fallbackStaffTab)
              }
              className={`group text-left ${PORTAL_ROLE.kpiBrand} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  Student Records
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-accent-text)] opacity-70 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-1.5">
                <p className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-brand-value tabular-nums leading-none">
                  {loadingStudents ? '...' : studentsCount.toLocaleString('en-US')}
                </p>
                <p className={`text-[11px] text-left truncate ${PORTAL_ROLE.secondary}`}>
                  Open {user.departmentCode} ledger
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                if (availableTabIds.has('governance')) {
                  onSelectTab('governance');
                } else {
                  setRightPanelTab('notices');
                }
              }}
              className={`group text-left ${PORTAL_ROLE.kpiInfo} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  Targeted Circulars
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-info)] opacity-70 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-2">
                <p className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-info-value tabular-nums leading-none">
                  {targetedNotifications.length}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / {noticeScopeTotal}</span>
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${noticeCoveragePct}%` }}
                  />
                </div>
                <p className={`text-[11px] truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {targetedNotifications[0]?.publishedAt
                    ? `Latest ${targetedNotifications[0].publishedAt}`
                    : `Circulars & notices`}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className={`group text-left ${PORTAL_ROLE.kpiAmber} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  Assigned Unit
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-warning-text)] opacity-70 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-1.5">
                <p className="font-mono text-lg sm:text-2xl font-bold portal-kpi-amber-value leading-tight truncate">
                  {user.officeCode || user.departmentCode}
                </p>
                <p className={`text-[11px] truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {user.designation || ROLE_LABELS[user.role]} · {roleContextCount} role(s)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                if (hasPendingQueue && onReviewFacultyRequests) {
                  onReviewFacultyRequests();
                } else {
                  onSelectTab(fourthCardTargetTab);
                }
              }}
              className={`group text-left ${PORTAL_ROLE.kpiViolet} p-3.5 sm:p-4.5 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  {isReviewRole
                    ? 'Profile Approvals'
                    : user.role === 'teacher'
                    ? 'Directory Claim'
                    : 'Campus Services'}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--app-chip-violet-fg)] opacity-75 group-hover:opacity-100 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <div className="space-y-2">
                <p className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-violet-value tabular-nums leading-none">
                  {isReviewRole
                    ? pendingFacultyRequestsCount
                    : user.role === 'teacher'
                    ? user.claimedFacultyMemberId
                      ? 'Claimed'
                      : 'Pending'
                    : serviceModules.length}
                </p>
                {isReviewRole && (
                  <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                    <div
                      className="h-full rounded-full transition-all duration-300 bg-[var(--app-chip-violet-fg)]"
                      style={{ width: `${approvalBacklogPct}%` }}
                    />
                  </div>
                )}
                <p className={`text-[11px] tabular-nums truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {isReviewRole
                    ? `${pendingFacultyRequestsCount} pending review`
                    : user.role === 'teacher'
                    ? 'Manage faculty profile'
                    : `${serviceModules.length} active desks`}
                </p>
              </div>
            </button>
          </>
        )}
      </div>

      {/* Band 3: Direct Campus Services Launcher (Service-First) */}
      <section
        aria-label="Campus services"
        className={`p-4 sm:p-5 space-y-3 ${PORTAL_ROLE.card}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
            Campus Services
          </h2>
          <span className={`font-mono text-xs tabular-nums ${PORTAL_ROLE.secondary}`}>
            {serviceModules.length} desks
          </span>
        </div>

        {/* Mobile Editorial Service Directory List (< sm — colorful accents without icon tiles) */}
        <div className="sm:hidden rounded-xl border border-[var(--color-border-default)] divide-y divide-[var(--color-border-default)] overflow-hidden bg-[var(--app-surface)]">
          {serviceModules.map((mod) => {
            const tone = serviceToneMap[mod.id] || serviceToneMap.overview;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onSelectTab(mod.id)}
                className={`group w-full min-h-[48px] px-3.5 py-2.5 text-left ${tone.hoverRowTone} active:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer flex items-center justify-between gap-3`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-[13px] font-semibold truncate ${tone.textTone}`}>
                      {mod.label}
                    </span>
                    {mod.sourceBadge && (
                      <span className="font-mono text-[10px] font-medium text-[var(--app-text-muted)] shrink-0">
                        · {mod.sourceBadge}
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] truncate ${PORTAL_ROLE.secondary}`}>
                    {mod.desc}
                  </p>
                </div>
                <ArrowRight className={`w-4 h-4 shrink-0 ${tone.textTone} opacity-70 group-hover:opacity-100 transition-opacity`} />
              </button>
            );
          })}
        </div>

        {/* Tablet & Desktop Service Grid (sm+) */}
        <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {serviceModules.map((mod) => {
            const Icon = mod.icon;
            const tone = serviceToneMap[mod.id] || serviceToneMap.overview;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onSelectTab(mod.id)}
                className={`group min-h-[56px] rounded-xl border ${tone.cardTone} px-3.5 py-2.5 text-left hover:-translate-y-0.5 hover:shadow-[var(--portal-shadow-md)] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-between gap-3`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-8 h-8 rounded-lg border ${tone.iconTone} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className={`text-xs sm:text-[13px] font-semibold truncate ${PORTAL_ROLE.heading}`}>
                      {mod.label}
                    </p>
                    <p className={`text-[11px] truncate ${PORTAL_ROLE.secondary}`}>
                      {mod.desc}
                    </p>
                  </div>
                </div>
                <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${tone.textTone} opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all`} />
              </button>
            );
          })}
        </div>
      </section>

      {/* Band 4: Priority Desk Action + Circulars / Receipts / Bookmarks Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* Left Column (5 cols): Priority Desk & Compact Account Footer */}
        <section
          aria-label="Priority desk and account"
          className={`lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-3.5 ${PORTAL_ROLE.card}`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {ROLE_LABELS[user.role]} · {user.officeCode || user.departmentCode}
                  </span>
                </p>
                <h2 className={`font-serif text-base sm:text-lg font-bold ${PORTAL_ROLE.heading}`}>
                  Priority Desk
                </h2>
              </div>
              <span className={`font-mono text-xs tabular-nums ${PORTAL_ROLE.secondary}`}>
                {roleStatusLabel}
              </span>
            </div>

            {hasPendingQueue && onReviewFacultyRequests ? (
              <div
                className={`rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${PORTAL_ROLE.calloutWarning}`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Clock className={`w-4 h-4 shrink-0 mt-0.5 ${PORTAL_ROLE.iconWarning}`} />
                  <div className="min-w-0 space-y-0.5">
                    <p className={`text-xs sm:text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                      {pendingFacultyRequestsCount} Faculty Request
                      {pendingFacultyRequestsCount > 1 ? 's' : ''} Pending
                    </p>
                    <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                      Directory claims await approval.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onReviewFacultyRequests}
                  className={`min-h-[44px] sm:min-h-0 sm:h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Review Queue</span>
                </button>
              </div>
            ) : isReviewRole ? (
              <div
                className={`rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${PORTAL_ROLE.calloutTint}`}
              >
                <div className="space-y-0.5 min-w-0">
                  <p className={`text-xs sm:text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                    {user.role === 'chairman'
                      ? `${user.departmentCode} Approvals & Flow`
                      : 'Office Automation & Queue'}
                  </p>
                  <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                    Clearance and profile queues are ready.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab(user.role === 'chairman' ? 'approvals' : 'workflow')}
                  className={`min-h-[44px] sm:min-h-0 sm:h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
                >
                  <span>{user.role === 'chairman' ? 'Open Approvals' : 'Office Flow'}</span>
                </button>
              </div>
            ) : user.role === 'teacher' ? (
              <div
                className={`rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${PORTAL_ROLE.calloutHonor}`}
              >
                <div className="space-y-0.5 min-w-0">
                  <p className={`text-xs sm:text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                    {user.claimedFacultyMemberId
                      ? `Directory Profile (${user.claimedDepartmentCode || user.departmentCode})`
                      : `Claim ${user.departmentCode} Faculty Profile`}
                  </p>
                  <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                    {user.claimedFacultyMemberId
                      ? 'Update bio, research & courses.'
                      : 'Link account to department directory.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('profile')}
                  className={`min-h-[44px] sm:min-h-0 sm:h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
                >
                  <span>{user.claimedFacultyMemberId ? 'Manage Profile' : 'Claim Profile'}</span>
                </button>
              </div>
            ) : (() => {
              const roleSpotlightMap: Record<
                string,
                { title: string; subtitle: string; cta: string; tab: PortalTab; tone: string }
              > = {
                student: {
                  title: 'Student Academic & Fee Hub',
                  subtitle: 'Results, class schedule, exam forms & fees.',
                  cta: 'Open Hub',
                  tab: 'student-dashboard',
                  tone: PORTAL_ROLE.calloutTint,
                },
                library: {
                  title: 'Library Circulation & Cards',
                  subtitle: 'Verify sealed requests & issue cards.',
                  cta: 'Library Desk',
                  tab: 'library',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                hall: {
                  title: `${user.hallAffiliation || user.officeCode} Desk`,
                  subtitle: 'Seats, dues & hall clearances.',
                  cta: 'Hall Desk',
                  tab: 'halls',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                proctor: {
                  title: 'Proctorial Conduct Desk',
                  subtitle: 'Disciplinary standing & clearances.',
                  cta: 'Review Conduct',
                  tab: 'students',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                registrar: {
                  title: 'Circulars, Inquiries & Audit',
                  subtitle: 'Notices, admission inquiries & logs.',
                  cta: 'Governance',
                  tab: 'governance',
                  tone: PORTAL_ROLE.calloutTint,
                },
                vc: {
                  title: 'Executive Circulars & Audit',
                  subtitle: 'Activity logs & executive directives.',
                  cta: 'Oversight',
                  tab: 'governance',
                  tone: PORTAL_ROLE.calloutTint,
                },
                dean: {
                  title: 'Faculty Academic Oversight',
                  subtitle: 'Student progress & dept requisitions.',
                  cta: 'Faculty Requests',
                  tab: 'approvals',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                advisor: {
                  title: 'Student Welfare & Support',
                  subtitle: 'Welfare requisitions & guidance notices.',
                  cta: 'Support Requests',
                  tab: 'approvals',
                  tone: PORTAL_ROLE.calloutHonor,
                },
              };
              const spotlight = roleSpotlightMap[user.role];
              if (!spotlight) return null;
              return (
                <div
                  className={`rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${spotlight.tone}`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className={`text-xs sm:text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                      {spotlight.title}
                    </p>
                    <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                      {spotlight.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab(spotlight.tab)}
                    className={`min-h-[44px] sm:min-h-0 sm:h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
                  >
                    <span>{spotlight.cta}</span>
                  </button>
                </div>
              );
            })()}
          </div>

          <div className={`pt-3 border-t ${PORTAL_ROLE.dividerSubtle} flex items-center justify-between gap-3`}>
            <div className="min-w-0 space-y-0.5">
              <p className={`text-xs font-medium truncate ${PORTAL_ROLE.heading}`}>
                {user.email}
              </p>
              <p className={`text-[11px] truncate ${PORTAL_ROLE.secondary}`}>
                {user.hallAffiliation || user.officeName || user.departmentCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className={`min-h-[44px] sm:min-h-0 sm:h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
            >
              <span>My Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Right Column (7 cols): Recent Circulars & Ledger Feed */}
        <section
          aria-label="Recent notices and dashboard records"
          className={`lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3 ${PORTAL_ROLE.card}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-1">
            <h2 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
              {rightPanelTab === 'notices'
                ? 'Recent Circulars'
                : receipts.length > 0
                ? 'Payment Receipts'
                : 'Saved Bookmarks'}
            </h2>

            <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
              <div
                role="tablist"
                aria-label="Recent notices and records"
                className={`inline-flex flex-nowrap items-center p-0.5 rounded-lg ${PORTAL_ROLE.tabBar}`}
              >
                <button
                  id="overview-tab-notices"
                  type="button"
                  role="tab"
                  aria-selected={rightPanelTab === 'notices'}
                  aria-controls="overview-panel-feed"
                  onClick={() => setRightPanelTab('notices')}
                  className={`min-h-[40px] sm:min-h-0 sm:h-7 px-3 sm:px-2.5 rounded-md text-xs sm:text-[11px] font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                    rightPanelTab === 'notices' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  Notices ({targetedNotifications.length})
                </button>
                <button
                  id="overview-tab-records"
                  type="button"
                  role="tab"
                  aria-selected={rightPanelTab === 'records'}
                  aria-controls="overview-panel-feed"
                  onClick={() => setRightPanelTab('records')}
                  className={`min-h-[40px] sm:min-h-0 sm:h-7 px-3 sm:px-2.5 rounded-md text-xs sm:text-[11px] font-semibold tabular-nums cursor-pointer whitespace-nowrap ${
                    rightPanelTab === 'records' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  {receipts.length > 0
                    ? `Receipts (${receipts.length})`
                    : `Bookmarks (${bookmarks.length})`}
                </button>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--app-accent-text)] tabular-nums shrink-0">
                {rightPanelTab === 'notices'
                  ? `${targetedNotifications.length}/${noticeScopeTotal}`
                  : receipts.length > 0
                  ? receipts.length
                  : bookmarks.length}
              </span>
            </div>
          </div>

          <div
            id="overview-panel-feed"
            role="tabpanel"
            aria-labelledby={
              rightPanelTab === 'notices' ? 'overview-tab-notices' : 'overview-tab-records'
            }
            className="flex-1"
          >
            {rightPanelTab === 'notices' ? (
              targetedNotifications.length === 0 ? (
                <div className="py-8 text-center">
                  <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                    No recent circulars targeted to your unit.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-border-default)]">
                  {deduplicateById(targetedNotifications)
                    .slice(0, 5)
                    .map((n, idx) => (
                      <button
                        key={n.id || `notice-${idx}`}
                        type="button"
                        onClick={() => onOpenNotice(n)}
                        className={`w-full min-h-[48px] py-2.5 flex items-center justify-between gap-4 text-left -mx-2 px-2 rounded-lg cursor-pointer ${PORTAL_ROLE.row}`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className={`text-[13px] font-semibold truncate ${PORTAL_ROLE.heading}`}>
                            {n.title}
                          </p>
                          <p className={`font-mono text-[11px] tabular-nums truncate ${PORTAL_ROLE.secondary}`}>
                            {n.publishedAt} · {n.referenceNo} · {n.departmentCode}
                          </p>
                        </div>
                        <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${PORTAL_ROLE.link}`}>
                          Open
                        </span>
                      </button>
                    ))}
                </div>
              )
            ) : receipts.length > 0 ? (
              <div className="divide-y divide-[var(--color-border-default)]">
                {deduplicateById(receipts)
                  .slice(0, 5)
                  .map((r, idx) => (
                    <div
                      key={r.id || `receipt-${idx}`}
                      className={`min-h-[48px] py-2.5 flex items-center justify-between gap-3 -mx-2 px-2 rounded-lg ${PORTAL_ROLE.row}`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className={`text-[13px] font-semibold truncate ${PORTAL_ROLE.heading}`}>
                          {r.title}
                        </p>
                        <p className={`font-mono text-[11px] tabular-nums truncate ${PORTAL_ROLE.secondary}`}>
                          {r.receiptNo} · ৳{r.amountBdt.toLocaleString('en-US')} · {r.paidAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(r)}
                        className={`min-h-[44px] sm:min-h-0 px-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.link}`}
                      >
                        View
                      </button>
                    </div>
                  ))}
              </div>
            ) : bookmarks.length === 0 ? (
              <div className="py-8 text-center">
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  No saved bookmarks yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-border-default)]">
                {deduplicateById(bookmarks)
                  .slice(0, 5)
                  .map((b, idx) => (
                    <div
                      key={b.id || `bookmark-${idx}`}
                      className={`min-h-[48px] py-2.5 flex items-center justify-between gap-3 -mx-2 px-2 rounded-lg ${PORTAL_ROLE.row}`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className={`text-[13px] font-semibold truncate ${PORTAL_ROLE.heading}`}>
                          {b.title}
                        </p>
                        <p className={`font-mono text-[11px] truncate ${PORTAL_ROLE.secondary}`}>
                          {b.subtitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onRemoveBookmark(b.itemId)}
                        aria-label="Remove bookmark"
                        className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 inline-flex items-center justify-center rounded-lg cursor-pointer shrink-0 text-[var(--app-text-faint)] hover:text-[var(--app-danger-text)] hover:bg-[var(--app-danger-bg)] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
