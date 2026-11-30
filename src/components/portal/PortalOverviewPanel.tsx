'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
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

const MODULE_TONE_CLASSES = [
  'portal-tone-amber',
  'portal-tone-violet',
  'portal-tone-emerald',
  'portal-tone-blue',
  'portal-tone-teal',
];

const MODULE_ICON_CLASSES = [
  'portal-kpi-amber-icon',
  'portal-kpi-violet-icon',
  'portal-kpi-brand-icon',
  'portal-kpi-info-icon',
  'portal-kpi-brand-icon',
];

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
  const noticeScopeTotal = Math.max(totalNoticesCount ?? targetedNotifications.length, targetedNotifications.length, 1);
  const noticeCoveragePct = Math.min(
    100,
    Math.round((targetedNotifications.length / noticeScopeTotal) * 100)
  );
  const roleContextCount = Math.max(roleContexts.length, 1);
  const bookmarkFillPct = Math.min(100, Math.max(bookmarks.length > 0 ? 18 : 0, bookmarks.length * 20));
  const approvalBacklogPct = Math.min(100, pendingFacultyRequestsCount * 20);

  const isReviewRole = user.role === 'admin' || user.role === 'chairman';
  const hasPendingQueue = isReviewRole && pendingFacultyRequestsCount > 0;

  return (
    <div className="space-y-3.5">
      {/* Band 1: Slim Outlined Workspace Banner Strip */}
      <section
        aria-label="Workspace summary banner"
        className={`rounded-2xl border border-[var(--app-accent-border)]/85 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-3.5 ${PORTAL_ROLE.card}`}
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
          <h1 className={`font-serif text-[17px] sm:text-xl font-bold tracking-tight leading-snug text-left ${PORTAL_ROLE.heading}`}>
            {user.officeName
              ? `${user.officeName} — Campus Workspace`
              : `PUST ${user.departmentCode} — Digital Campus Workspace`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user.role === 'admin' && onAddCoAdmin && (
            <button
              type="button"
              onClick={onAddCoAdmin}
              className={`min-h-[44px] sm:min-h-0 sm:h-9 flex-1 sm:flex-initial justify-center inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 ${PORTAL_ROLE.btnPrimary}`}
            >
              <ShieldPlus className="w-3.5 h-3.5" />
              <span>Add Co-Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateVerify}
            className={`min-h-[44px] sm:min-h-0 sm:h-9 flex-1 sm:flex-initial justify-center inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 ${PORTAL_ROLE.chromeBtn}`}
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconMetric}`} />
            <span>Verify Documents</span>
          </button>
        </div>
      </section>

      {/* Multi-Role Switcher Strip (shown only when user holds multiple appointments) */}
      {roleContexts.length > 1 && onSwitchRole && (
        <div className={`rounded-2xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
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
                  className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

      {/* Band 2: 4 Primary Color-Coded KPI Stat Cards */}
      <dl className="grid grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
        {user.role === 'student' && studentSelf ? (
          <>
            <div className={`${PORTAL_ROLE.kpiBrand} p-3.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Cumulative CGPA</dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-brand-icon shadow-2xs">
                  <GraduationCap className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[26px] font-bold portal-kpi-brand-value tabular-nums leading-none">
                  {studentSelf.cgpa.toFixed(2)}
                </dd>
                <p className={`text-xs mt-2 text-left ${PORTAL_ROLE.secondary}`}>
                  {studentSelf.departmentCode} · 4.00 academic scale
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiInfo} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Current Semester</dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-info-icon shadow-2xs">
                  <BookOpen className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[26px] font-bold portal-kpi-info-value tabular-nums leading-none">
                  Sem {semesterNum}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / 8</span>
                </dd>
                <p className={`text-xs mt-2 text-left ${PORTAL_ROLE.secondary}`}>
                  {degreeProgressPct}% degree milestones
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiAmber} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Settled Payments</dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-amber-icon shadow-2xs">
                  <Receipt className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[26px] font-bold portal-kpi-amber-value tabular-nums leading-none">
                  ৳{totalSettledBdt.toLocaleString('en-US')}
                </dd>
                <p className={`text-xs mt-2 tabular-nums text-left ${PORTAL_ROLE.secondary}`}>
                  {receipts.length} verified fee receipt(s)
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiViolet} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Hall &amp; Conduct</dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-violet-icon shadow-2xs">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="text-lg sm:text-xl font-bold portal-kpi-violet-value leading-none truncate">
                  {studentSelf.disciplinaryStatus}
                </dd>
                <p className={`text-xs mt-2 truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {studentSelf.hallName} · {studentSelf.seatNumber}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={`${PORTAL_ROLE.kpiBrand} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Student Records</dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-brand-icon shadow-2xs">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[26px] font-bold portal-kpi-brand-value tabular-nums leading-none">
                  {loadingStudents ? '...' : studentsCount.toLocaleString('en-US')}
                </dd>
                <p className={`text-xs mt-2 text-left ${PORTAL_ROLE.secondary}`}>
                  Scoped to {user.departmentCode} ledger
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiInfo} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Targeted Circulars</dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-info-icon shadow-2xs">
                  <Bell className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[26px] font-bold portal-kpi-info-value tabular-nums leading-none">
                  {targetedNotifications.length}
                </dd>
                <p className={`text-xs mt-2 truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {targetedNotifications[0]?.publishedAt
                    ? `Latest ${targetedNotifications[0].publishedAt}`
                    : `Central & ${user.departmentCode}`}
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiAmber} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Assigned Unit</dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-amber-icon shadow-2xs">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[26px] font-bold portal-kpi-amber-value leading-none truncate">
                  {user.officeCode || user.departmentCode}
                </dd>
                <p className={`text-xs mt-2 truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {user.designation || ROLE_LABELS[user.role]}
                </p>
              </div>
            </div>

            <div className={`${PORTAL_ROLE.kpiViolet} p-4 sm:p-5 flex flex-col justify-between gap-3`}>
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>
                  {isReviewRole
                    ? 'Profile Approvals'
                    : user.role === 'teacher'
                    ? 'Directory Claim'
                    : 'Active Modules'}
                </dt>
                <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 portal-kpi-violet-icon shadow-2xs">
                  <ClipboardCheck className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[26px] font-bold portal-kpi-violet-value tabular-nums leading-none">
                  {isReviewRole
                    ? pendingFacultyRequestsCount
                    : user.role === 'teacher'
                    ? user.claimedFacultyMemberId
                      ? 'Claimed'
                      : 'Pending'
                    : quickModules.length}
                </dd>
                <p className={`text-xs mt-2 tabular-nums text-left ${PORTAL_ROLE.secondary}`}>
                  {isReviewRole
                    ? 'Pending faculty review requests'
                    : `${bookmarks.length} saved bookmark(s)`}
                </p>
              </div>
            </div>
          </>
        )}
      </dl>

      {/* Band 3: 4 Secondary Progress & Tracking Cards */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
        {user.role === 'student' && studentSelf ? (
          <>
            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Degree Milestone Progress
                </p>
                <GraduationCap className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconBrand}`} />
              </div>
              <div className="space-y-2">
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {semesterNum}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / 8 semesters</span>
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${degreeProgressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Standing vs 4.00 Scale
                </p>
                <Award className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconHonor}`} />
              </div>
              <div className="space-y-2">
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {studentSelf.cgpa.toFixed(2)}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / 4.00</span>
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-[var(--app-info)]"
                    style={{ width: `${cgpaPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Targeted Notice Feed
                </p>
                <Bell className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconWarning}`} />
              </div>
              <div>
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {targetedNotifications.length}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> active circulars</span>
                </p>
                <p className={`text-[11px] mt-1 truncate text-left ${PORTAL_ROLE.secondary}`}>
                  Scoped to {studentSelf.departmentCode} &amp; central board
                </p>
              </div>
            </div>

            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Saved Bookmarks
                </p>
                <Bookmark className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconBrand}`} />
              </div>
              <div className="space-y-2">
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {bookmarks.length}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> saved items</span>
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${bookmarkFillPct}%` }}
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Circular Scope Coverage
                </p>
                <Bell className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconBrand}`} />
              </div>
              <div className="space-y-2">
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {targetedNotifications.length}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> / {noticeScopeTotal} notices</span>
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${noticeCoveragePct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Approval Queue Load
                </p>
                <Clock className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconWarning}`} />
              </div>
              <div className="space-y-2">
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {pendingFacultyRequestsCount}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> pending review</span>
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-[var(--app-highlight)]"
                    style={{ width: `${approvalBacklogPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Active Appointments
                </p>
                <Layers className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconHonor}`} />
              </div>
              <div>
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {roleContextCount}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> active role context(s)</span>
                </p>
                <p className={`text-[11px] mt-1 truncate text-left ${PORTAL_ROLE.secondary}`}>
                  Primary: {ROLE_LABELS[user.role]}
                </p>
              </div>
            </div>

            <div className={`rounded-xl p-4 flex flex-col justify-between gap-2.5 ${PORTAL_ROLE.card}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-medium truncate ${PORTAL_ROLE.secondary}`}>
                  Workspace Tools &amp; Pins
                </p>
                <FileCheck2 className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconBrand}`} />
              </div>
              <div className="space-y-2">
                <p className={`font-mono text-base sm:text-lg font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
                  {quickModules.length}
                  <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}> modules · {bookmarks.length} pinned</span>
                </p>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
                    style={{ width: `${Math.min(100, quickModules.length * 10)}%` }}
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Band 4: Dual Equal Operational Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
        {/* Left Operational Card: Queue & Approvals */}
        <section
          aria-label="Workspace queues and status"
          className={`rounded-2xl p-5 flex flex-col justify-between gap-4 ${PORTAL_ROLE.card} ${
            hasPendingQueue ? 'border-[var(--app-chip-gold-border)]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
              Workspace Queue &amp; Approvals
            </h2>
            <span className={`font-mono text-xs tabular-nums ${PORTAL_ROLE.secondary}`}>
              {isReviewRole
                ? `${pendingFacultyRequestsCount} active`
                : user.role === 'teacher'
                ? user.claimedFacultyMemberId
                  ? '1 claimed'
                  : '1 action'
                : '0 blocking'}
            </span>
          </div>

          {hasPendingQueue && onReviewFacultyRequests ? (
            <div className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${PORTAL_ROLE.calloutWarning}`}>
              <div className="flex items-start gap-2.5 min-w-0">
                <Clock className={`w-4 h-4 shrink-0 mt-0.5 ${PORTAL_ROLE.iconWarning}`} />
                <div className="min-w-0 space-y-0.5">
                  <p className={`text-xs sm:text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                    {pendingFacultyRequestsCount} Faculty Profile Request
                    {pendingFacultyRequestsCount > 1 ? 's' : ''} Pending
                  </p>
                  <p className={`text-xs text-left ${PORTAL_ROLE.secondary}`}>
                    Submitted faculty profile updates or directory claims are awaiting review.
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
          ) : user.role === 'teacher' ? (
            <div className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${PORTAL_ROLE.calloutHonor}`}>
              <div className="space-y-0.5">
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
          ) : (
            <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)]/35 px-4 py-10 text-center">
              <p className={`text-xs sm:text-sm ${PORTAL_ROLE.secondary}`}>
                No urgent approval queues are currently pending in your workspace.
              </p>
            </div>
          )}
        </section>

        {/* Right Operational Card: Clean Hairline List with Unboxed Right Status */}
        <section
          aria-label="Recent notices and portal records"
          className={`rounded-2xl p-5 flex flex-col gap-3 border-[var(--app-accent-border)]/75 ${PORTAL_ROLE.card}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
              {rightPanelTab === 'notices'
                ? 'Recent Circulars & Notices'
                : receipts.length > 0
                ? 'Payment Receipts'
                : 'Saved Bookmarks'}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 max-w-full">
              <div className={`inline-flex flex-wrap max-w-full items-center p-0.5 rounded-lg ${PORTAL_ROLE.tabBar}`}>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('notices')}
                  className={`min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    rightPanelTab === 'notices' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  Notices ({targetedNotifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('records')}
                  className={`min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    rightPanelTab === 'records' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  {receipts.length > 0
                    ? `Receipts (${receipts.length})`
                    : `Bookmarks (${bookmarks.length})`}
                </button>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--app-accent-text)] tabular-nums">
                {rightPanelTab === 'notices'
                  ? `${targetedNotifications.length}/${noticeScopeTotal}`
                  : receipts.length > 0
                  ? receipts.length
                  : bookmarks.length}
              </span>
            </div>
          </div>

          <div className="flex-1">
            {rightPanelTab === 'notices' ? (
              targetedNotifications.length === 0 ? (
                <div className="py-10 text-center">
                  <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                    No recent circulars targeted to your unit.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-border-default)]">
                  {deduplicateById(targetedNotifications).slice(0, 5).map((n, idx) => (
                    <button
                      key={n.id || `notice-${idx}`}
                      type="button"
                      onClick={() => onOpenNotice(n)}
                      className={`w-full py-2.5 flex items-center justify-between gap-4 text-left -mx-2 px-2 rounded-lg cursor-pointer ${PORTAL_ROLE.row}`}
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
                {deduplicateById(receipts).slice(0, 5).map((r, idx) => (
                  <div
                    key={r.id || `receipt-${idx}`}
                    className={`py-2.5 flex items-center justify-between gap-3 -mx-2 px-2 rounded-lg ${PORTAL_ROLE.row}`}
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
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.link}`}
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
                {deduplicateById(bookmarks).slice(0, 5).map((b, idx) => (
                  <div
                    key={b.id || `bookmark-${idx}`}
                    className={`py-2.5 flex items-center justify-between gap-3 -mx-2 px-2 rounded-lg ${PORTAL_ROLE.row}`}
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
                      className="p-1.5 rounded-lg cursor-pointer shrink-0 text-[var(--app-text-faint)] hover:text-[var(--app-danger-text)] hover:bg-[var(--app-danger-bg)] transition-colors"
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

      {/* Band 5: Bottom Oversight Identity Card & 3-Column Quick Module Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
        {/* Left Bottom Card: Account Standing & Oversight */}
        <section
          aria-label="Account standing and profile summary"
          className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border-[var(--app-accent-border)]/65 ${PORTAL_ROLE.card}`}
        >
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-accent-text)]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {ROLE_LABELS[user.role]} · {user.officeCode || user.departmentCode}
              </span>
            </p>
            <h2 className={`font-serif text-base sm:text-lg font-bold ${PORTAL_ROLE.heading}`}>
              Account Oversight &amp; Identity
            </h2>
          </div>

          <div className="divide-y divide-[var(--color-border-default)] text-xs">
            <div className="py-2 flex items-center justify-between gap-3">
              <span className={PORTAL_ROLE.secondary}>Official Email</span>
              <span className={`font-medium truncate ${PORTAL_ROLE.heading}`}>{user.email}</span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className={PORTAL_ROLE.secondary}>Affiliation / Hall</span>
              <span className={`font-medium truncate ${PORTAL_ROLE.heading}`}>
                {user.hallAffiliation || user.officeName || user.departmentCode}
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className={PORTAL_ROLE.secondary}>Security Standing</span>
              <span className="font-semibold text-[var(--app-accent-text)]">Verified Account</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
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

        {/* Right Bottom Card: 3-Column Tinted Quick Workflow Launchers */}
        <section
          aria-label="Quick workflow launchers"
          className={`rounded-2xl p-5 flex flex-col justify-between gap-3.5 ${PORTAL_ROLE.card}`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
              Active Campus Modules
            </h2>
            <span className={`font-mono text-xs tabular-nums ${PORTAL_ROLE.secondary}`}>
              {quickModules.length} available
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {quickModules.slice(0, 6).map((mod, idx) => {
              const Icon = mod.icon;
              const toneClass = MODULE_TONE_CLASSES[idx % MODULE_TONE_CLASSES.length];
              const iconToneClass = MODULE_ICON_CLASSES[idx % MODULE_ICON_CLASSES.length];
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectTab(mod.id)}
                  className={`group rounded-xl border p-3 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${toneClass}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-xs font-bold leading-snug line-clamp-2 ${PORTAL_ROLE.heading}`}>
                      {mod.label}
                    </p>
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconToneClass}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className={`text-[11px] line-clamp-1 ${PORTAL_ROLE.secondary}`}>
                    {mod.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
