'use client';

import type { CSSProperties } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  GraduationCap,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { RoleContextOption } from '../../lib/roleContext';
import type { AuthUser, StudentRecord } from '../../types/pust';
import { PwaInstallButton } from '../PwaManager';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { RoleSwitcherControl } from './RoleSwitcherControl';
import { ROLE_LABELS, type PortalTab, type PortalTabItem } from './portalMeta';
import { PORTAL_ROLE } from './portalTheme';

interface MobileDashboardLauncherProps {
  user: AuthUser;
  studentSelf?: StudentRecord | null;
  studentsCount?: number;
  loadingStudents?: boolean;
  targetedNotificationsCount?: number;
  pendingRequestsCount?: number;
  mustChangePassword: boolean;
  campusGroupTabs: PortalTabItem[];
  workflowGroupTabs: PortalTabItem[];
  adminGroupTabs: PortalTabItem[];
  adminGroupTitle: string;
  roleContexts: RoleContextOption[];
  activeRoleKey: string;
  switchingRole: boolean;
  refreshingWorkspace: boolean;
  getTabCountBadge: (tabId: PortalTab) => number | null;
  onSelectModule: (tabId: PortalTab) => void;
  onSwitchRole: (roleKey: string) => void;
  onNavigateCampus: (path: string) => void;
  onOpenCmsDirectory?: () => void;
  onRefreshWorkspace: () => void;
  onLogout: () => void;
}

type ChipTone = 'primary' | 'cerulean' | 'gold' | 'teal' | 'emerald' | 'violet' | 'red';

function getTabChipTone(tabId: PortalTab): ChipTone {
  switch (tabId) {
    case 'overview':
    case 'users':
      return 'primary';
    case 'student-dashboard':
    case 'students':
      return 'cerulean';
    case 'exams':
    case 'approvals':
      return 'gold';
    case 'library':
    case 'workflow':
      return 'teal';
    case 'halls':
    case 'profile':
      return 'emerald';
    case 'certificates':
    case 'governance':
      return 'violet';
    case 'audit':
      return 'red';
    default:
      return 'primary';
  }
}

function getChipTileStyle(tone: ChipTone): CSSProperties {
  return {
    backgroundColor: `var(--app-chip-${tone}-bg)`,
    color: `var(--app-chip-${tone}-fg)`,
    borderColor: `var(--app-chip-${tone}-border)`,
  };
}

function getLauncherShortLabel(tab: PortalTabItem): string {
  switch (tab.id) {
    case 'overview':
      return 'Overview';
    case 'student-dashboard':
      return 'Student Hub';
    case 'exams':
      return 'Exams';
    case 'library':
      return 'Library';
    case 'halls':
      return 'Halls';
    case 'certificates':
      return 'Certificates';
    case 'students':
      return 'Students';
    case 'approvals':
      return 'Approvals';
    case 'workflow':
      return 'Workflow';
    case 'users':
      return 'Directory';
    case 'governance':
      return 'CMS & Web';
    case 'audit':
      return 'Audit Log';
    case 'profile':
      return 'My Profile';
    default:
      return tab.label;
  }
}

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

export function MobileDashboardLauncher({
  user,
  studentSelf = null,
  studentsCount = 0,
  loadingStudents = false,
  targetedNotificationsCount = 0,
  pendingRequestsCount = 0,
  mustChangePassword,
  campusGroupTabs,
  workflowGroupTabs,
  adminGroupTabs,
  adminGroupTitle,
  roleContexts,
  activeRoleKey,
  switchingRole,
  refreshingWorkspace,
  getTabCountBadge,
  onSelectModule,
  onSwitchRole,
  onNavigateCampus,
  onOpenCmsDirectory,
  onRefreshWorkspace,
  onLogout,
}: MobileDashboardLauncherProps) {
  const shouldReduceMotion = useReducedMotion();

  const sections = [
    { id: 'campus', title: 'Campus & Services', items: campusGroupTabs },
    { id: 'workflow', title: 'Records & Workflow', items: workflowGroupTabs },
    { id: 'admin', title: adminGroupTitle, items: adminGroupTabs },
  ].filter((sec) => sec.items.length > 0);

  const campusShortcuts = [
    {
      id: 'home',
      label: 'Home',
      path: '/',
      icon: Home,
      tone: 'primary' as ChipTone,
    },
    {
      id: 'depts',
      label: 'Departments',
      path: '/academics/departments',
      icon: GraduationCap,
      tone: 'cerulean' as ChipTone,
    },
    {
      id: 'notices',
      label: 'Notices',
      path: '/notices',
      icon: Bell,
      tone: 'gold' as ChipTone,
    },
    {
      id: 'verify',
      label: 'Verify Docs',
      path: '/verify',
      icon: ShieldCheck,
      tone: 'emerald' as ChipTone,
    },
  ];

  const hasStudentHubTab = campusGroupTabs.some((t) => t.id === 'student-dashboard');
  const isReviewRole = user.role === 'admin' || user.role === 'chairman';

  return (
    <div className="lg:hidden space-y-4">
      {/* Compact User Identity, Glance Summary & Role Switcher Card */}
      <div className={`rounded-2xl p-3.5 space-y-3 ${PORTAL_ROLE.card}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[var(--app-accent-dim)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)] font-bold text-sm flex items-center justify-center shrink-0">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className={`text-sm font-bold truncate text-left leading-tight ${PORTAL_ROLE.heading}`}>
                {user.name}
              </p>
              <p className={`text-[11.5px] font-medium truncate text-left mt-0.5 tabular-nums ${PORTAL_ROLE.secondary}`}>
                {ROLE_LABELS[user.role]} · {user.officeCode || user.departmentCode} · {user.academicId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefreshWorkspace}
            disabled={refreshingWorkspace}
            aria-label="Refresh dashboard data"
            className={`min-w-[44px] min-h-[44px] w-11 h-11 inline-flex items-center justify-center rounded-xl shrink-0 active:scale-95 transition-transform cursor-pointer disabled:opacity-60 ${PORTAL_ROLE.chromeBtn}`}
          >
            <RefreshCw className={`w-4 h-4 ${refreshingWorkspace ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* At-a-Glance Live Snapshot (All Roles) */}
        {!mustChangePassword && user.role === 'student' && (
          <button
            type="button"
            onClick={() => onSelectModule(hasStudentHubTab ? 'student-dashboard' : 'overview')}
            className="w-full min-h-[48px] px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] hover:border-[var(--app-accent-border)] flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="grid grid-cols-2 gap-3 flex-1 min-w-0">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                  CGPA
                </span>
                <span className="font-mono text-sm font-bold text-[var(--app-accent-text)] tabular-nums">
                  {studentSelf ? (
                    <>
                      {studentSelf.cgpa.toFixed(2)}{' '}
                      <span className="text-[11px] font-normal text-[var(--app-text-muted)]">/ 4.00</span>
                    </>
                  ) : loadingStudents ? (
                    '...'
                  ) : (
                    '—'
                  )}
                </span>
              </div>
              <div className="border-l border-[var(--app-border)] pl-3">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)]">
                  Semester
                </span>
                <span className="font-mono text-sm font-bold text-[var(--app-text)] tabular-nums">
                  {studentSelf ? (
                    <>
                      Sem {studentSelf.currentSemester}{' '}
                      <span className="text-[11px] font-normal text-[var(--app-text-muted)]">/ 8</span>
                    </>
                  ) : loadingStudents ? (
                    'Syncing...'
                  ) : (
                    'Active'
                  )}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--app-text-muted)] shrink-0" />
          </button>
        )}

        {!mustChangePassword && isReviewRole && pendingRequestsCount > 0 && (
          <button
            type="button"
            onClick={() => onSelectModule('users')}
            className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left text-xs font-semibold active:scale-[0.99] transition-all cursor-pointer ${PORTAL_ROLE.calloutWarning}`}
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[var(--app-warning-text)]" />
              <span className="truncate">
                {pendingRequestsCount} pending profile {pendingRequestsCount === 1 ? 'request' : 'requests'} to review
              </span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        )}

        {!mustChangePassword && user.role !== 'student' && (() => {
          const primaryStaffTab: PortalTab =
            user.role === 'teacher'
              ? 'profile'
              : user.role === 'library'
              ? 'library'
              : user.role === 'hall'
              ? 'halls'
              : user.role === 'proctor'
              ? 'students'
              : user.role === 'registrar' || user.role === 'vc'
              ? 'governance'
              : user.role === 'dean' || user.role === 'advisor'
              ? 'approvals'
              : 'students';

          const leftMetricLabel =
            user.role === 'teacher'
              ? 'Directory Claim'
              : user.role === 'library'
              ? 'Library Desk'
              : user.role === 'hall'
              ? 'Hall Desk'
              : user.role === 'proctor'
              ? 'Conduct Scope'
              : user.role === 'dean' || user.role === 'advisor'
              ? 'Student Scope'
              : 'Student Records';

          const leftMetricValue =
            user.role === 'teacher'
              ? user.claimedFacultyMemberId
                ? 'Claimed'
                : 'Unclaimed'
              : user.role === 'library' || user.role === 'hall'
              ? user.officeCode || user.departmentCode
              : loadingStudents
              ? '...'
              : studentsCount.toLocaleString('en-US');

          return (
            <button
              type="button"
              onClick={() => onSelectModule(primaryStaffTab)}
              className="w-full min-h-[48px] px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] hover:border-[var(--app-accent-border)] flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-all cursor-pointer"
            >
              <div className="grid grid-cols-2 gap-3 flex-1 min-w-0">
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)] truncate">
                    {leftMetricLabel}
                  </span>
                  <span className="font-mono text-sm font-bold text-[var(--app-accent-text)] tabular-nums truncate block">
                    {leftMetricValue}
                  </span>
                </div>
                <div className="border-l border-[var(--app-border)] pl-3 min-w-0">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--app-text-faint)] truncate">
                    Circulars
                  </span>
                  <span className="font-mono text-sm font-bold text-[var(--app-text)] tabular-nums truncate block">
                    {targetedNotificationsCount} active
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--app-text-muted)] shrink-0" />
            </button>
          );
        })()}

        {roleContexts.length > 1 && (
          <RoleSwitcherControl
            variant="sidebar"
            contexts={roleContexts}
            activeKey={activeRoleKey}
            switching={switchingRole}
            disabled={mustChangePassword}
            onSwitch={onSwitchRole}
          />
        )}

        {mustChangePassword && (
          <button
            type="button"
            onClick={() => onSelectModule('profile')}
            className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-left text-xs font-medium cursor-pointer ${PORTAL_ROLE.calloutWarning}`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="flex-1 text-left">
              Update your temporary password in My Profile to unlock all modules.
            </span>
          </button>
        )}
      </div>

      {/* Grouped Role Module Icon Grids */}
      {sections.map((section) => (
        <div key={section.id} className="space-y-2">
          <div className="px-1 flex items-center justify-between">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--app-text-muted)] text-left">
              {section.title}
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-[var(--app-text-faint)]">
              {section.items.length}
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {section.items.map((tab) => {
              const Icon = tab.icon;
              const isLocked = mustChangePassword && tab.id !== 'profile';
              const countBadge = getTabCountBadge(tab.id);
              const tone = getTabChipTone(tab.id);
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  disabled={isLocked}
                  whileTap={shouldReduceMotion || isLocked ? undefined : { scale: 0.96 }}
                  onClick={() => onSelectModule(tab.id)}
                  className={`relative min-h-[92px] px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-2 border transition-colors ${
                    isLocked
                      ? 'bg-[var(--app-surface-2)] border-[var(--app-border)] opacity-55 cursor-not-allowed'
                      : 'bg-[var(--app-surface)] border-[var(--app-border)] hover:border-[var(--app-accent-border)] shadow-xs cursor-pointer'
                  }`}
                >
                  {countBadge !== null && !isLocked && (
                    <span
                      className={`absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full font-mono text-[10px] font-bold flex items-center justify-center tabular-nums ${PORTAL_ROLE.badgeUrgent}`}
                    >
                      {countBadge}
                    </span>
                  )}
                  {isLocked && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[var(--app-surface-3)] text-[var(--app-text-muted)] flex items-center justify-center"
                    >
                      <Lock className="w-3 h-3" />
                    </span>
                  )}

                  <span
                    style={getChipTileStyle(tone)}
                    className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
                  >
                    <Icon className="w-5 h-5" strokeWidth={2} />
                  </span>

                  <span className="text-[11.5px] font-semibold leading-tight text-center text-[var(--app-text)] line-clamp-2">
                    {getLauncherShortLabel(tab)}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Quick Campus Pages */}
      <div className="space-y-2">
        <div className="px-1 flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--app-text-muted)] text-left">
            University Pages
          </h2>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {campusShortcuts.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <motion.button
                key={shortcut.id}
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                onClick={() => onNavigateCampus(shortcut.path)}
                className="min-h-[80px] px-1.5 py-2.5 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[var(--app-accent-border)] flex flex-col items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span
                  style={getChipTileStyle(shortcut.tone)}
                  className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                >
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </span>
                <span className="text-[11px] font-semibold leading-tight text-center text-[var(--app-text)] truncate max-w-full">
                  {shortcut.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Appearance, App Install & Account Controls */}
      <div className={`rounded-2xl p-3.5 space-y-2.5 ${PORTAL_ROLE.card}`}>
        <ThemeSwitcher variant="drawer" />

        <PwaInstallButton variant="portal" />

        <div className={`grid gap-2 ${onOpenCmsDirectory ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {onOpenCmsDirectory && (
            <button
              type="button"
              onClick={onOpenCmsDirectory}
              className={`min-h-[44px] px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold active:scale-[0.99] transition-all cursor-pointer ${PORTAL_ROLE.chromeBtn}`}
            >
              <LayoutGrid className={`w-4 h-4 shrink-0 ${PORTAL_ROLE.iconHonor}`} />
              <span>CMS Directory</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className={`min-h-[44px] px-3 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold active:scale-[0.99] transition-all cursor-pointer ${PORTAL_ROLE.btnSignout}`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
