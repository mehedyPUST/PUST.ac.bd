'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Layers,
  Receipt,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  UserCheck,
  Users,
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

  const quickModules = portalTabs.filter((t) => t.id !== 'overview');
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
    return 'Desk Ready';
  })();

  return (
    <div className="space-y-4">
      {/* Band 1: Executive Workspace Header Strip */}
      <section
        aria-label="Workspace summary header"
        className={`px-4 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 ${PORTAL_ROLE.card}`}
      >
        <div className="min-w-0 space-y-1">
          <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${PORTAL_ROLE.secondary}`}>
            <span className="font-semibold text-[var(--app-accent-text)]">
              {ROLE_LABELS[user.role]}
            </span>
            <span aria-hidden="true">·</span>
            <span>Unit: {user.officeCode || user.departmentCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">ID: {user.academicId}</span>
            {user.session && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[var(--app-warning-text)] font-medium">
                  Session {user.session}
                </span>
              </>
            )}
          </div>
          <h1
            className={`font-serif text-lg sm:text-[22px] font-bold tracking-tight leading-snug text-left text-balance ${PORTAL_ROLE.heading}`}
          >
            {user.officeName
              ? `${user.officeName} Workspace`
              : `PUST ${user.departmentCode} Workspace`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
            <span>Verify Documents</span>
          </button>
        </div>
      </section>

      {/* Multi-Role Switcher Strip (shown only when user holds multiple appointments) */}
      {roleContexts.length > 1 && onSwitchRole && (
        <div
          className={`px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${PORTAL_ROLE.card}`}
        >
          <div className={`flex items-center gap-2 text-xs font-semibold shrink-0 ${PORTAL_ROLE.heading}`}>
            <ArrowLeftRight className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconHonor}`} />
            <span>Active Appointments ({roleContexts.length})</span>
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

      {/* Band 2: Unified 4-Column Executive KPI Strip */}
      <dl className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
        {user.role === 'student' ? (
          <>
            <div className={`${PORTAL_ROLE.kpiBrand} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>Cumulative CGPA</dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-brand-icon">
                  <GraduationCap className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-2">
                <dd className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-brand-value tabular-nums leading-none">
                  {studentDisplayCgpa}
                  {studentSelf && (
                    <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / 4.00</span>
                  )}
                </dd>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${cgpaPct}%` }}
                  />
                </div>
                <p className={`text-[11px] sm:text-xs truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {(studentSelf?.departmentCode || user.departmentCode)} ·{' '}
                  {studentSelf ? 'Academic standing' : 'Syncing academic standing'}
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiInfo} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>Current Semester</dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-info-icon">
                  <BookOpen className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-2">
                <dd className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-info-value tabular-nums leading-none">
                  {studentDisplaySem}
                  {studentSelf && (
                    <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / 8</span>
                  )}
                </dd>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-[var(--app-info)]"
                    style={{ width: `${studentSelf ? degreeProgressPct : 0}%` }}
                  />
                </div>
                <p className={`text-xs tabular-nums text-left ${PORTAL_ROLE.secondary}`}>
                  {studentSelf ? `${degreeProgressPct}% degree milestones` : 'Loading semester progress'}
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiAmber} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>Settled Payments</dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-amber-icon">
                  <Receipt className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <dd className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-amber-value tabular-nums leading-none">
                  {loadingStudents && receipts.length === 0 ? '...' : `৳${totalSettledBdt.toLocaleString('en-US')}`}
                </dd>
                <p className={`text-[11px] sm:text-xs tabular-nums text-left ${PORTAL_ROLE.secondary}`}>
                  {receipts.length} verified receipt(s)
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiViolet} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>Hall &amp; Conduct</dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-violet-icon">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <dd className="text-base sm:text-xl font-bold portal-kpi-violet-value leading-tight truncate">
                  {studentSelf?.disciplinaryStatus || (loadingStudents ? 'Syncing...' : 'Clear')}
                </dd>
                <p className={`text-[11px] sm:text-xs truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {studentDisplayHall}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={`${PORTAL_ROLE.kpiBrand} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>Student Records</dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-brand-icon">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <dd className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-brand-value tabular-nums leading-none">
                  {loadingStudents ? '...' : studentsCount.toLocaleString('en-US')}
                </dd>
                <p className={`text-[11px] sm:text-xs text-left truncate ${PORTAL_ROLE.secondary}`}>
                  Scoped to {user.departmentCode} ledger
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiInfo} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>Targeted Circulars</dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-info-icon">
                  <Bell className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-2">
                <dd className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-info-value tabular-nums leading-none">
                  {targetedNotifications.length}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / {noticeScopeTotal}</span>
                </dd>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${noticeCoveragePct}%` }}
                  />
                </div>
                <p className={`text-[11px] sm:text-xs truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {targetedNotifications[0]?.publishedAt
                    ? `Latest ${targetedNotifications[0].publishedAt}`
                    : `Central & ${user.departmentCode}`}
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiAmber} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>Assigned Unit</dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-amber-icon">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-1.5">
                <dd className="font-mono text-lg sm:text-2xl font-bold portal-kpi-amber-value leading-tight truncate">
                  {user.officeCode || user.departmentCode}
                </dd>
                <p className={`text-[11px] sm:text-xs truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {user.designation || ROLE_LABELS[user.role]} · {roleContextCount} role(s)
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiViolet} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-[11px] sm:text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  {isReviewRole
                    ? 'Profile Approvals'
                    : user.role === 'teacher'
                    ? 'Directory Claim'
                    : 'Active Modules'}
                </dt>
                <span className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 portal-kpi-violet-icon">
                  {isReviewRole ? (
                    <ClipboardCheck className="w-4 h-4" />
                  ) : (
                    <Layers className="w-4 h-4" />
                  )}
                </span>
              </div>
              <div className="space-y-2">
                <dd className="font-mono text-xl sm:text-[26px] font-bold portal-kpi-violet-value tabular-nums leading-none">
                  {isReviewRole
                    ? pendingFacultyRequestsCount
                    : user.role === 'teacher'
                    ? user.claimedFacultyMemberId
                      ? 'Claimed'
                      : 'Pending'
                    : quickModules.length}
                </dd>
                {isReviewRole && (
                  <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                    <div
                      className="h-full rounded-full transition-all duration-300 bg-[var(--app-highlight)]"
                      style={{ width: `${approvalBacklogPct}%` }}
                    />
                  </div>
                )}
                <p className={`text-[11px] sm:text-xs tabular-nums truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {isReviewRole
                    ? `${pendingFacultyRequestsCount} pending review · ${bookmarks.length} pinned`
                    : `${bookmarks.length} saved bookmark(s)`}
                </p>
              </div>
            </div>
          </>
        )}
      </dl>

      {/* Band 3: Asymmetric Operational Split (Oversight & Queue + Circulars / Ledger Feed) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* Left Column (5 cols): Pending Queue Action + Account Oversight */}
        <section
          aria-label="Account standing and approval queue"
          className={`lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4 ${PORTAL_ROLE.card}`}
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {ROLE_LABELS[user.role]} · {user.officeCode || user.departmentCode}
                  </span>
                </p>
                <h2 className={`font-serif text-base sm:text-lg font-bold ${PORTAL_ROLE.heading}`}>
                  Account Oversight &amp; Queue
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
                      {pendingFacultyRequestsCount} Faculty Profile Request
                      {pendingFacultyRequestsCount > 1 ? 's' : ''} Pending
                    </p>
                    <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                      Submitted faculty updates or directory claims await review.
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
                      ? `${user.departmentCode} Approvals & Office Flow`
                      : 'Institutional Directory & Office Flow'}
                  </p>
                  <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                    Profile claims are clear. Open {user.role === 'chairman' ? 'departmental approvals' : 'office automation'} or user directory.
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
                      ? `Directory Profile Claimed (${user.claimedDepartmentCode || user.departmentCode})`
                      : `Claim Your ${user.departmentCode} Faculty Profile`}
                  </p>
                  <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                    {user.claimedFacultyMemberId
                      ? 'Submit biography, publication, or contact edits anytime.'
                      : 'Link your account to your department directory entry.'}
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
                  title: 'Student Academic Hub & Exam Desk',
                  subtitle: 'Inspect semester CGPA breakdown, class schedule, exam forms, and clearances.',
                  cta: 'Open Student Hub',
                  tab: 'student-dashboard',
                  tone: PORTAL_ROLE.calloutTint,
                },
                library: {
                  title: 'Central Library Circulation & Cards',
                  subtitle: 'Verify Chairman-sealed applications, issue digital library cards, and manage loans.',
                  cta: 'Open Library Desk',
                  tab: 'library',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                hall: {
                  title: `Residential Hall Desk (${user.hallAffiliation || user.officeCode})`,
                  subtitle: 'Publish vacancy circulars, allot seats, reconcile dues, and sign hall clearances.',
                  cta: 'Open Hall Desk',
                  tab: 'halls',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                proctor: {
                  title: 'Proctorial Conduct & Clearance Desk',
                  subtitle: 'Update student disciplinary standing and approve graduation conduct clearances.',
                  cta: 'Review Conduct',
                  tab: 'students',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                registrar: {
                  title: 'Central Circulars, Inquiries & Audit',
                  subtitle: 'Publish institutional notices, review admission inquiries, and monitor governance logs.',
                  cta: 'Open Governance',
                  tab: 'governance',
                  tone: PORTAL_ROLE.calloutTint,
                },
                vc: {
                  title: 'Executive Circulars & Audit Oversight',
                  subtitle: 'Review campus-wide activity logs, publish executive directives, and oversee registry.',
                  cta: 'Open Oversight',
                  tab: 'governance',
                  tone: PORTAL_ROLE.calloutTint,
                },
                dean: {
                  title: 'Faculty Academic & Request Oversight',
                  subtitle: 'Review faculty-level student progress, exam status, and departmental requisitions.',
                  cta: 'Faculty Requests',
                  tab: 'approvals',
                  tone: PORTAL_ROLE.calloutHonor,
                },
                advisor: {
                  title: 'Student Welfare & Advisory Support',
                  subtitle: 'Review student welfare requisitions, track advisee cohorts, and post guidance circulars.',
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

            <div className="divide-y divide-[var(--color-border-default)] text-xs">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className={PORTAL_ROLE.secondary}>Official Email</span>
                <span className={`font-medium truncate ${PORTAL_ROLE.heading}`}>{user.email}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className={PORTAL_ROLE.secondary}>Affiliation / Hall</span>
                <span className={`font-medium truncate ${PORTAL_ROLE.heading}`}>
                  {user.hallAffiliation || user.officeName || user.departmentCode}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className={PORTAL_ROLE.secondary}>Security Standing</span>
                <span className="font-semibold text-[var(--app-accent-text)]">Verified Account</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className={PORTAL_ROLE.secondary}>Saved Bookmarks</span>
                <span className={`font-mono tabular-nums font-medium ${PORTAL_ROLE.heading}`}>
                  {bookmarks.length}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className={`min-h-[44px] sm:min-h-0 sm:h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
            >
              <span>Open My Profile</span>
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
                ? 'Recent Circulars & Notices'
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
                <div className="py-10 text-center">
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
                        Paid · View
                      </button>
                    </div>
                  ))}
              </div>
            ) : bookmarks.length === 0 ? (
              <div className="py-10 text-center">
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  No saved bookmarks yet. Bookmark notices or departments across the site for quick access.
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

      {/* Band 4: Clean Quick Campus Modules Directory */}
      <section
        aria-label="Quick workflow launchers"
        className={`p-4 sm:p-5 space-y-3.5 ${PORTAL_ROLE.card}`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
            Active Campus Modules
          </h2>
          <span className={`font-mono text-xs tabular-nums ${PORTAL_ROLE.secondary}`}>
            {quickModules.length} available
          </span>
        </div>

        {/* Mobile Editorial Directory List (< sm — zero icon grid) */}
        <div className="sm:hidden rounded-xl border border-[var(--color-border-default)] divide-y divide-[var(--color-border-default)] overflow-hidden bg-[var(--color-surface-subtle)]/25">
          {quickModules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectTab(mod.id)}
              className="group w-full min-h-[54px] px-3.5 py-3 text-left hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <p className={`text-[13px] font-semibold truncate ${PORTAL_ROLE.heading}`}>
                  {mod.label}
                </p>
                <p className={`text-[11.5px] truncate ${PORTAL_ROLE.secondary}`}>
                  {mod.desc}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 text-[var(--app-text-faint)] group-hover:text-[var(--app-accent-text)] transition-colors" />
            </button>
          ))}
        </div>

        {/* Tablet & Desktop Grid (sm+) */}
        <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onSelectTab(mod.id)}
                className="group min-h-[60px] rounded-xl border border-[var(--color-border-default)] bg-[var(--color-surface-subtle)]/40 hover:bg-[var(--color-surface-subtle)] hover:border-[var(--app-accent-border)] px-3.5 py-3 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] text-[var(--app-text-muted)] group-hover:text-[var(--app-accent-text)] group-hover:border-[var(--app-accent-border)] flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className={`text-xs sm:text-[13px] font-semibold truncate ${PORTAL_ROLE.heading}`}>
                      {mod.label}
                    </p>
                    <p className={`text-[11px] truncate ${PORTAL_ROLE.secondary}`}>
                      {mod.desc}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[var(--app-text-faint)] group-hover:text-[var(--app-accent-text)] group-hover:translate-x-0.5 transition-all" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
