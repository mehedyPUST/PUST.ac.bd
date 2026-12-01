'use client';

import {
  ArrowLeftRight,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  Receipt,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { RoleContextOption } from '../../lib/roleContext';
import { deduplicateById } from '../../lib/listKeys';
import type {
  AuthUser,
  BookmarkRecord,
  NoticeRecord,
  PaymentReceiptRecord,
  StudentRecord,
  UserRole,
} from '../../types/pust';
import { ROLE_LABELS, type PortalTab, type PortalTabItem } from './portalMeta';
import { AccountSecurityPasswordCard } from './AccountSecurityPasswordCard';
import { PORTAL_ROLE } from './portalTheme';

interface PortalProfilePanelProps {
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
  onUserChange?: (user: AuthUser) => void;
  onSelectTab: (tab: PortalTab) => void;
  onOpenReceipt: (receipt: PaymentReceiptRecord) => void;
  onNavigateVerify: () => void;
  onRemoveBookmark: (itemId: string) => Promise<void>;
  onViewDepartment?: (departmentCode: string) => void;
}

const ROLE_SCOPE_DESCRIPTIONS: Record<UserRole, string> = {
  student:
    'Manage your academic record, digital library card, residential hall allotment and dues, semester examination forms, fee receipts, and four-office graduation clearances.',
  teacher:
    'Review your departmental roster, manage assigned courses and marksheets, publish course circulars, and maintain your verified public faculty directory profile.',
  chairman:
    'Lead departmental approvals, issue student signup tokens, verify library and exam forms, oversee departmental notices, and grant Chairman clearances.',
  library:
    'Verify Chairman-sealed library applications, issue digital and physical library cards, track book loans, and clear graduating students.',
  hall:
    'Publish residential hall vacancy circulars, allot seats, reconcile hall dues, and sign Hall clearances for graduating residents.',
  proctor:
    'Review student conduct and disciplinary standing across departments and issue Proctorial clearances.',
  registrar:
    'Oversee university-wide student records, review inquiries, publish central circulars, and audit governance actions.',
  vc:
    'Monitor institutional student records, executive notices, examinations, and campus-wide governance audit logs.',
  dean:
    'Oversee faculty-level student academic standing, examination schedules, and inter-departmental requests across constituent departments.',
  advisor:
    'Guide student welfare, counselling requests, and advisory notices across assigned cohorts.',
  admin:
    'Full institutional oversight across user approvals, departmental tokens, payment gateways, public CMS content, examinations, and final certificate issuance.',
};

export function PortalProfilePanel({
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
  onUserChange,
  onSelectTab,
  onOpenReceipt,
  onNavigateVerify,
  onRemoveBookmark,
  onViewDepartment,
}: PortalProfilePanelProps) {
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const quickTabs = portalTabs.filter((t) => t.id !== 'profile' && t.id !== 'overview').slice(0, 4);
  const mustChangePassword = Boolean(user.mustChangePassword);

  return (
    <div className="space-y-6">
      {mustChangePassword && (
        <AccountSecurityPasswordCard user={user} onUserChange={onUserChange} />
      )}

      {/* Unified Identity & Institutional Credentials Card */}
      <div className={`${PORTAL_ROLE.card} rounded-lg overflow-hidden shadow-2xs`}>
        <div
          className={`${PORTAL_ROLE.cardSubtle} border-x-0 border-t-0 px-5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3`}
        >
          <div className={`flex items-center gap-2.5 text-xs font-mono ${PORTAL_ROLE.secondary}`}>
            <span
              className={`px-2 py-0.5 rounded font-semibold uppercase tracking-wider ${PORTAL_ROLE.badgeBrand}`}
            >
              {ROLE_LABELS[user.role]}
            </span>
            <span aria-hidden="true">·</span>
            <span className={`tabular-nums font-medium ${PORTAL_ROLE.heading}`}>
              ID {user.academicId}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={mustChangePassword}
              onClick={() => onSelectTab('overview')}
              className={`min-h-[44px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} text-xs font-medium whitespace-nowrap cursor-pointer`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            {onViewDepartment &&
              user.departmentCode &&
              !['ADMIN', 'REG', 'LIB', 'HALL', 'PROCTOR'].includes(user.departmentCode) && (
                <button
                  type="button"
                  onClick={() => onViewDepartment(user.departmentCode)}
                  className={`min-h-[44px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} text-xs font-medium whitespace-nowrap cursor-pointer`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Dept Page</span>
                </button>
              )}
            <button
              type="button"
              onClick={onNavigateVerify}
              className={`min-h-[44px] sm:min-h-0 sm:h-8 px-3 inline-flex items-center gap-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} text-xs font-medium whitespace-nowrap cursor-pointer`}
            >
              <ShieldCheck className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconMetric}`} />
              <span>Verify Registry</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-start gap-3 sm:gap-4">
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg ${PORTAL_ROLE.heroCard} font-serif text-lg sm:text-xl font-semibold flex items-center justify-center shrink-0 shadow-xs`}
              >
                {initials || 'PU'}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading} leading-tight`}>
                    {user.name}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeTint}`}
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
                    <span>{user.approvalStatus.toUpperCase()}</span>
                  </span>
                </div>
                <p className={`text-sm font-medium ${PORTAL_ROLE.body}`}>
                  {user.designation || ROLE_LABELS[user.role]} · {user.officeName || user.departmentCode}
                </p>
                <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} truncate`}>{user.email}</p>
              </div>
            </div>

            <p className={`text-sm ${PORTAL_ROLE.body} leading-relaxed prose-justify`}>
              {ROLE_SCOPE_DESCRIPTIONS[user.role]}
            </p>

            {roleContexts.length > 1 && onSwitchRole && (
              <div className={`rounded-xl ${PORTAL_ROLE.calloutHonor} p-3.5 space-y-2.5`}>
                <p className={`text-xs font-semibold ${PORTAL_ROLE.heading} flex items-center gap-1.5`}>
                  <ArrowLeftRight className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconHonor}`} />
                  <span>Assigned Roles &amp; Appointments ({roleContexts.length})</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {roleContexts.map((ctx) => {
                    const isActive = ctx.key === activeRoleKey;
                    return (
                      <button
                        key={ctx.key}
                        type="button"
                        disabled={mustChangePassword || switchingRole || isActive}
                        onClick={() => onSwitchRole(ctx.key)}
                        className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs ${
                          isActive
                            ? `${PORTAL_ROLE.btnPrimary} font-semibold cursor-default`
                            : `${PORTAL_ROLE.btnNeutral} cursor-pointer`
                        }`}
                      >
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{ctx.title}</span>
                        <span
                          className={`font-mono text-[10px] ${
                            isActive ? 'opacity-80' : PORTAL_ROLE.secondary
                          }`}
                        >
                          ({ctx.scopeLabel})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <dl
            className={`lg:col-span-5 rounded-xl ${PORTAL_ROLE.cardSubtle} divide-y ${PORTAL_ROLE.dividerSubtle} text-xs`}
          >
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className={`font-mono uppercase tracking-wider ${PORTAL_ROLE.secondary} shrink-0`}>
                Academic / ID
              </dt>
              <dd
                className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums text-right truncate`}
              >
                {user.academicId}
              </dd>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className={`font-mono uppercase tracking-wider ${PORTAL_ROLE.secondary} shrink-0`}>
                Unit / Dept
              </dt>
              <dd className={`font-mono font-medium ${PORTAL_ROLE.heading} text-right truncate`}>
                {user.officeCode || user.departmentCode}
              </dd>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className={`font-mono uppercase tracking-wider ${PORTAL_ROLE.secondary} shrink-0`}>
                Hall / Office
              </dt>
              <dd className={`font-medium ${PORTAL_ROLE.heading} text-right truncate`}>
                {studentSelf?.hallName || user.hallAffiliation || 'Academic Block'}
              </dd>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className={`font-mono uppercase tracking-wider ${PORTAL_ROLE.secondary} shrink-0`}>
                {user.role === 'student' ? 'Session' : 'Role Scope'}
              </dt>
              <dd className={`font-mono ${PORTAL_ROLE.body} tabular-nums text-right truncate`}>
                {user.session ||
                  (user.assignedSessions && user.assignedSessions.length > 0
                    ? user.assignedSessions.join(', ')
                    : ROLE_LABELS[user.role])}
              </dd>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <dt className={`font-mono uppercase tracking-wider ${PORTAL_ROLE.secondary} shrink-0`}>
                Account Created
              </dt>
              <dd className={`font-mono ${PORTAL_ROLE.body} tabular-nums text-right truncate`}>
                {user.createdAt?.slice(0, 10) || 'Verified'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Uniform 4-Column Quantitative Standing Strip */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {user.role === 'student' ? (
          <>
            <div className={`rounded-xl ${PORTAL_ROLE.heroCard} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.onDarkMuted}`}>
                Academic ID &amp; Session
              </dt>
              <dd className={`font-serif text-xl font-medium ${PORTAL_ROLE.onDark} tabular-nums`}>
                {studentSelf?.academicId || user.academicId}
              </dd>
              <dd className={`font-mono text-xs ${PORTAL_ROLE.onDarkMuted} tabular-nums`}>
                {user.departmentCode} · {studentSelf?.session || user.session || 'Active'}
              </dd>
            </div>
            <div className={`rounded-xl ${PORTAL_ROLE.calloutWarning} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Cumulative Standing
              </dt>
              <dd className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                {studentSelf ? `CGPA ${studentSelf.cgpa.toFixed(2)}` : loadingStudents ? '...' : 'Syncing'}
              </dd>
              <dd className={`text-xs ${PORTAL_ROLE.body} tabular-nums`}>
                {studentSelf
                  ? `Semester ${studentSelf.currentSemester} (${studentSelf.completedSemesters}/8 completed)`
                  : 'Fetching academic record'}
              </dd>
            </div>
            <div className={`rounded-xl ${PORTAL_ROLE.calloutHonor} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Hall &amp; Seat
              </dt>
              <dd className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading} truncate`}>
                {studentSelf?.hallName || user.hallAffiliation}
              </dd>
              <dd className={`font-mono text-xs ${PORTAL_ROLE.body} tabular-nums truncate`}>
                {studentSelf?.seatNumber || 'Seat pending verification'}
              </dd>
            </div>
            <div className={`rounded-xl ${PORTAL_ROLE.calloutMetric} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Conduct &amp; Results
              </dt>
              <dd className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
                {studentSelf?.disciplinaryStatus || 'Clear'}
              </dd>
              <dd className={`text-xs ${PORTAL_ROLE.body} truncate`}>
                {studentSelf?.allResultsPublished ? 'All 8 results published' : 'Coursework in progress'}
              </dd>
            </div>
          </>
        ) : (
          <>
            <div className={`rounded-xl ${PORTAL_ROLE.heroCard} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.onDarkMuted}`}>
                Assigned Unit
              </dt>
              <dd className={`font-serif text-xl font-medium ${PORTAL_ROLE.onDark} truncate`}>
                {user.officeCode || user.departmentCode}
              </dd>
              <dd className={`text-xs ${PORTAL_ROLE.onDarkMuted} truncate`}>
                {user.officeName || user.hallAffiliation || 'University Unit'}
              </dd>
            </div>
            <div className={`rounded-xl ${PORTAL_ROLE.calloutWarning} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Visible Student Records
              </dt>
              <dd className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                {loadingStudents ? '...' : studentsCount}
              </dd>
              <dd className={`text-xs ${PORTAL_ROLE.body} truncate`}>
                Authorized directory scope
              </dd>
            </div>
            <div className={`rounded-xl ${PORTAL_ROLE.calloutHonor} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Targeted Circulars
              </dt>
              <dd className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                {targetedNotifications.length}
              </dd>
              <dd className={`text-xs ${PORTAL_ROLE.body} truncate`}>Active notices in scope</dd>
            </div>
            <div className={`rounded-xl ${PORTAL_ROLE.calloutMetric} p-4 sm:p-5 flex flex-col justify-between gap-1.5`}>
              <dt className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Saved Bookmarks
              </dt>
              <dd className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                {bookmarks.length}
              </dd>
              <dd className={`text-xs ${PORTAL_ROLE.body} truncate`}>Pinned items across site</dd>
            </div>
          </>
        )}
      </dl>

      {/* Aligned 12-Column Details & Activity Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-6">
          {user.role === 'student' && !studentSelf ? (
            <div className={`${PORTAL_ROLE.card} rounded-lg p-5 sm:p-6 space-y-3 shadow-2xs`}>
              <div className={`flex items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                  Academic &amp; Administrative Remarks
                </h3>
                <span className={`font-mono text-xs ${PORTAL_ROLE.secondary}`}>
                  {loadingStudents ? 'Syncing...' : 'Official Ledger'}
                </span>
              </div>
              <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                {loadingStudents
                  ? 'Fetching your Chairman, Proctor, and Admin remarks and admission documents...'
                  : 'No remarks or verified packet synced yet.'}
              </p>
            </div>
          ) : user.role === 'student' && studentSelf ? (
            <>
              <div className={`${PORTAL_ROLE.card} rounded-lg p-5 sm:p-6 space-y-4 shadow-2xs`}>
                <div className={`flex items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                    Academic &amp; Administrative Remarks
                  </h3>
                  <span className={`font-mono text-xs ${PORTAL_ROLE.secondary}`}>Official Ledger</span>
                </div>
                <dl className={`divide-y ${PORTAL_ROLE.dividerSubtle} text-xs sm:text-sm`}>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                    <dt
                      className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} sm:w-36 shrink-0 pt-0.5`}
                    >
                      Chairman Note
                    </dt>
                    <dd className={`${PORTAL_ROLE.body} prose-justify flex-1`}>
                      {studentSelf.chairmanNotes || 'No remarks recorded.'}
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                    <dt
                      className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} sm:w-36 shrink-0 pt-0.5`}
                    >
                      Admin Office
                    </dt>
                    <dd className={`${PORTAL_ROLE.body} prose-justify flex-1`}>
                      {studentSelf.adminNotes || 'No remarks recorded.'}
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                    <dt
                      className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} sm:w-36 shrink-0 pt-0.5`}
                    >
                      Proctor Note
                    </dt>
                    <dd className={`${PORTAL_ROLE.body} prose-justify flex-1`}>
                      {studentSelf.disciplinaryNotes || 'Clear standing.'}
                    </dd>
                  </div>
                  <div className="py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                    <dt
                      className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} sm:w-36 shrink-0`}
                    >
                      Phone Contact
                    </dt>
                    <dd className={`font-mono text-xs ${PORTAL_ROLE.heading} tabular-nums`}>
                      {studentSelf.phone || 'On institutional file'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className={`${PORTAL_ROLE.card} rounded-lg p-5 sm:p-6 space-y-4 shadow-2xs`}>
                <div className={`flex items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
                  <div className="flex items-center gap-2">
                    <FileCheck2 className={`w-4 h-4 ${PORTAL_ROLE.iconHonor}`} />
                    <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                      Verified Admission Documents
                    </h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeTint}`}>
                    Verified Packet
                  </span>
                </div>
                <p className={`text-xs sm:text-sm ${PORTAL_ROLE.body} leading-relaxed`}>
                  {studentSelf.admissionDocuments.length > 0
                    ? studentSelf.admissionDocuments.join(' · ')
                    : 'Admission packet verified on file.'}
                </p>
                {studentSelf.digitalDocuments && studentSelf.digitalDocuments.length > 0 && (
                  <div className={`rounded-xl ${PORTAL_ROLE.cardSubtle} divide-y ${PORTAL_ROLE.dividerSubtle} overflow-hidden`}>
                    {studentSelf.digitalDocuments.map((dd, i) => (
                      <div
                        key={`${dd.fileName}-${i}`}
                        className={`px-4 py-2.5 ${PORTAL_ROLE.row} text-xs font-mono ${PORTAL_ROLE.body} flex flex-wrap items-center justify-between gap-2`}
                      >
                        <span className={`font-medium ${PORTAL_ROLE.heading} truncate min-w-0`}>
                          {dd.fileName}
                        </span>
                        <span className={`${PORTAL_ROLE.secondary} tabular-nums shrink-0`}>
                          {dd.sizeLabel} · {dd.verifiedHash}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className={`${PORTAL_ROLE.card} rounded-lg p-5 sm:p-6 space-y-4 shadow-2xs`}>
              <div className={`flex items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                  Authorized Modules &amp; Quick Navigation
                </h3>
                <span className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
                  {portalTabs.length} tabs
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quickTabs.map((tab, idx) => {
                  const Icon = tab.icon;
                  const badgeTone =
                    idx % 4 === 0
                      ? PORTAL_ROLE.badgeWarning
                      : idx % 4 === 1
                        ? PORTAL_ROLE.badgeHonor
                        : idx % 4 === 2
                          ? PORTAL_ROLE.badgeMetric
                          : PORTAL_ROLE.badgeTintStrong;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      disabled={mustChangePassword}
                      onClick={() => onSelectTab(tab.id)}
                      className={`h-full text-left p-4 rounded-xl ${PORTAL_ROLE.cardSubtle} ${PORTAL_ROLE.row} border transition-colors flex items-center justify-between gap-3 group cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-lg ${badgeTone} flex items-center justify-center shrink-0`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className={`font-serif text-sm font-medium ${PORTAL_ROLE.heading} truncate`}>
                            {tab.label}
                          </p>
                          <p className={`text-xs ${PORTAL_ROLE.secondary} truncate mt-0.5`}>
                            {mustChangePassword ? 'Unlock after password update' : tab.desc}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className={`w-4 h-4 ${PORTAL_ROLE.secondary} shrink-0`} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Rail: Saved Bookmarks & Digital Receipts */}
        <div className="xl:col-span-5 space-y-6">
          <div className={`${PORTAL_ROLE.card} rounded-lg p-5 sm:p-6 space-y-4 shadow-2xs`}>
            <div className={`flex items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
              <div className="flex items-center gap-2">
                <Bookmark className={`w-4 h-4 ${PORTAL_ROLE.iconWarning}`} />
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                  Saved Bookmarks
                </h3>
              </div>
              <span className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
                {bookmarks.length}
              </span>
            </div>

            {bookmarks.length === 0 ? (
              <p className={`text-xs ${PORTAL_ROLE.body} leading-relaxed`}>
                No saved bookmarks yet. Bookmark departments or notices across the website for quick access.
              </p>
            ) : (
              <div className={`rounded-xl ${PORTAL_ROLE.cardSubtle} divide-y ${PORTAL_ROLE.dividerSubtle} overflow-hidden text-xs`}>
                {deduplicateById(bookmarks).map((b, idx) => (
                  <div
                    key={b.id || `bookmark-${idx}`}
                    className={`px-3.5 py-3 flex items-center justify-between gap-3 ${PORTAL_ROLE.row}`}
                  >
                    <div className="min-w-0">
                      <p className={`font-medium ${PORTAL_ROLE.heading} truncate`}>{b.title}</p>
                      <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} truncate mt-0.5`}>
                        {b.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onRemoveBookmark(b.itemId)}
                      aria-label="Remove bookmark"
                      className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 inline-flex items-center justify-center rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer shrink-0`}
                    >
                      <Trash2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconDanger}`} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(user.role === 'student' || user.role === 'admin') && receipts.length > 0 && (
            <div className={`${PORTAL_ROLE.card} rounded-lg p-5 sm:p-6 space-y-4 shadow-2xs`}>
              <div className={`flex items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
                <div className="flex items-center gap-2">
                  <Receipt className={`w-4 h-4 ${PORTAL_ROLE.iconUrgent}`} />
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                    Recent Payment Receipts
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onNavigateVerify}
                  className={`min-h-[44px] sm:min-h-0 px-2 inline-flex items-center text-xs font-medium ${PORTAL_ROLE.link} cursor-pointer`}
                >
                  Verify →
                </button>
              </div>
              <div className={`rounded-xl ${PORTAL_ROLE.cardSubtle} divide-y ${PORTAL_ROLE.dividerSubtle} overflow-hidden text-xs`}>
                {deduplicateById(receipts).slice(0, 4).map((r, idx) => (
                  <div
                    key={r.id || `receipt-${idx}`}
                    className={`px-3.5 py-3 flex items-center justify-between gap-3 ${PORTAL_ROLE.row}`}
                  >
                    <div className="min-w-0">
                      <p className={`font-medium ${PORTAL_ROLE.heading} truncate`}>{r.title}</p>
                      <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums truncate mt-0.5`}>
                        {r.receiptNo} · BDT {r.amountBdt.toLocaleString('en-US')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(r)}
                      className={`min-h-[44px] sm:min-h-0 sm:h-8 px-3 sm:px-2.5 rounded-lg ${PORTAL_ROLE.btnOutline} text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0`}
                    >
                      Receipt
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {!mustChangePassword && (
        <AccountSecurityPasswordCard user={user} onUserChange={onUserChange} />
      )}
    </div>
  );
}
