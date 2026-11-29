'use client';

import { useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Bell,
  Bookmark,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  LayoutGrid,
  Receipt,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type { RoleContextOption } from '../../lib/roleContext';
import type {
  AuthUser,
  BookmarkRecord,
  NoticeRecord,
  PaymentReceiptRecord,
  StudentRecord,
} from '../../types/pust';
import {
  ROLE_LABELS,
  VALID_PORTAL_TABS,
  type PortalTab,
  type PortalTabItem,
} from './portalMeta';
import { PORTAL_ROLE } from './portalTheme';

interface PortalOverviewPanelProps {
  user: AuthUser;
  portalTabs: PortalTabItem[];
  studentSelf: StudentRecord | null;
  studentsCount: number;
  loadingStudents: boolean;
  receipts: PaymentReceiptRecord[];
  targetedNotifications: NoticeRecord[];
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
  const moduleCoveragePct = Math.min(
    100,
    Math.max(15, Math.round((portalTabs.length / VALID_PORTAL_TABS.length) * 100))
  );
  const bookmarkRatioPct = Math.min(100, Math.round((bookmarks.length / 8) * 100));

  return (
    <div className="space-y-3">
      {/* Band 1: Emerald-900 / 950 Institutional University Banner */}
      <section
        aria-label="Workspace summary banner"
        className={`rounded-2xl px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${PORTAL_ROLE.banner}`}
      >
        <div className="min-w-0 space-y-1.5">
          <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${PORTAL_ROLE.secondary}`}>
            <span className={`font-semibold ${PORTAL_ROLE.heading}`}>
              {ROLE_LABELS[user.role]} · Active Workspace
            </span>
            <span aria-hidden="true">·</span>
            <span>Unit: {user.officeCode || user.departmentCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">ID: {user.academicId}</span>
            {user.session && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Session: {user.session}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className={`px-2 py-0.5 rounded-full font-semibold tabular-nums ${PORTAL_ROLE.badgeUrgent}`}>
              {targetedNotifications.length} active{' '}
              {targetedNotifications.length === 1 ? 'circular' : 'circulars'}
            </span>
          </div>
          <h2 className={`text-lg sm:text-xl font-bold tracking-tight leading-snug text-left ${PORTAL_ROLE.heading}`}>
            {user.officeName
              ? `${user.officeName} — PUST Digital Campus Workspace`
              : `PUST ${user.departmentCode} — Academic, Administrative & Service Portal`}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user.role === 'admin' && onAddCoAdmin && (
            <button
              type="button"
              onClick={onAddCoAdmin}
              className={`h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${PORTAL_ROLE.btnPrimary}`}
            >
              <ShieldPlus className="w-3.5 h-3.5" />
              <span>Add Co-Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateVerify}
            className={`h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${PORTAL_ROLE.chromeBtn}`}
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconMetric}`} />
            <span>Verify Documents</span>
          </button>
        </div>
      </section>

      {/* Multi-Role Switcher Strip */}
      {roleContexts.length > 1 && onSwitchRole && (
        <div className={`rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${PORTAL_ROLE.card}`}>
          <div className={`flex items-center gap-2 text-xs font-semibold shrink-0 ${PORTAL_ROLE.heading}`}>
            <ArrowLeftRight className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconHonor}`} />
            <span>Active Appointments ({roleContexts.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {roleContexts.map((ctx) => {
              const isActive = ctx.key === activeRoleKey;
              return (
                <button
                  key={ctx.key}
                  type="button"
                  disabled={switchingRole || isActive}
                  onClick={() => onSwitchRole(ctx.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
          </div>
        </div>
      )}

      {/* Band 2: 4 Calibrated Institutional KPI Stat Cards */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {user.role === 'student' && studentSelf ? (
          <>
            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-emerald shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Cumulative CGPA</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-emerald-500 text-white shadow-sm">
                  <GraduationCap className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[28px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums leading-none">
                  {studentSelf.cgpa.toFixed(2)}
                </dd>
                <p className={`text-xs mt-2 text-left ${PORTAL_ROLE.secondary}`}>
                  {studentSelf.departmentCode} · 4.00 grading scale
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-lapis shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Current Semester</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-blue-500 text-white shadow-sm">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[28px] font-bold text-blue-700 dark:text-blue-300 tabular-nums leading-none">
                  Sem {studentSelf.currentSemester}
                </dd>
                <p className={`text-xs mt-2 truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {studentSelf.hallName} · {studentSelf.seatNumber}
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-gold shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Settled Payments</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-500 text-white shadow-sm">
                  <Receipt className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[28px] font-bold text-amber-700 dark:text-amber-300 tabular-nums leading-none">
                  ৳{totalSettledBdt.toLocaleString('en-US')}
                </dd>
                <p className={`text-xs mt-2 tabular-nums text-left ${PORTAL_ROLE.secondary}`}>
                  {receipts.length} verified payment receipt(s)
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-violet shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Conduct Standing</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-violet-500 text-white shadow-sm">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="text-xl sm:text-2xl font-bold leading-none truncate text-violet-800 dark:text-violet-200">
                  {studentSelf.disciplinaryStatus}
                </dd>
                <p className={`text-xs mt-2 text-left ${PORTAL_ROLE.secondary}`}>
                  Proctor &amp; residential clearance status
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-emerald shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Visible Student Records</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-emerald-500 text-white shadow-sm">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[28px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums leading-none">
                  {loadingStudents ? '...' : studentsCount.toLocaleString('en-US')}
                </dd>
                <p className={`text-xs mt-2 text-left ${PORTAL_ROLE.secondary}`}>
                  Scoped to {user.departmentCode} registry
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-rose shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Targeted Circulars</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-orange-500 text-white shadow-sm">
                  <Bell className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[28px] font-bold text-orange-700 dark:text-orange-300 tabular-nums leading-none">
                  {targetedNotifications.length}
                </dd>
                <p className={`text-xs mt-2 text-left ${PORTAL_ROLE.secondary}`}>
                  Central &amp; {user.departmentCode} notices
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-gold shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Assigned Unit</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-500 text-white shadow-sm">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className={`font-mono text-2xl sm:text-[28px] font-bold leading-none truncate text-amber-800 dark:text-amber-200`}>
                  {user.officeCode || user.departmentCode}
                </dd>
                <p className={`text-xs mt-2 truncate text-left ${PORTAL_ROLE.secondary}`}>
                  {user.designation || ROLE_LABELS[user.role]}
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 border border-[var(--app-border)] card-gradient-violet shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <dt className={`text-xs font-medium ${PORTAL_ROLE.secondary}`}>Workspace Modules</dt>
                <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-violet-500 text-white shadow-sm">
                  <LayoutGrid className="w-4 h-4" />
                </span>
              </div>
              <div>
                <dd className="font-mono text-2xl sm:text-[28px] font-bold text-violet-700 dark:text-violet-300 tabular-nums leading-none">
                  {quickModules.length}
                </dd>
                <p className={`text-xs mt-2 tabular-nums text-left ${PORTAL_ROLE.secondary}`}>
                  {bookmarks.length} saved bookmark(s)
                </p>
              </div>
            </div>
          </>
        )}

      </dl>

      {/* Band 3: Unified 4-Cell Operational Summary Strip */}
      <div
        className={`rounded-2xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border-default)] overflow-hidden ${PORTAL_ROLE.card}`}
      >
        {/* Cell 1 */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-medium ${PORTAL_ROLE.body}`}>
              {user.role === 'student' ? 'Degree Term Progress' : 'Role Module Scope'}
            </span>
            <Calendar className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconHonor}`} />
          </div>
          <p className={`font-mono text-base font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
            {user.role === 'student' ? (
              <>
                Sem {semesterNum}{' '}
                <span className={`text-sm font-normal ${PORTAL_ROLE.secondary}`}>/ 8</span>
              </>
            ) : (
              <>
                {portalTabs.length}{' '}
                <span className={`text-sm font-normal ${PORTAL_ROLE.secondary}`}>
                  / {VALID_PORTAL_TABS.length} active
                </span>
              </>
            )}
          </p>
          <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
            <div
              className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressBar}`}
              style={{
                width: `${user.role === 'student' ? degreeProgressPct : moduleCoveragePct}%`,
              }}
            />
          </div>
        </div>

        {/* Cell 2 */}
        <div className="p-4 space-y-1.5">
          <p className={`text-xs font-medium ${PORTAL_ROLE.body}`}>
            Active Notices Feed
          </p>
          <p className={`font-mono text-base font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
            {targetedNotifications.length}{' '}
            <span className={`text-sm font-normal ${PORTAL_ROLE.secondary}`}>circulars</span>
          </p>
          <p className={`text-[11px] text-left ${PORTAL_ROLE.secondary}`}>
            {targetedNotifications[0]?.publishedAt
              ? `Latest published ${targetedNotifications[0].publishedAt}`
              : 'Synced with central notice board'}
          </p>
        </div>

        {/* Cell 3 */}
        <div className="p-4 space-y-1.5">
          <p className={`text-xs font-medium ${PORTAL_ROLE.body}`}>
            {user.role === 'admin' || user.role === 'chairman'
              ? 'Faculty Profile Queue'
              : user.role === 'teacher'
              ? 'Directory Claim Status'
              : 'Receipts & Verification'}
          </p>
          <p className={`font-mono text-base font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
            {user.role === 'admin' || user.role === 'chairman' ? (
              <>
                {pendingFacultyRequestsCount}{' '}
                <span className={`text-sm font-normal ${PORTAL_ROLE.secondary}`}>pending</span>
              </>
            ) : user.role === 'teacher' ? (
              <span
                className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                  user.claimedFacultyMemberId ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                }`}
              >
                {user.claimedFacultyMemberId ? 'Claimed' : 'Action Pending'}
              </span>
            ) : (
              <>
                {receipts.length}{' '}
                <span className={`text-sm font-normal ${PORTAL_ROLE.secondary}`}>receipts</span>
              </>
            )}
          </p>
          <p className={`text-[11px] text-left ${PORTAL_ROLE.secondary}`}>
            {user.role === 'admin' || user.role === 'chairman'
              ? pendingFacultyRequestsCount > 0
                ? 'Awaiting verification in directory'
                : 'No profile approvals waiting'
              : user.role === 'teacher'
              ? user.claimedDepartmentCode || user.departmentCode
              : 'Digital ledger verified on portal'}
          </p>
        </div>

        {/* Cell 4 */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-medium ${PORTAL_ROLE.body}`}>
              Saved Bookmarks
            </span>
            <Bookmark className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconWarning}`} />
          </div>
          <p className={`font-mono text-base font-bold tabular-nums ${PORTAL_ROLE.heading}`}>
            {bookmarks.length}{' '}
            <span className={`text-sm font-normal ${PORTAL_ROLE.secondary}`}>/ 8 pinned</span>
          </p>
          <div className={`h-1.5 w-full rounded-full overflow-hidden ${PORTAL_ROLE.progressTrack}`}>
            <div
              className={`h-full rounded-full transition-all duration-300 ${PORTAL_ROLE.progressFill}`}
              style={{ width: `${Math.max(8, bookmarkRatioPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Band 4: Dual Operational Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 items-start">
        {/* Left Operational Card */}
        <section
          aria-label="Workspace actions and modules"
          className={`rounded-lg overflow-hidden shadow-2xs ${PORTAL_ROLE.card}`}
        >
          <div className={`px-5 py-4 border-b flex items-center justify-between gap-2 ${PORTAL_ROLE.cardSubtle} ${PORTAL_ROLE.dividerSubtle}`}>
            <h3 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
              Workspace Queue &amp; Modules
            </h3>
            <span className={`font-mono text-xs tabular-nums ${PORTAL_ROLE.secondary}`}>
              {quickModules.length} available
            </span>
          </div>

          <div className="p-4 space-y-4">
            {(user.role === 'admin' || user.role === 'chairman') &&
            pendingFacultyRequestsCount > 0 &&
            onReviewFacultyRequests ? (
              <div className={`rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${PORTAL_ROLE.calloutWarning}`}>
                <div className="flex items-start gap-2.5 min-w-0">
                  <Clock className={`w-4 h-4 shrink-0 mt-0.5 ${PORTAL_ROLE.iconWarning}`} />
                  <div className="min-w-0 space-y-0.5">
                    <p className={`text-xs font-semibold ${PORTAL_ROLE.heading}`}>
                      {pendingFacultyRequestsCount} Faculty Profile Request
                      {pendingFacultyRequestsCount > 1 ? 's' : ''} Pending
                    </p>
                    <p className={`text-[11px] text-left ${PORTAL_ROLE.secondary}`}>
                      Review submitted profile updates or new faculty entries.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onReviewFacultyRequests}
                  className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Review</span>
                </button>
              </div>
            ) : user.role === 'teacher' ? (
              <div className={`rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${PORTAL_ROLE.calloutHonor}`}>
                <div className="space-y-0.5">
                  <p className={`text-xs font-semibold ${PORTAL_ROLE.heading}`}>
                    {user.claimedFacultyMemberId
                      ? `Directory Profile Claimed (${user.claimedDepartmentCode || user.departmentCode})`
                      : `Claim Your ${user.departmentCode} Faculty Profile`}
                  </p>
                  <p className={`text-[11px] text-left ${PORTAL_ROLE.secondary}`}>
                    {user.claimedFacultyMemberId
                      ? 'Submit public biography or research edits anytime.'
                      : 'Link your account to your department directory profile.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('profile')}
                  className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${PORTAL_ROLE.btnPrimary}`}
                >
                  <span>{user.claimedFacultyMemberId ? 'Manage' : 'Claim'}</span>
                </button>
              </div>
            ) : (
              <div className={`rounded-md border-dashed px-4 py-3 text-center ${PORTAL_ROLE.cardSubtle}`}>
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  No urgent approval queues are currently blocking your workspace.
                </p>
              </div>
            )}

            {/* Quick Launch List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quickModules.slice(0, 6).map((mod, idx) => {
                const Icon = mod.icon;
                const badgeTone =
                  idx % 3 === 0
                    ? PORTAL_ROLE.badgeWarning
                    : idx % 3 === 1
                    ? PORTAL_ROLE.badgeHonor
                    : PORTAL_ROLE.badgeMetric;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onSelectTab(mod.id)}
                    className={`group text-left rounded-md border px-3.5 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${PORTAL_ROLE.cardSubtle} ${PORTAL_ROLE.row}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${badgeTone}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${PORTAL_ROLE.heading}`}>
                          {mod.label}
                        </p>
                        <p className={`text-[11px] truncate text-left ${PORTAL_ROLE.secondary}`}>
                          {mod.desc}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${PORTAL_ROLE.secondary}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Operational Card */}
        <section
          aria-label="Recent notices and portal records"
          className={`rounded-lg overflow-hidden shadow-2xs ${PORTAL_ROLE.card}`}
        >
          <div className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${PORTAL_ROLE.cardSubtle} ${PORTAL_ROLE.dividerSubtle}`}>
            <div className="flex items-center gap-2">
              <h3 className={`text-sm sm:text-base font-bold ${PORTAL_ROLE.heading}`}>
                {rightPanelTab === 'notices'
                  ? 'Recent Circulars & Notices'
                  : receipts.length > 0
                  ? 'Payment Receipts'
                  : 'Saved Bookmarks'}
              </h3>
            </div>

            <div className="flex items-center gap-2.5">
              <div className={`inline-flex items-center p-0.5 rounded-lg ${PORTAL_ROLE.tabBar}`}>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('notices')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    rightPanelTab === 'notices' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  Notices ({targetedNotifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('records')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    rightPanelTab === 'records' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  {receipts.length > 0
                    ? `Receipts (${receipts.length})`
                    : `Bookmarks (${bookmarks.length})`}
                </button>
              </div>
              <span className={`font-mono text-xs font-semibold px-2 py-0.5 rounded tabular-nums ${PORTAL_ROLE.badgeTint}`}>
                {rightPanelTab === 'notices'
                  ? targetedNotifications.length
                  : receipts.length > 0
                  ? receipts.length
                  : bookmarks.length}
              </span>
            </div>
          </div>

          <div className="px-5 py-2">
            {rightPanelTab === 'notices' ? (
              targetedNotifications.length === 0 ? (
                <div className="py-8 text-center">
                  <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                    No recent circulars targeted to your unit.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-border-default)]">
                  {targetedNotifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => onOpenNotice(n)}
                      className={`w-full py-3 flex items-center justify-between gap-4 text-left -mx-2 px-2 rounded-lg cursor-pointer ${PORTAL_ROLE.row}`}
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
                        View
                      </span>
                    </button>
                  ))}
                </div>
              )
            ) : receipts.length > 0 ? (
              <div className="divide-y divide-[var(--color-border-default)]">
                {receipts.slice(0, 5).map((r) => (
                  <div
                    key={r.id}
                    className={`py-3 flex items-center justify-between gap-3 -mx-2 px-2 rounded-lg ${PORTAL_ROLE.row}`}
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
                      Receipt
                    </button>
                  </div>
                ))}
              </div>
            ) : bookmarks.length === 0 ? (
              <div className="py-8 text-center">
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  No saved bookmarks yet. Bookmark notices or departments across the site for quick access.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-border-default)]">
                {bookmarks.map((b) => (
                  <div
                    key={b.id}
                    className={`py-3 flex items-center justify-between gap-3 -mx-2 px-2 rounded-lg ${PORTAL_ROLE.row}`}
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
                      className={`p-1.5 rounded-lg cursor-pointer shrink-0 ${PORTAL_ROLE.btnDanger}`}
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
