'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Award,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  History,
  KeyRound,
  RefreshCw,
  Search,
  ShieldPlus,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { isSafeMediaUrl } from '../../lib/media';
import { AdminFacultyRequestsPanel } from './AdminFacultyRequestsPanel';
import {
  getUniversityOfficeOptions,
  OFFICE_SIGNUP_CATEGORIES,
  type OfficeDirectoryCategory,
} from './portalMeta';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AdministrationOfficeRecord,
  ApprovalStatus,
  AuthUser,
  DepartmentPersonRecord,
  DepartmentRecord,
  UserRole,
} from '../../types/pust';

interface AdminUserDirectoryPanelProps {
  currentUser: AuthUser;
  departments: DepartmentRecord[];
  offices?: AdministrationOfficeRecord[];
  initialAction?: 'create-admin' | 'create-officer' | null;
  initialSection?: 'accounts' | 'existing-profiles' | 'faculty-requests' | null;
  onConsumeInitialAction?: () => void;
  onConsumeInitialSection?: () => void;
  onUsersChanged?: () => void;
  onCmsChange?: () => Promise<void>;
  onSelfUpdated?: (user: AuthUser) => void;
  onPendingFacultyRequestsChange?: (count: number) => void;
}

interface ExistingProfileEntry {
  key: string;
  departmentCode: string;
  departmentName: string;
  departmentBuilding: string;
  group: 'faculty' | 'contractual' | 'officer';
  groupLabel: string;
  member: DepartmentPersonRecord;
  claimedBy: AuthUser | null;
}

type OfficeCatalogGroup =
  | 'Academic Departments'
  | OfficeDirectoryCategory
  | 'Central Administration';

interface OfficeUnitOption {
  key: string;
  group: OfficeCatalogGroup;
  code: string;
  name: string;
  defaultRole: UserRole;
  defaultHallAffiliation: string;
  defaultDesignation?: string;
}

const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  admin: 'University Admin',
  registrar: 'Office / Registrar Officer',
  vc: 'Vice-Chancellor / Pro-VC',
  chairman: 'Department Chairman',
  teacher: 'Faculty / Teacher',
  proctor: 'Proctorial Officer',
  library: 'Library Officer',
  hall: 'Hall Provost / Officer',
  dean: 'Dean of Faculty',
  advisor: 'Student Advisor',
  student: 'Student',
};

const OFFICER_AND_TEACHER_ROLES: UserRole[] = [
  'teacher',
  'chairman',
  'dean',
  'advisor',
  'registrar',
  'vc',
  'proctor',
  'library',
  'hall',
];

const ALL_ROLES: UserRole[] = [
  'admin',
  'registrar',
  'vc',
  'chairman',
  'dean',
  'advisor',
  'teacher',
  'proctor',
  'library',
  'hall',
  'student',
];

function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*';
  const all = upper + lower + digits + symbols;
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < 12) chars.push(pick(all));
  return chars.sort(() => Math.random() - 0.5).join('');
}

function generateTempLoginToken(): string {
  const pool = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += pool[Math.floor(Math.random() * pool.length)];
  }
  return `PUST-TMP-${suffix}`;
}

export function AdminUserDirectoryPanel({
  currentUser,
  departments,
  offices,
  initialAction,
  initialSection,
  onConsumeInitialAction,
  onConsumeInitialSection,
  onUsersChanged,
  onCmsChange,
  onSelfUpdated,
  onPendingFacultyRequestsChange,
}: AdminUserDirectoryPanelProps) {
  const [activeSection, setActiveSection] = useState<
    'accounts' | 'existing-profiles' | 'faculty-requests'
  >(
    initialSection === 'faculty-requests'
      ? 'faculty-requests'
      : initialSection === 'existing-profiles'
      ? 'existing-profiles'
      : 'accounts'
  );
  const [pendingFacultyCount, setPendingFacultyCount] = useState(0);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [liveDepartments, setLiveDepartments] = useState<DepartmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters & View Mode (Accounts)
  const [accountViewMode, setAccountViewMode] = useState<'department' | 'table'>('department');
  const [expandedHistoryDepts, setExpandedHistoryDepts] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'officers' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [unitFilter, setUnitFilter] = useState('ALL');

  // Filters & Preview (Existing Profiles)
  const [profileSearch, setProfileSearch] = useState('');
  const [profileDeptFilter, setProfileDeptFilter] = useState('ALL');
  const [profileGroupFilter, setProfileGroupFilter] = useState<
    'all' | 'faculty' | 'contractual' | 'officer'
  >('all');
  const [profileClaimFilter, setProfileClaimFilter] = useState<'all' | 'claimed' | 'unclaimed'>(
    'all'
  );
  const [previewProfile, setPreviewProfile] = useState<ExistingProfileEntry | null>(null);
  const [linkingProfile, setLinkingProfile] = useState<ExistingProfileEntry | null>(null);

  // Create Officer / Teacher Modal
  const [showCreateOfficerModal, setShowCreateOfficerModal] = useState(false);
  const [officerUnitKey, setOfficerUnitKey] = useState('');
  const [officerRole, setOfficerRole] = useState<UserRole>('teacher');
  const [officerName, setOfficerName] = useState('');
  const [officerDesignation, setOfficerDesignation] = useState('');
  const [officerEmail, setOfficerEmail] = useState('');
  const [officerAcademicId, setOfficerAcademicId] = useState('');
  const [officerDeptCode, setOfficerDeptCode] = useState('');
  const [officerOfficeName, setOfficerOfficeName] = useState('');
  const [officerHallAffiliation, setOfficerHallAffiliation] = useState('Administrative Building');
  const [officerPassword, setOfficerPassword] = useState('');
  const [showOfficerPassword, setShowOfficerPassword] = useState(false);
  const [officerMustChangePassword, setOfficerMustChangePassword] = useState(false);
  const [officerStatus, setOfficerStatus] = useState<ApprovalStatus>('approved');
  const [officerCourses, setOfficerCourses] = useState('');
  const [officerSessions, setOfficerSessions] = useState('');
  const [creatingOfficer, setCreatingOfficer] = useState(false);

  // Create Admin Modal
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminDesignation, setAdminDesignation] = useState('University System Administrator');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminBuilding, setAdminBuilding] = useState('Administrative Building');
  const [adminStatus, setAdminStatus] = useState<ApprovalStatus>('approved');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('teacher');
  const [editDeptCode, setEditDeptCode] = useState('');
  const [editOfficeCode, setEditOfficeCode] = useState('');
  const [editOfficeName, setEditOfficeName] = useState('');
  const [editDesignation, setEditDesignation] = useState('');
  const [editAcademicId, setEditAcademicId] = useState('');
  const [editSession, setEditSession] = useState('');
  const [editHallAffiliation, setEditHallAffiliation] = useState('');
  const [editStatus, setEditStatus] = useState<ApprovalStatus>('approved');
  const [editCourses, setEditCourses] = useState('');
  const [editSessions, setEditSessions] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Reset Password Modal
  const [passwordTarget, setPasswordTarget] = useState<AuthUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetMustChange, setResetMustChange] = useState(true);
  const [savingPassword, setSavingPassword] = useState(false);

  // Inline Delete Confirmation & Row Busy State
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  // One-Time Temporary Password/Token Handoff Notice
  const [issuedCredentialNotice, setIssuedCredentialNotice] = useState<{
    name: string;
    email: string;
    secret: string;
    mustChange: boolean;
  } | null>(null);
  const [copiedCredential, setCopiedCredential] = useState(false);

  // Appoint Chairman Modal
  const [appointTarget, setAppointTarget] = useState<{
    department: DepartmentRecord;
    teacher: AuthUser;
  } | null>(null);
  const [appointEffectiveDate, setAppointEffectiveDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [appointPreviousStartedAt, setAppointPreviousStartedAt] = useState('');
  const [appointDemotePrevious, setAppointDemotePrevious] = useState(true);
  const [appointNote, setAppointNote] = useState('');
  const [appointingChairman, setAppointingChairman] = useState(false);

  const universityOffices = useMemo(
    () => getUniversityOfficeOptions(offices),
    [offices]
  );

  const officeCatalog = useMemo<OfficeUnitOption[]>(() => {
    const options: OfficeUnitOption[] = [
      {
        key: 'central:ADMIN',
        group: 'Central Administration',
        code: 'ADMIN',
        name: 'Central Administration & System Governance',
        defaultRole: 'registrar',
        defaultHallAffiliation: 'Administrative Building',
      },
    ];

    for (const dept of departments) {
      const deptCode = (dept.code || '').trim().toUpperCase();
      if (!deptCode) continue;
      options.push({
        key: `dept:${deptCode}`,
        group: 'Academic Departments',
        code: deptCode,
        name: `Department of ${dept.name} (${deptCode})`,
        defaultRole: 'teacher',
        defaultHallAffiliation: dept.building || 'Academic Block',
      });
    }

    for (const office of universityOffices) {
      options.push({
        key: office.key,
        group: office.category,
        code: office.code,
        name: `${office.name} (${office.code})`,
        defaultRole: office.defaultRole,
        defaultHallAffiliation: office.defaultAffiliation,
        defaultDesignation: office.headDesignation,
      });
    }

    return options;
  }, [departments, universityOffices]);

  const resolvedDepartments = useMemo(
    () => (liveDepartments.length > 0 ? liveDepartments : departments),
    [liveDepartments, departments]
  );

  const onPendingFacultyRequestsChangeRef = useRef(onPendingFacultyRequestsChange);
  useEffect(() => {
    onPendingFacultyRequestsChangeRef.current = onPendingFacultyRequestsChange;
  }, [onPendingFacultyRequestsChange]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, reqRes, deptRes] = await Promise.all([
        pustApi.getUsers(),
        pustApi.getAdminFacultyProfileRequests().catch(() => ({ requests: [] })),
        pustApi.getDepartments().catch(() => null),
      ]);
      setUsers(res.users);
      if (deptRes && Array.isArray(deptRes.departments)) {
        setLiveDepartments(deptRes.departments);
      }
      const pendingCount = reqRes.requests.filter((r) => r.status === 'pending').length;
      setPendingFacultyCount(pendingCount);
      onPendingFacultyRequestsChangeRef.current?.(pendingCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load user directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!initialSection) return;
    setActiveSection(initialSection);
    onConsumeInitialSection?.();
  }, [initialSection, onConsumeInitialSection]);

  useEffect(() => {
    const hasOpenModal =
      showCreateOfficerModal ||
      showCreateAdminModal ||
      Boolean(editingUser) ||
      Boolean(passwordTarget) ||
      Boolean(previewProfile) ||
      Boolean(appointTarget);
    if (!hasOpenModal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setShowCreateOfficerModal(false);
      setLinkingProfile(null);
      setShowCreateAdminModal(false);
      setEditingUser(null);
      setPasswordTarget(null);
      setPreviewProfile(null);
      setAppointTarget(null);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [
    showCreateOfficerModal,
    showCreateAdminModal,
    editingUser,
    passwordTarget,
    previewProfile,
    appointTarget,
  ]);

  const summary = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === 'admin').length;
    const officersAndTeachers = users.filter(
      (u) => u.role !== 'admin' && u.role !== 'student'
    ).length;
    const pending = users.filter((u) => u.approvalStatus === 'pending').length;
    const students = users.filter((u) => u.role === 'student').length;
    return { total, admins, officersAndTeachers, pending, students };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users
      .filter((u) => {
        if (roleFilter === 'officers') {
          if (u.role === 'admin' || u.role === 'student') return false;
        } else if (roleFilter !== 'all' && u.role !== roleFilter) {
          return false;
        }
        if (statusFilter !== 'all' && u.approvalStatus !== statusFilter) {
          return false;
        }
        if (unitFilter !== 'ALL') {
          const matchesDept = u.departmentCode?.toUpperCase() === unitFilter.toUpperCase();
          const matchesOffice = u.officeCode?.toUpperCase() === unitFilter.toUpperCase();
          if (!matchesDept && !matchesOffice) return false;
        }
        if (q) {
          const hay = [
            u.name,
            u.email,
            u.academicId,
            u.role,
            u.departmentCode,
            u.officeCode || '',
            u.officeName || '',
            u.designation || '',
            u.hallAffiliation,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.approvalStatus === 'pending' && b.approvalStatus !== 'pending') return -1;
        if (b.approvalStatus === 'pending' && a.approvalStatus !== 'pending') return 1;
        if (a.role === 'admin' && b.role !== 'admin') return -1;
        if (b.role === 'admin' && a.role !== 'admin') return 1;
        return a.name.localeCompare(b.name);
      });
  }, [users, roleFilter, statusFilter, unitFilter, searchQuery]);

  const existingProfiles = useMemo<ExistingProfileEntry[]>(() => {
    const claimedLookup = new Map<string, AuthUser>();
    for (const u of users) {
      if (!u.claimedFacultyMemberId) continue;
      const deptKey = (u.claimedDepartmentCode || u.departmentCode || '')
        .toString()
        .trim()
        .toUpperCase();
      if (!deptKey) continue;
      claimedLookup.set(`${deptKey}:${u.claimedFacultyMemberId}`, u);
    }

    const entries: ExistingProfileEntry[] = [];
    for (const dept of resolvedDepartments) {
      const deptCode = dept.code.toUpperCase();
      for (const member of dept.facultyMembers || []) {
        entries.push({
          key: `${deptCode}:faculty:${member.id}`,
          departmentCode: deptCode,
          departmentName: dept.name,
          departmentBuilding: dept.building || 'Academic Block',
          group: 'faculty',
          groupLabel: 'Regular Faculty',
          member,
          claimedBy: claimedLookup.get(`${deptCode}:${member.id}`) || null,
        });
      }
      for (const member of dept.contractualFacultyMembers || []) {
        entries.push({
          key: `${deptCode}:contractual:${member.id}`,
          departmentCode: deptCode,
          departmentName: dept.name,
          departmentBuilding: dept.building || 'Academic Block',
          group: 'contractual',
          groupLabel: 'Contractual / Adjunct',
          member,
          claimedBy: claimedLookup.get(`${deptCode}:${member.id}`) || null,
        });
      }
      for (const member of dept.officers || []) {
        entries.push({
          key: `${deptCode}:officer:${member.id}`,
          departmentCode: deptCode,
          departmentName: dept.name,
          departmentBuilding: dept.building || 'Academic Block',
          group: 'officer',
          groupLabel: 'Department Officer',
          member,
          claimedBy: claimedLookup.get(`${deptCode}:${member.id}`) || null,
        });
      }
    }
    return entries;
  }, [resolvedDepartments, users]);

  const existingProfilesSummary = useMemo(() => {
    const total = existingProfiles.length;
    const claimed = existingProfiles.filter((e) => Boolean(e.claimedBy)).length;
    const unclaimed = total - claimed;
    const departmentsCount = new Set(existingProfiles.map((e) => e.departmentCode)).size;
    return { total, claimed, unclaimed, departmentsCount };
  }, [existingProfiles]);

  const filteredExistingProfiles = useMemo(() => {
    const q = profileSearch.trim().toLowerCase();
    return existingProfiles
      .filter((entry) => {
        if (profileDeptFilter !== 'ALL' && entry.departmentCode !== profileDeptFilter) {
          return false;
        }
        if (profileGroupFilter !== 'all' && entry.group !== profileGroupFilter) {
          return false;
        }
        if (profileClaimFilter === 'claimed' && !entry.claimedBy) return false;
        if (profileClaimFilter === 'unclaimed' && entry.claimedBy) return false;
        if (q) {
          const hay = [
            entry.member.name,
            entry.member.designation,
            entry.member.qualification || '',
            entry.member.researchArea || '',
            entry.member.officeLocation || '',
            entry.departmentCode,
            entry.departmentName,
            ...(entry.member.emails || []).map((e) => e.value),
            entry.claimedBy?.name || '',
            entry.claimedBy?.email || '',
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (!a.claimedBy && b.claimedBy) return -1;
        if (a.claimedBy && !b.claimedBy) return 1;
        const deptCmp = a.departmentCode.localeCompare(b.departmentCode);
        if (deptCmp !== 0) return deptCmp;
        return a.member.name.localeCompare(b.member.name);
      });
  }, [
    existingProfiles,
    profileSearch,
    profileDeptFilter,
    profileGroupFilter,
    profileClaimFilter,
  ]);

  const departmentByCode = useMemo(() => {
    const map = new Map<string, DepartmentRecord>();
    for (const dept of resolvedDepartments) {
      map.set(dept.code.toUpperCase(), dept);
    }
    return map;
  }, [resolvedDepartments]);

  const { academicDepartmentGroups, adminOfficeGroups, centralOfficeUsers } = useMemo(() => {
    const roleRank: Record<UserRole, number> = {
      chairman: 0,
      teacher: 1,
      dean: 2,
      advisor: 2,
      registrar: 2,
      vc: 2,
      proctor: 2,
      library: 2,
      hall: 2,
      admin: 3,
      student: 4,
    };

    const officeCodeSet = new Set(universityOffices.map((o) => o.code.toUpperCase()));
    const byDeptCode = new Map<string, AuthUser[]>();
    const byOfficeCode = new Map<string, AuthUser[]>();
    const nonAcademic: AuthUser[] = [];

    for (const u of filteredUsers) {
      const deptCode = (u.departmentCode || '').toUpperCase();
      const offCode = (u.officeCode || '').toUpperCase();
      if (departmentByCode.has(deptCode)) {
        const list = byDeptCode.get(deptCode) || [];
        list.push(u);
        byDeptCode.set(deptCode, list);
      } else if (officeCodeSet.has(offCode)) {
        const list = byOfficeCode.get(offCode) || [];
        list.push(u);
        byOfficeCode.set(offCode, list);
      } else if (officeCodeSet.has(deptCode)) {
        const list = byOfficeCode.get(deptCode) || [];
        list.push(u);
        byOfficeCode.set(deptCode, list);
      } else {
        nonAcademic.push(u);
      }
    }

    const sortDeptUsers = (list: AuthUser[]) =>
      [...list].sort((a, b) => {
        if (a.approvalStatus === 'pending' && b.approvalStatus !== 'pending') return -1;
        if (b.approvalStatus === 'pending' && a.approvalStatus !== 'pending') return 1;
        const rCmp = (roleRank[a.role] ?? 9) - (roleRank[b.role] ?? 9);
        if (rCmp !== 0) return rCmp;
        return a.name.localeCompare(b.name);
      });

    const hasNarrowFilter =
      Boolean(searchQuery.trim()) ||
      roleFilter !== 'all' ||
      statusFilter !== 'all' ||
      unitFilter !== 'ALL';

    const groups = resolvedDepartments
      .filter((dept) => {
        const code = dept.code.toUpperCase();
        if (unitFilter !== 'ALL' && code !== unitFilter.toUpperCase()) return false;
        const deptUsers = byDeptCode.get(code) || [];
        if (hasNarrowFilter && deptUsers.length === 0) return false;
        return true;
      })
      .map((dept) => {
        const code = dept.code.toUpperCase();
        return {
          department: dept,
          users: sortDeptUsers(byDeptCode.get(code) || []),
        };
      })
      .sort((a, b) => {
        if (a.users.length > 0 && b.users.length === 0) return -1;
        if (a.users.length === 0 && b.users.length > 0) return 1;
        const aCode = Number(a.department.officialCode) || Number.MAX_SAFE_INTEGER;
        const bCode = Number(b.department.officialCode) || Number.MAX_SAFE_INTEGER;
        if (aCode !== bCode) return aCode - bCode;
        return a.department.name.localeCompare(b.department.name);
      });

    const q = searchQuery.trim().toLowerCase();
    const officeGroups = universityOffices
      .filter((office) => {
        const code = office.code.toUpperCase();
        if (unitFilter !== 'ALL' && code !== unitFilter.toUpperCase()) return false;
        const offUsers = byOfficeCode.get(code) || [];
        if (roleFilter !== 'all' || statusFilter !== 'all') {
          if (offUsers.length === 0) return false;
        }
        if (q && offUsers.length === 0) {
          const officeHay = `${office.name} ${office.code} ${office.category}`.toLowerCase();
          if (!officeHay.includes(q)) return false;
        }
        return true;
      })
      .map((office) => ({
        office,
        users: sortDeptUsers(byOfficeCode.get(office.code.toUpperCase()) || []),
      }));

    return {
      academicDepartmentGroups: groups,
      adminOfficeGroups: officeGroups,
      centralOfficeUsers: sortDeptUsers(nonAcademic),
    };
  }, [
    filteredUsers,
    resolvedDepartments,
    universityOffices,
    departmentByCode,
    searchQuery,
    roleFilter,
    statusFilter,
    unitFilter,
  ]);

  const suggestAcademicIdForUnit = useCallback(
    (code: string, isAcademicDept: boolean) => {
      const normalized = (code || 'REG').trim().toUpperCase();
      const existingIds = new Set(users.map((u) => u.academicId.toUpperCase()));
      const prefix = isAcademicDept ? `PUST-${normalized}-FAC-` : `PUST-${normalized}-OFF-`;
      let idx = 1;
      while (existingIds.has(`${prefix}${String(idx).padStart(2, '0')}`)) {
        idx += 1;
      }
      return `${prefix}${String(idx).padStart(2, '0')}`;
    },
    [users]
  );

  const openCreateOfficerModal = useCallback(
    (presetUnitKey?: string) => {
      const targetKey = typeof presetUnitKey === 'string' ? presetUnitKey : '';
      const defaultOpt =
        (targetKey ? officeCatalog.find((o) => o.key === targetKey) : undefined) ||
        officeCatalog.find((o) => o.group === 'Academic Departments') ||
        officeCatalog[0];
      const isDept = defaultOpt?.key.startsWith('dept:') ?? false;
      setError(null);
      setFeedback(null);
      setIssuedCredentialNotice(null);
      setLinkingProfile(null);
      setOfficerUnitKey(defaultOpt?.key || 'central:ADMIN');
      setOfficerRole(defaultOpt?.defaultRole || 'teacher');
      setOfficerDeptCode(defaultOpt?.code || 'CSE');
      setOfficerOfficeName(defaultOpt ? defaultOpt.name.replace(/\s+\([^)]+\)$/, '') : '');
      setOfficerHallAffiliation(defaultOpt?.defaultHallAffiliation || 'Administrative Building');
      setOfficerName('');
      setOfficerDesignation(
        defaultOpt?.key.startsWith('office:') ? defaultOpt.defaultDesignation || '' : ''
      );
      setOfficerEmail('');
      setOfficerAcademicId(
        defaultOpt ? suggestAcademicIdForUnit(defaultOpt.code, isDept) : ''
      );
      setOfficerPassword('');
      setShowOfficerPassword(false);
      setOfficerMustChangePassword(false);
      setOfficerStatus('approved');
      setOfficerCourses('');
      setOfficerSessions('');
      setShowCreateOfficerModal(true);
    },
    [officeCatalog, suggestAcademicIdForUnit]
  );

  const openAddPeopleFromProfile = useCallback(
    (entry: ExistingProfileEntry) => {
      const isOfficer = entry.group === 'officer';
      const deptCode = (entry.departmentCode || '').toString().trim().toUpperCase();
      const existingDeptCount = users.filter((u) => {
        const userDept = (u.departmentCode || '').toString().trim().toUpperCase();
        if (userDept !== deptCode) return false;
        return isOfficer
          ? u.role !== 'student' && u.role !== 'teacher' && u.role !== 'chairman'
          : u.role === 'teacher' || u.role === 'chairman';
      }).length;
      const suggestedId = isOfficer
        ? `PUST-${deptCode}-OFF-${String(existingDeptCount + 1).padStart(2, '0')}`
        : `PUST-${deptCode}-FAC-${String(existingDeptCount + 1).padStart(2, '0')}`;
      const primaryEmail = (entry.member.emails?.[0]?.value || '').trim();
      const deptOpt = officeCatalog.find((o) => o.key === `dept:${deptCode}`);
      const hallAffiliation = (
        entry.member.officeLocation ||
        entry.departmentBuilding ||
        'Academic Block'
      ).trim();

      setError(
        primaryEmail
          ? null
          : 'This directory profile has no email on file. Enter a valid institutional email before creating the dashboard account.'
      );
      setFeedback(null);
      setIssuedCredentialNotice(null);
      setPreviewProfile(null);
      setLinkingProfile(entry);
      setOfficerUnitKey(deptOpt?.key || `dept:${deptCode}`);
      // Faculty/contractual → teacher; department officers → registrar (editable but unit locked while linking)
      setOfficerRole(isOfficer ? 'registrar' : 'teacher');
      setOfficerDeptCode(deptCode);
      setOfficerOfficeName(`Department of ${entry.departmentName}`);
      setOfficerHallAffiliation(hallAffiliation.length >= 2 ? hallAffiliation : 'Academic Block');
      setOfficerName(entry.member.name);
      setOfficerDesignation(
        entry.member.designation || (isOfficer ? 'Department Officer' : 'Faculty Member')
      );
      setOfficerEmail(primaryEmail);
      setOfficerAcademicId(suggestedId);
      setOfficerPassword(generateTempLoginToken());
      setShowOfficerPassword(true);
      setOfficerMustChangePassword(true);
      setOfficerStatus('approved');
      setOfficerCourses('');
      setOfficerSessions('');
      setShowCreateOfficerModal(true);
    },
    [officeCatalog, users]
  );

  function handleOfficerUnitChange(nextKey: string) {
    setOfficerUnitKey(nextKey);
    const found = officeCatalog.find((o) => o.key === nextKey);
    if (!found) return;
    const isDept = found.key.startsWith('dept:');
    setOfficerRole(found.defaultRole);
    setOfficerDeptCode(found.code);
    setOfficerOfficeName(found.name.replace(/\s+\([^)]+\)$/, ''));
    setOfficerHallAffiliation(found.defaultHallAffiliation);
    if (!officerAcademicId.trim() || /^PUST-[A-Z0-9-]+-(FAC|OFF)-\d{2}$/.test(officerAcademicId.trim())) {
      setOfficerAcademicId(suggestAcademicIdForUnit(found.code, isDept));
    }
    if (found.key.startsWith('office:') && found.defaultDesignation) {
      setOfficerDesignation(found.defaultDesignation);
    } else if (isDept) {
      setOfficerDesignation('');
    }
  }

  const openCreateAdminModal = useCallback(() => {
    const existingIds = new Set(users.map((u) => u.academicId.toUpperCase()));
    let nextIdx = users.filter((u) => u.role === 'admin').length + 1;
    while (existingIds.has(`PUST-ADMIN-${String(nextIdx).padStart(2, '0')}`)) {
      nextIdx += 1;
    }
    const suggestedNum = String(nextIdx).padStart(2, '0');
    setError(null);
    setFeedback(null);
    setAdminName('');
    setAdminDesignation('University System Administrator');
    setAdminEmail('');
    setAdminId(`PUST-ADMIN-${suggestedNum}`);
    setAdminPassword('');
    setAdminConfirmPassword('');
    setShowAdminPassword(false);
    setAdminBuilding('Administrative Building');
    setAdminStatus('approved');
    setShowCreateAdminModal(true);
  }, [users]);

  useEffect(() => {
    if (!initialAction || loading) return;
    if (initialAction === 'create-admin') {
      openCreateAdminModal();
      onConsumeInitialAction?.();
    } else if (initialAction === 'create-officer') {
      openCreateOfficerModal();
      onConsumeInitialAction?.();
    }
  }, [initialAction, loading, openCreateAdminModal, openCreateOfficerModal, onConsumeInitialAction]);

  function openEditModalFor(u: AuthUser) {
    setError(null);
    setFeedback(null);
    setEditingUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditRole(u.role);
    setEditDeptCode(u.departmentCode);
    setEditOfficeCode(u.officeCode || u.departmentCode);
    setEditOfficeName(u.officeName || '');
    setEditDesignation(u.designation || '');
    setEditAcademicId(u.academicId);
    setEditSession(u.session || '');
    setEditHallAffiliation(u.hallAffiliation);
    setEditStatus(u.approvalStatus);
    setEditCourses((u.assignedCourses || []).join(', '));
    setEditSessions((u.assignedSessions || []).join(', '));
  }

  async function handleCreateOfficerSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (officerPassword.length < 8) {
      setError('Initial password must be at least 8 characters.');
      return;
    }
    const emailTrimmed = officerEmail.trim();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setError('A valid institutional email is required to create the dashboard account.');
      return;
    }
    const hallTrimmed = officerHallAffiliation.trim();
    if (hallTrimmed.length < 2) {
      setError('Office / building affiliation must be at least 2 characters.');
      return;
    }
    setCreatingOfficer(true);
    try {
      const courses =
        officerRole === 'teacher'
          ? officerCourses
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      const sessions =
        officerRole === 'teacher'
          ? officerSessions
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      const targetDept = officerDeptCode.trim().toUpperCase();
      // While linking a directory profile, keep claim tied to the original department
      // even if the unit dropdown was changed (unit is locked in UI when linking).
      const canLinkProfile = Boolean(
        linkingProfile &&
          targetDept === (linkingProfile.departmentCode || '').toUpperCase() &&
          (linkingProfile.group === 'officer'
            ? officerRole !== 'student' && officerRole !== 'admin'
            : officerRole === 'teacher' || officerRole === 'chairman')
      );
      if (linkingProfile && !canLinkProfile) {
        setError(
          linkingProfile.group === 'officer'
            ? 'Linked officer profiles require a non-student, non-admin dashboard role in the same department.'
            : 'Linked faculty profiles require Teacher or Department Chairman role in the same department.'
        );
        setCreatingOfficer(false);
        return;
      }
      const issuedSecret = officerPassword;
      const res = await pustApi.createAdminUser({
        name: officerName.trim(),
        email: emailTrimmed,
        password: issuedSecret,
        role: officerRole,
        departmentCode: targetDept,
        academicId: officerAcademicId.trim(),
        hallAffiliation: hallTrimmed,
        officeCode: targetDept,
        officeName: officerOfficeName.trim() || undefined,
        designation: officerDesignation.trim() || undefined,
        approvalStatus: officerStatus,
        assignedCourses: courses,
        assignedSessions: sessions,
        mustChangePassword: officerMustChangePassword,
        ...(canLinkProfile && linkingProfile
          ? {
              claimedFacultyMemberId: linkingProfile.member.id,
              claimedDepartmentCode: linkingProfile.departmentCode,
              claimedFacultyGroup: linkingProfile.group,
            }
          : {}),
      });
      setIssuedCredentialNotice({
        name: res.user.name,
        email: res.user.email,
        secret: issuedSecret,
        mustChange: officerMustChangePassword,
      });
      setCopiedCredential(false);
      setShowCreateOfficerModal(false);
      setLinkingProfile(null);
      setFeedback(
        canLinkProfile
          ? `Added ${res.user.name} to dashboard and linked to existing ${res.user.departmentCode} directory profile.${officerMustChangePassword ? ' First-login temporary password/token change is required.' : ''}`
          : `Created ${ROLE_DISPLAY_NAMES[res.user.role]} account for ${res.user.name} (${res.user.officeName || res.user.departmentCode}).`
      );
      await loadUsers();
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create officer/teacher account.');
    } finally {
      setCreatingOfficer(false);
    }
  }

  async function handleCreateAdminSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (adminPassword.length < 8) {
      setError('Admin password must be at least 8 characters.');
      return;
    }
    if (adminPassword !== adminConfirmPassword) {
      setError('Admin password and confirmation do not match.');
      return;
    }
    setCreatingAdmin(true);
    try {
      const res = await pustApi.createAdminUser({
        name: adminName.trim(),
        email: adminEmail.trim(),
        password: adminPassword,
        role: 'admin',
        departmentCode: 'ADMIN',
        academicId: adminId.trim(),
        hallAffiliation: adminBuilding.trim() || 'Administrative Building',
        officeCode: 'ADMIN',
        officeName: 'Central Administration & System Governance',
        designation: adminDesignation.trim() || 'University System Administrator',
        approvalStatus: adminStatus,
      });
      setShowCreateAdminModal(false);
      setFeedback(
        `Created co-administrator account for ${res.user.name} (${res.user.email}) with full system permissions.`
      );
      await loadUsers();
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create administrator account.');
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function handleSaveUserEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setError(null);
    setFeedback(null);
    setSavingEdit(true);
    try {
      const courses = editCourses
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const sessions = editSessions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const previousUser = editingUser;
      const res = await pustApi.updateAdminUser(previousUser.id, {
        name: editName.trim(),
        email: editEmail.trim(),
        role: editRole,
        departmentCode: editDeptCode.trim().toUpperCase(),
        officeCode: editOfficeCode.trim().toUpperCase() || editDeptCode.trim().toUpperCase(),
        officeName: editOfficeName.trim(),
        designation: editDesignation.trim(),
        academicId: editAcademicId.trim(),
        ...(editRole === 'student' && editSession.trim() ? { session: editSession.trim() } : {}),
        hallAffiliation: editHallAffiliation.trim(),
        approvalStatus: editStatus,
        ...(editRole === 'teacher'
          ? { assignedCourses: courses, assignedSessions: sessions }
          : { assignedCourses: [], assignedSessions: [] }),
      });
      setEditingUser(null);
      setFeedback(`Updated directory account for ${res.user.name}.`);
      if (res.user.id === currentUser.id) {
        onSelfUpdated?.(res.user);
      }
      const affectsPublicDirectory =
        previousUser.role === 'chairman' ||
        editRole === 'chairman' ||
        Boolean(previousUser.claimedFacultyMemberId);
      await Promise.all([
        loadUsers(),
        affectsPublicDirectory ? onCmsChange?.() : Promise.resolve(),
      ]);
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save account changes.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleQuickApproval(u: AuthUser, nextStatus: 'approved' | 'rejected') {
    setError(null);
    setFeedback(null);
    setBusyUserId(u.id);
    try {
      await pustApi.approveUser(u.id, nextStatus);
      setFeedback(`${u.name} marked as ${nextStatus}.`);
      await loadUsers();
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update approval status.');
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleResetPasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (!passwordTarget) return;
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setError(null);
    setFeedback(null);
    setSavingPassword(true);
    try {
      const issuedSecret = newPassword;
      await pustApi.resetAdminUserPassword(passwordTarget.id, issuedSecret, resetMustChange);
      setIssuedCredentialNotice({
        name: passwordTarget.name,
        email: passwordTarget.email,
        secret: issuedSecret,
        mustChange: resetMustChange,
      });
      setCopiedCredential(false);
      setFeedback(
        `Password updated for ${passwordTarget.name}.${resetMustChange ? ' User must change it from profile on next login.' : ''}`
      );
      setPasswordTarget(null);
      setNewPassword('');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset user password.');
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleCopyIssuedCredential() {
    if (!issuedCredentialNotice) return;
    try {
      await navigator.clipboard.writeText(
        `Dashboard Login: ${issuedCredentialNotice.email}\nTemporary Password/Token: ${issuedCredentialNotice.secret}`
      );
      setCopiedCredential(true);
      window.setTimeout(() => setCopiedCredential(false), 2000);
    } catch {
      setFeedback(
        `Temporary password/token for ${issuedCredentialNotice.email}: ${issuedCredentialNotice.secret}`
      );
    }
  }

  function openAppointChairmanModal(department: DepartmentRecord, teacher: AuthUser) {
    setError(null);
    setFeedback(null);
    setAppointTarget({ department, teacher });
    setAppointEffectiveDate(new Date().toISOString().slice(0, 10));
    setAppointPreviousStartedAt(department.chairmanSince || '');
    setAppointDemotePrevious(true);
    setAppointNote('');
  }

  async function handleAppointChairmanSubmit(e: FormEvent) {
    e.preventDefault();
    if (!appointTarget) return;
    setError(null);
    setFeedback(null);
    setAppointingChairman(true);
    const { department, teacher } = appointTarget;
    try {
      const res = await pustApi.appointDepartmentChairman(department.code, {
        teacherUserId: teacher.id,
        effectiveDate: appointEffectiveDate,
        ...(appointPreviousStartedAt && !department.chairmanSince
          ? { previousStartedAt: appointPreviousStartedAt }
          : {}),
        demotePreviousChairman: appointDemotePrevious,
        ...(appointNote.trim() ? { note: appointNote.trim() } : {}),
      });
      setLiveDepartments((prev) => {
        const list = prev.length > 0 ? prev : departments;
        return list.map((d) => (d.id === res.department.id ? res.department : d));
      });
      setExpandedHistoryDepts((prev) => ({
        ...prev,
        [department.code.toUpperCase()]: true,
      }));
      setAppointTarget(null);
      setFeedback(
        `Appointed ${res.appointedUser.name} as current Chairman of Department of ${department.name} (${department.code}) effective ${appointEffectiveDate}.${
          res.historyEntry
            ? ` Archived ${res.historyEntry.name} in Chairman History.`
            : ''
        }`
      );
      await Promise.all([loadUsers(), onCmsChange?.()]);
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to appoint Department Chairman.');
    } finally {
      setAppointingChairman(false);
    }
  }

  async function handleConfirmDelete(u: AuthUser) {
    setError(null);
    setFeedback(null);
    setBusyUserId(u.id);
    try {
      await pustApi.deleteAdminUser(u.id);
      setConfirmDeleteId(null);
      setFeedback(`Removed account ${u.name} (${u.email}) from user directory.`);
      const affectsPublicDirectory =
        u.role === 'chairman' || Boolean(u.claimedFacultyMemberId);
      await Promise.all([
        loadUsers(),
        affectsPublicDirectory ? onCmsChange?.() : Promise.resolve(),
      ]);
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete account.');
    } finally {
      setBusyUserId(null);
    }
  }

  const groupedUnitOptions = useMemo(() => {
    const groups: Array<{ label: OfficeUnitOption['group']; items: OfficeUnitOption[] }> = [
      { label: 'Academic Departments', items: [] },
      ...OFFICE_SIGNUP_CATEGORIES.map((category) => ({
        label: category as OfficeUnitOption['group'],
        items: [] as OfficeUnitOption[],
      })),
      { label: 'Central Administration', items: [] },
    ];
    for (const opt of officeCatalog) {
      groups.find((g) => g.label === opt.group)?.items.push(opt);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [officeCatalog]);

  return (
    <div className="space-y-6">
      {/* Workspace Mode Switcher: Accounts Directory vs Existing Profiles vs Faculty Profile Approvals */}
      <div className={`${PORTAL_ROLE.card} rounded-xl p-3 flex flex-wrap items-center justify-between gap-3`}>
        <div className={`flex flex-wrap items-center gap-1 p-1 rounded-xl max-w-full ${PORTAL_ROLE.tabBar}`}>
          <button
            type="button"
            onClick={() => setActiveSection('accounts')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'accounts' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Directory Accounts ({summary.total})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('existing-profiles')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'existing-profiles' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>
              Existing Profiles ({existingProfilesSummary.total})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('faculty-requests')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === 'faculty-requests' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>
              Faculty Profile Approvals
              {pendingFacultyCount > 0 ? ` (${pendingFacultyCount} Pending)` : ''}
            </span>
          </button>
        </div>
        <p className={`text-xs ${PORTAL_ROLE.secondary} px-1`}>
          {activeSection === 'accounts'
            ? 'Manage dashboard accounts, roles, office assignments & passwords'
            : activeSection === 'existing-profiles'
            ? 'Inspect public faculty profiles, claimed vs unclaimed status & add as people'
            : 'Review and approve teacher directory claims & profile edits'}
        </p>
      </div>

      {activeSection === 'faculty-requests' ? (
        <AdminFacultyRequestsPanel
          onPendingCountChange={(count) => {
            setPendingFacultyCount(count);
            onPendingFacultyRequestsChange?.(count);
          }}
          onCmsChange={onCmsChange}
        />
      ) : activeSection === 'existing-profiles' ? (
        <div className="space-y-6">
          {feedback && (
            <div
              role="status"
              className={`${PORTAL_ROLE.calloutTint} px-4 py-3 text-xs font-medium ${PORTAL_ROLE.heading} flex items-center justify-between gap-3`}
            >
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className={`${PORTAL_ROLE.btnNeutral} p-1 rounded-md cursor-pointer`}
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {issuedCredentialNotice && (
            <div
              role="status"
              className={`${PORTAL_ROLE.calloutWarning} px-4 py-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
            >
              <div className="space-y-1 min-w-0">
                <p className={`font-semibold flex items-center gap-1.5 ${PORTAL_ROLE.heading}`}>
                  <KeyRound className={`w-4 h-4 ${PORTAL_ROLE.iconWarning} shrink-0`} />
                  <span>One-Time First-Login Handoff for {issuedCredentialNotice.name}</span>
                </p>
                <p className={`font-mono text-[11px] ${PORTAL_ROLE.body} break-all`}>
                  Email: {issuedCredentialNotice.email} · Temporary Token/Password:{' '}
                  <strong className={PORTAL_ROLE.heading}>{issuedCredentialNotice.secret}</strong>
                </p>
                <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                  {issuedCredentialNotice.mustChange
                    ? 'User must replace this temporary credential from My Profile on first login before performing dashboard actions.'
                    : 'Initial password stored cleanly. Share securely and dismiss once copied.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopyIssuedCredential()}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} text-xs font-semibold cursor-pointer whitespace-nowrap`}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedCredential ? 'Copied' : 'Copy Credentials'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIssuedCredentialNotice(null)}
                  className={`p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                  aria-label="Dismiss credential notice"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className={`${PORTAL_ROLE.calloutDanger} px-4 py-3 text-xs font-medium flex items-center justify-between gap-3`}
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="opacity-80 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-5`}>
            <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b ${PORTAL_ROLE.divider} pb-4`}>
              <div className="space-y-1 min-w-0">
                <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
                  Existing Public Faculty Profiles &amp; Claim Status
                </h2>
                <p className={`text-xs ${PORTAL_ROLE.secondary} max-w-3xl`}>
                  All faculty profiles currently listed across university academic departments. Check whether each profile is claimed by a dashboard user account or unclaimed, and add unclaimed profiles directly as dashboard people.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void loadUsers()}
                  disabled={loading}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-medium ${PORTAL_ROLE.btnNeutral} whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh Status</span>
                </button>
              </div>
            </div>

            <dl className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className={`${PORTAL_ROLE.calloutMetric} px-4 py-3`}>
                <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>Existing Profiles</dt>
                <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
                  {existingProfilesSummary.total}
                </dd>
              </div>
              <div className={`${PORTAL_ROLE.calloutTint} px-4 py-3`}>
                <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>Claimed by People</dt>
                <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
                  {existingProfilesSummary.claimed}
                </dd>
              </div>
              <div className={`${PORTAL_ROLE.calloutWarning} px-4 py-3`}>
                <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>Unclaimed Profiles</dt>
                <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
                  {existingProfilesSummary.unclaimed}
                </dd>
              </div>
              <div className={`${PORTAL_ROLE.calloutHonor} px-4 py-3`}>
                <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>Departments</dt>
                <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
                  {existingProfilesSummary.departmentsCount}
                </dd>
              </div>
            </dl>

            {/* Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
              <div className="lg:col-span-5 relative min-w-0">
                <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={profileSearch}
                  onChange={(e) => setProfileSearch(e.target.value)}
                  placeholder="Search existing profiles by name, designation, email, or dept..."
                  className={`w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-11 sm:pr-8 text-xs ${PORTAL_ROLE.input}`}
                />
                {profileSearch.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setProfileSearch('')}
                    aria-label="Clear existing profile search"
                    className={`absolute right-0.5 sm:right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[28px] sm:min-h-[28px] inline-flex items-center justify-center rounded-md ${PORTAL_ROLE.secondary} hover:opacity-80 cursor-pointer transition-opacity`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="lg:col-span-4 min-w-0">
                <select
                  value={profileDeptFilter}
                  onChange={(e) => setProfileDeptFilter(e.target.value)}
                  aria-label="Filter existing profiles by department"
                  className={`w-full min-h-[38px] px-3 text-xs ${PORTAL_ROLE.input}`}
                >
                  <option value="ALL">All Academic Departments</option>
                  {resolvedDepartments.map((d) => (
                    <option key={d.id} value={d.code.toUpperCase()}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-3 min-w-0">
                <select
                  value={profileGroupFilter}
                  onChange={(e) =>
                    setProfileGroupFilter(
                      e.target.value as 'all' | 'faculty' | 'contractual' | 'officer'
                    )
                  }
                  aria-label="Filter existing profiles by group"
                  className={`w-full min-h-[38px] px-3 text-xs ${PORTAL_ROLE.input}`}
                >
                  <option value="all">All Profiles (Faculty &amp; Officers)</option>
                  <option value="faculty">Regular Faculty</option>
                  <option value="contractual">Contractual / Adjunct</option>
                  <option value="officer">Department Officers</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={`flex flex-wrap items-center gap-1 p-1 rounded-xl max-w-full ${PORTAL_ROLE.tabBar}`}>
                {(
                  [
                    { id: 'all', label: `All (${existingProfilesSummary.total})` },
                    { id: 'unclaimed', label: `Unclaimed (${existingProfilesSummary.unclaimed})` },
                    { id: 'claimed', label: `Claimed (${existingProfilesSummary.claimed})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProfileClaimFilter(item.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      profileClaimFilter === item.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
                Showing {filteredExistingProfiles.length} of {existingProfiles.length} profiles
              </p>
            </div>

            {filteredExistingProfiles.length === 0 ? (
              <div className={`${PORTAL_ROLE.cardSubtle} rounded-xl p-8 text-center space-y-2`}>
                <p className={`text-sm font-medium ${PORTAL_ROLE.heading}`}>
                  No existing faculty profiles match your current filters.
                </p>
                {(profileSearch ||
                  profileDeptFilter !== 'ALL' ||
                  profileGroupFilter !== 'all' ||
                  profileClaimFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileSearch('');
                      setProfileDeptFilter('ALL');
                      setProfileGroupFilter('all');
                      setProfileClaimFilter('all');
                    }}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div className={`rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
                {/* Mobile card stack */}
                <div className={`md:hidden divide-y ${PORTAL_ROLE.divider}`}>
                  {filteredExistingProfiles.map((entry, idx) => {
                    const primaryEmail = entry.member.emails?.[0]?.value || '—';
                    const primaryPhone = entry.member.phones?.[0]?.value;
                    return (
                      <div key={entry.key} className="p-4 space-y-3 text-xs">
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-full ${PORTAL_ROLE.badgeTint} flex items-center justify-center font-serif text-xs font-semibold shrink-0 overflow-hidden`}>
                            {entry.member.photoUrl && isSafeMediaUrl(entry.member.photoUrl) ? (
                              <img
                                src={entry.member.photoUrl}
                                alt={entry.member.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{entry.member.name.slice(0, 2).toUpperCase()}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className={`font-mono text-[10px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                #{idx + 1} · {entry.departmentCode} · {entry.groupLabel}
                              </p>
                              {entry.claimedBy ? (
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeTint} shrink-0`}>
                                  <CheckCircle2 className={`w-3 h-3 ${PORTAL_ROLE.iconBrand}`} />
                                  <span>Claimed</span>
                                </span>
                              ) : (
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeWarning} shrink-0`}>
                                  <XCircle className="w-3 h-3" />
                                  <span>Unclaimed</span>
                                </span>
                              )}
                            </div>
                            <p className={`font-semibold text-sm ${PORTAL_ROLE.heading}`}>{entry.member.name}</p>
                            <p className={`text-[11px] ${PORTAL_ROLE.body}`}>{entry.member.designation}</p>
                            <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                              {primaryEmail}
                              {primaryPhone ? ` · ${primaryPhone}` : ''}
                            </p>
                            {entry.member.officeLocation && (
                              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                                {entry.member.officeLocation}
                              </p>
                            )}
                          </div>
                        </div>

                        {entry.claimedBy && (
                          <div className={`rounded-lg ${PORTAL_ROLE.cardSubtle} px-3 py-2 space-y-0.5`}>
                            <p className={`${PORTAL_ROLE.heading} font-medium`}>
                              Linked: {entry.claimedBy.name}
                            </p>
                            <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                              {entry.claimedBy.email} · {entry.claimedBy.academicId}
                            </p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => setPreviewProfile(entry)}
                            className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          {entry.claimedBy ? (
                            <button
                              type="button"
                              onClick={() => openEditModalFor(entry.claimedBy!)}
                              className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} font-medium cursor-pointer`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Manage Account</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openAddPeopleFromProfile(entry)}
                              className={`${PORTAL_ROLE.btnPrimary} min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold cursor-pointer`}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Add as People</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`${PORTAL_ROLE.tableHead} font-semibold`}>
                        <th className="py-3 px-3 w-12 font-mono">S.N</th>
                        <th className="py-3 px-3">Person &amp; Contact</th>
                        <th className="py-3 px-3">Department &amp; Group</th>
                        <th className="py-3 px-3">Claim Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                      {filteredExistingProfiles.map((entry, idx) => {
                        const primaryEmail = entry.member.emails?.[0]?.value || '—';
                        const primaryPhone = entry.member.phones?.[0]?.value;
                        return (
                          <tr key={entry.key} className={PORTAL_ROLE.row}>
                            <td className={`py-3 px-3 font-mono ${PORTAL_ROLE.secondary} tabular-nums align-top`}>
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3 align-top">
                              <div className="flex items-start gap-2.5 min-w-[210px]">
                                <div className={`w-9 h-9 rounded-full ${PORTAL_ROLE.badgeTint} flex items-center justify-center font-serif text-xs font-semibold shrink-0 overflow-hidden`}>
                                  {entry.member.photoUrl && isSafeMediaUrl(entry.member.photoUrl) ? (
                                    <img
                                      src={entry.member.photoUrl}
                                      alt={entry.member.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span>{entry.member.name.slice(0, 2).toUpperCase()}</span>
                                  )}
                                </div>
                                <div className="min-w-0 space-y-0.5">
                                  <p className={`font-semibold text-sm ${PORTAL_ROLE.heading}`}>
                                    {entry.member.name}
                                  </p>
                                  <p className={`text-xs ${PORTAL_ROLE.body}`}>{entry.member.designation}</p>
                                  <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                    {primaryEmail}
                                    {primaryPhone ? ` · ${primaryPhone}` : ''}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 align-top">
                              <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                                {entry.departmentName} ({entry.departmentCode})
                              </p>
                              <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>{entry.groupLabel}</p>
                              {entry.member.officeLocation && (
                                <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} truncate max-w-[220px]`}>
                                  {entry.member.officeLocation}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3 align-top">
                              {entry.claimedBy ? (
                                <div className="space-y-0.5 min-w-[180px]">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeTint}`}>
                                    <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                                    <span>Claimed</span>
                                  </span>
                                  <p className={`${PORTAL_ROLE.heading} font-medium`}>
                                    {entry.claimedBy.name}
                                  </p>
                                  <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                    {entry.claimedBy.email} · {entry.claimedBy.academicId}
                                  </p>
                                </div>
                              ) : (
                                <div className="space-y-0.5 min-w-[150px]">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>Unclaimed</span>
                                  </span>
                                  <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                                    No dashboard account linked
                                  </p>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewProfile(entry)}
                                  className={`h-8 inline-flex items-center gap-1 px-2.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                                {entry.claimedBy ? (
                                  <button
                                    type="button"
                                    onClick={() => openEditModalFor(entry.claimedBy!)}
                                    className={`h-8 inline-flex items-center gap-1 px-3 rounded-lg ${PORTAL_ROLE.btnNeutral} font-medium cursor-pointer`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Manage Account</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openAddPeopleFromProfile(entry)}
                                    className={`${PORTAL_ROLE.btnPrimary} h-8 inline-flex items-center gap-1 px-3 rounded-lg font-semibold cursor-pointer`}
                                  >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    <span>Add as People</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
      {/* Feedback, Handoff & Error Alerts */}
      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 ${PORTAL_ROLE.calloutTint} text-xs font-medium ${PORTAL_ROLE.heading} flex items-center justify-between gap-3`}
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className={`${PORTAL_ROLE.btnNeutral} p-1 rounded-md cursor-pointer`}
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {issuedCredentialNotice && (
        <div
          role="status"
          className={`px-4 py-3.5 ${PORTAL_ROLE.calloutWarning} text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
        >
          <div className="space-y-1 min-w-0">
            <p className={`font-semibold flex items-center gap-1.5 ${PORTAL_ROLE.heading}`}>
              <KeyRound className={`w-4 h-4 ${PORTAL_ROLE.iconWarning} shrink-0`} />
              <span>One-Time First-Login Handoff for {issuedCredentialNotice.name}</span>
            </p>
            <p className={`font-mono text-[11px] ${PORTAL_ROLE.body} break-all`}>
              Email: {issuedCredentialNotice.email} · Temporary Token/Password:{' '}
              <strong className={PORTAL_ROLE.heading}>{issuedCredentialNotice.secret}</strong>
            </p>
            <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
              {issuedCredentialNotice.mustChange
                ? 'User must replace this temporary credential from My Profile on first login before performing dashboard actions.'
                : 'Initial password stored cleanly. Share securely and dismiss once copied.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyIssuedCredential()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} text-xs font-semibold cursor-pointer whitespace-nowrap`}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedCredential ? 'Copied' : 'Copy Credentials'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIssuedCredentialNotice(null)}
              className={`p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
              aria-label="Dismiss credential notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className={`px-4 py-3 ${PORTAL_ROLE.calloutDanger} text-xs font-medium flex items-center justify-between gap-3`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="opacity-80 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Provisioning Actions */}
      <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-5`}>
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b ${PORTAL_ROLE.divider} pb-4`}>
          <div className="space-y-1 min-w-0">
            <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
              University User Directory &amp; Account Provisioning
            </h2>
            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
              Create officer and faculty accounts across all 33 university offices and academic departments, provision new administrator accounts, and manage directory permissions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openCreateOfficerModal()}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${PORTAL_ROLE.btnPrimary} whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Office / Faculty Account</span>
            </button>
            <button
              type="button"
              onClick={openCreateAdminModal}
              title="Add another administrator with your exact same full system powers"
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${PORTAL_ROLE.btnOutline} whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <ShieldPlus className="w-4 h-4" />
              <span>Add Co-Admin</span>
            </button>
            <button
              type="button"
              onClick={() => void loadUsers()}
              disabled={loading}
              aria-label="Refresh directory"
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium ${PORTAL_ROLE.btnNeutral} whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <dl className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`${PORTAL_ROLE.calloutMetric} px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>Total Directory Accounts</dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {summary.total}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutHonor} px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>University Admins</dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {summary.admins}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutWarning} px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>Officers &amp; Faculty</dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {summary.officersAndTeachers}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutUrgent} px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>Pending Approvals</dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {summary.pending}
            </dd>
          </div>
        </dl>

        {/* Search & Filter Toolbar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
          <div className="lg:col-span-5 relative min-w-0">
            <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
            <input
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, academic ID, office, or designation..."
              className={`w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-11 sm:pr-8 py-2 text-xs ${PORTAL_ROLE.input}`}
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear directory search"
                className={`absolute right-0.5 sm:right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[28px] sm:min-h-[28px] inline-flex items-center justify-center rounded-md ${PORTAL_ROLE.secondary} hover:opacity-80 cursor-pointer transition-opacity`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="lg:col-span-3 min-w-0">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | 'officers' | UserRole)}
              aria-label="Filter by role"
              className={`w-full min-h-[38px] px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
            >
              <option value="all">All Roles ({summary.total})</option>
              <option value="admin">Admins ({summary.admins})</option>
              <option value="officers">Officers &amp; Faculty ({summary.officersAndTeachers})</option>
              <option value="teacher">Teachers Only</option>
              <option value="chairman">Department Chairmen</option>
              <option value="dean">Faculty Deans</option>
              <option value="advisor">Student Advisors</option>
              <option value="registrar">Administrative / Registrar Officers</option>
              <option value="vc">Vice-Chancellor / Pro-VC Office</option>
              <option value="proctor">Proctor Office</option>
              <option value="library">Central Library Office</option>
              <option value="hall">Hall Provosts</option>
              <option value="student">Students ({summary.students})</option>
            </select>
          </div>

          <div className="lg:col-span-4 min-w-0">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              aria-label="Filter by office or department"
              className={`w-full min-h-[38px] px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
            >
              <option value="ALL">All 33 University Offices &amp; Departments</option>
              {groupedUnitOptions.map((grp) => (
                <optgroup key={grp.label} label={grp.label}>
                  {grp.items.map((opt) => (
                    <option key={opt.key} value={opt.code}>
                      {opt.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        {/* Approval Status Segmented Filter & View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={`flex flex-wrap items-center gap-1 p-1 max-w-full rounded-xl ${PORTAL_ROLE.cardSubtle}`}>
            {(
              [
                { id: 'all', label: 'All Statuses' },
                { id: 'approved', label: 'Approved' },
                { id: 'pending', label: `Pending (${summary.pending})` },
                { id: 'rejected', label: 'Rejected' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  statusFilter === item.id
                    ? PORTAL_ROLE.btnPrimary
                    : `${PORTAL_ROLE.secondary} hover:bg-[var(--app-surface-2)]`
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 max-w-full">
            <div className={`flex flex-wrap items-center gap-1 p-1 max-w-full rounded-xl ${PORTAL_ROLE.cardSubtle}`}>
              <button
                type="button"
                onClick={() => setAccountViewMode('department')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  accountViewMode === 'department'
                    ? PORTAL_ROLE.btnPrimary
                    : `${PORTAL_ROLE.secondary} hover:bg-[var(--app-surface-2)]`
                }`}
              >
                By Department &amp; Office
              </button>
              <button
                type="button"
                onClick={() => setAccountViewMode('table')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  accountViewMode === 'table'
                    ? PORTAL_ROLE.btnPrimary
                    : `${PORTAL_ROLE.secondary} hover:bg-[var(--app-surface-2)]`
                }`}
              >
                All Accounts Table
              </button>
            </div>
            <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
              Showing {filteredUsers.length} of {users.length} accounts
            </p>
          </div>
        </div>

        {/* Directory Table / Department-Grouped View */}
        {loading && users.length === 0 ? (
          <div className="space-y-2 py-4">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-14 rounded-xl bg-[var(--app-surface-3)] animate-pulse"
              />
            ))}
          </div>
        ) : accountViewMode === 'department' ? (
          academicDepartmentGroups.length === 0 &&
          adminOfficeGroups.length === 0 &&
          centralOfficeUsers.length === 0 ? (
            <div className={`${PORTAL_ROLE.cardSubtle} p-8 text-center space-y-3`}>
              <p className={`text-sm font-medium ${PORTAL_ROLE.heading}`}>
                No departments or accounts match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRoleFilter('all');
                  setStatusFilter('all');
                  setUnitFilter('ALL');
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {academicDepartmentGroups.map(({ department, users: deptUsers }) => {
                const deptCode = department.code.toUpperCase();
                const historyList = department.chairmanHistory || [];
                const isHistoryOpen = Boolean(expandedHistoryDepts[deptCode]);
                const chairmanCount = deptUsers.filter((u) => u.role === 'chairman').length;
                const teacherCount = deptUsers.filter((u) => u.role === 'teacher').length;
                const studentCount = deptUsers.filter((u) => u.role === 'student').length;
                const officerCount = deptUsers.length - chairmanCount - teacherCount - studentCount;

                return (
                  <div
                    key={department.id}
                    className={`${PORTAL_ROLE.card} rounded-xl overflow-hidden`}
                  >
                    <div className={`px-5 py-4 ${PORTAL_ROLE.cardSubtle} rounded-none border-0 border-b ${PORTAL_ROLE.divider} flex flex-col lg:flex-row lg:items-center justify-between gap-3`}>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                            Department of {department.name}
                          </h3>
                          <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeTint}`}>
                            {deptCode}
                            {department.officialCode ? ` (${department.officialCode})` : ''}
                          </span>
                        </div>
                        <p className={`text-xs ${PORTAL_ROLE.secondary} flex flex-wrap items-center gap-x-2 gap-y-0.5`}>
                          <span>
                            Current Chairman:{' '}
                            <strong className={PORTAL_ROLE.heading}>{department.chairmanName}</strong>
                          </span>
                          {department.chairmanSince && (
                            <span className={`font-mono text-[11px] ${PORTAL_ROLE.heading} tabular-nums`}>
                              · Since {department.chairmanSince}
                            </span>
                          )}
                          <span className={PORTAL_ROLE.secondary} aria-hidden="true">
                            ·
                          </span>
                          <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                            {chairmanCount} Chairman · {teacherCount} Teachers · {officerCount}{' '}
                            Officers · {studentCount} Students
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHistoryDepts((prev) => ({
                              ...prev,
                              [deptCode]: !prev[deptCode],
                            }))
                          }
                          className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium ${PORTAL_ROLE.btnNeutral} cursor-pointer whitespace-nowrap tabular-nums`}
                        >
                          <History className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning}`} />
                          <span>Chairman History ({historyList.length})</span>
                          {isHistoryOpen ? (
                            <ChevronUp className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary}`} />
                          ) : (
                            <ChevronDown className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary}`} />
                          )}
                        </button>
                      </div>
                    </div>

                    {isHistoryOpen && (
                      <div className={`px-5 py-4 ${PORTAL_ROLE.calloutWarning} rounded-none border-x-0 border-t-0 border-b ${PORTAL_ROLE.divider} space-y-3 text-xs`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className={`font-semibold ${PORTAL_ROLE.heading}`}>
                            Chairman Tenure &amp; Past Chairmen Ledger ({deptCode})
                          </p>
                          <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeWarning} tabular-nums`}>
                            Active: {department.chairmanName}
                            {department.chairmanSince ? ` (From ${department.chairmanSince})` : ''}
                          </span>
                        </div>
                        {historyList.length === 0 ? (
                          <p className={PORTAL_ROLE.body}>
                            No former Chairmen have been archived yet for {deptCode}. Appointing a
                            department teacher as Chairman automatically moves the current Chairman
                            here with start and end dates.
                          </p>
                        ) : (
                          <div className={`rounded-lg border ${PORTAL_ROLE.divider} ${PORTAL_ROLE.card} overflow-hidden`}>
                            {/* Mobile card stack */}
                            <div className={`md:hidden divide-y ${PORTAL_ROLE.divider}`}>
                              {historyList.map((entry) => (
                                <div key={entry.id} className="p-3.5 space-y-1.5 text-xs">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className={`font-semibold ${PORTAL_ROLE.heading}`}>{entry.name}</p>
                                    <span className={`font-mono text-[11px] ${PORTAL_ROLE.body} tabular-nums`}>
                                      {entry.startedAt
                                        ? `${entry.startedAt} -> ${entry.endedAt}`
                                        : `Ended ${entry.endedAt}`}
                                    </span>
                                  </div>
                                  {entry.designation && (
                                    <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>{entry.designation}</p>
                                  )}
                                  {entry.email && (
                                    <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>{entry.email}</p>
                                  )}
                                  <p className={PORTAL_ROLE.body}>{entry.note || 'Chairman transition archived'}</p>
                                  {entry.appointedBy && (
                                    <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>By {entry.appointedBy}</p>
                                  )}
                                </div>
                              ))}
                            </div>

                            {/* Desktop table */}
                            <div className="hidden md:block overflow-x-auto">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className={`${PORTAL_ROLE.tableHead} border-b ${PORTAL_ROLE.divider} font-medium`}>
                                    <th className="py-2 px-3">Former Chairman</th>
                                    <th className="py-2 px-3">Tenure Dates</th>
                                    <th className="py-2 px-3">Recorded By &amp; Notes</th>
                                  </tr>
                                </thead>
                                <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                                  {historyList.map((entry) => (
                                    <tr key={entry.id} className={PORTAL_ROLE.row}>
                                      <td className="py-2.5 px-3 align-top">
                                        <p className={`font-semibold ${PORTAL_ROLE.heading}`}>{entry.name}</p>
                                        {entry.designation && (
                                          <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                                            {entry.designation}
                                          </p>
                                        )}
                                        {entry.email && (
                                          <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                                            {entry.email}
                                          </p>
                                        )}
                                      </td>
                                      <td className={`py-2.5 px-3 align-top font-mono text-[11px] ${PORTAL_ROLE.body} whitespace-nowrap tabular-nums`}>
                                        {entry.startedAt
                                          ? `${entry.startedAt} -> ${entry.endedAt}`
                                          : `Ended ${entry.endedAt}`}
                                      </td>
                                      <td className={`py-2.5 px-3 align-top ${PORTAL_ROLE.body}`}>
                                        <p>{entry.note || 'Chairman transition archived'}</p>
                                        {entry.appointedBy && (
                                          <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} mt-0.5`}>
                                            By {entry.appointedBy}
                                          </p>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {deptUsers.length === 0 ? (
                      <div className={`px-5 py-4 flex flex-wrap items-center justify-between gap-2 text-xs ${PORTAL_ROLE.secondary}`}>
                        <span>No dashboard accounts provisioned yet under {deptCode}.</span>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileDeptFilter(deptCode);
                            setActiveSection('existing-profiles');
                          }}
                          className={`font-semibold ${PORTAL_ROLE.link} cursor-pointer`}
                        >
                          View {deptCode} Existing Profiles
                        </button>
                      </div>
                    ) : (
                      <div>
                        {/* Mobile card stack */}
                        <div className={`md:hidden divide-y ${PORTAL_ROLE.divider}`}>
                          {deptUsers.map((u) => {
                            const isSelf = u.id === currentUser.id;
                            const isBusy = busyUserId === u.id;
                            const isDeleting = confirmDeleteId === u.id;
                            const canAppointChairman =
                              u.role === 'teacher' && u.approvalStatus === 'approved';
                            return (
                              <div key={u.id} className="p-4 space-y-2.5 text-xs">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 space-y-0.5">
                                    <p className={`font-semibold text-sm ${PORTAL_ROLE.heading} flex flex-wrap items-center gap-1.5`}>
                                      <span>{u.name}</span>
                                      {u.role === 'chairman' && (
                                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                                          Current Chairman
                                        </span>
                                      )}
                                      {isSelf && (
                                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-medium ${PORTAL_ROLE.badgeHonor}`}>
                                          Current Session
                                        </span>
                                      )}
                                    </p>
                                    {u.designation && (
                                      <p className={`text-xs ${PORTAL_ROLE.body}`}>{u.designation}</p>
                                    )}
                                    <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                      {u.email}
                                    </p>
                                  </div>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium shrink-0 ${
                                      u.approvalStatus === 'approved'
                                        ? PORTAL_ROLE.badgeTint
                                        : u.approvalStatus === 'rejected'
                                        ? PORTAL_ROLE.badgeDanger
                                        : PORTAL_ROLE.badgeWarning
                                    }`}
                                  >
                                    <span className="capitalize">{u.approvalStatus}</span>
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className={`font-medium ${PORTAL_ROLE.heading}`}>
                                    {ROLE_DISPLAY_NAMES[u.role]}
                                  </span>
                                  <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                    · ID: {u.academicId}
                                  </span>
                                  {(u.role === 'teacher' || u.claimedFacultyMemberId) && (
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                        u.claimedFacultyMemberId
                                          ? PORTAL_ROLE.badgeTint
                                          : PORTAL_ROLE.badgeWarning
                                      }`}
                                    >
                                      {u.claimedFacultyMemberId
                                        ? `Profile Claimed (${u.claimedDepartmentCode || u.departmentCode})`
                                        : 'Profile Unclaimed'}
                                    </span>
                                  )}
                                  {u.mustChangePassword && (
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeWarning}`}>
                                      <Clock className="w-3 h-3 shrink-0" />
                                      <span>First-login reset pending</span>
                                    </span>
                                  )}
                                </div>

                                <div className="pt-0.5">
                                  {isDeleting ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => void handleConfirmDelete(u)}
                                        className={`min-h-[36px] px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                                      >
                                        Confirm Delete
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => setConfirmDeleteId(null)}
                                        className={`min-h-[36px] px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {canAppointChairman && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => openAppointChairmanModal(department, u)}
                                          className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                        >
                                          <Award className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning}`} />
                                          <span>Appoint Chairman</span>
                                        </button>
                                      )}
                                      {u.approvalStatus !== 'approved' && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => void handleQuickApproval(u, 'approved')}
                                          className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                          Approve
                                        </button>
                                      )}
                                      {u.approvalStatus === 'pending' && !isSelf && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => void handleQuickApproval(u, 'rejected')}
                                          className={`min-h-[36px] px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                        >
                                          Reject
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => openEditModalFor(u)}
                                        className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => {
                                          setError(null);
                                          setPasswordTarget(u);
                                          setNewPassword('');
                                          setShowResetPassword(false);
                                          setResetMustChange(true);
                                        }}
                                        className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                      >
                                        <KeyRound className="w-3.5 h-3.5" />
                                        Password
                                      </button>
                                      {!isSelf && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => setConfirmDeleteId(u.id)}
                                          className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          Delete
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Desktop table */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className={`${PORTAL_ROLE.tableHead} border-b ${PORTAL_ROLE.divider} font-medium`}>
                                <th className="py-2.5 px-4">User &amp; Contact</th>
                                <th className="py-2.5 px-3">Role &amp; ID</th>
                                <th className="py-2.5 px-3">Status</th>
                                <th className="py-2.5 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                              {deptUsers.map((u) => {
                                const isSelf = u.id === currentUser.id;
                                const isBusy = busyUserId === u.id;
                                const isDeleting = confirmDeleteId === u.id;
                                const canAppointChairman =
                                  u.role === 'teacher' && u.approvalStatus === 'approved';

                                return (
                                  <tr
                                    key={u.id}
                                    className={PORTAL_ROLE.row}
                                  >
                                    <td className="py-3 px-4 align-top">
                                      <div className="space-y-0.5 min-w-[190px]">
                                        <p className={`font-semibold text-sm ${PORTAL_ROLE.heading} flex flex-wrap items-center gap-1.5`}>
                                          <span>{u.name}</span>
                                          {u.role === 'chairman' && (
                                            <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                                              Current Chairman
                                            </span>
                                          )}
                                          {isSelf && (
                                            <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-medium ${PORTAL_ROLE.badgeHonor}`}>
                                              Current Session
                                            </span>
                                          )}
                                        </p>
                                        {u.designation && (
                                          <p className={`text-xs ${PORTAL_ROLE.body}`}>{u.designation}</p>
                                        )}
                                        <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                          {u.email}
                                        </p>
                                      </div>
                                    </td>
                                    <td className="py-3 px-3 align-top whitespace-nowrap">
                                      <div className="space-y-1">
                                        <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                                          {ROLE_DISPLAY_NAMES[u.role]}
                                        </p>
                                        <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                          ID: {u.academicId}
                                        </p>
                                        {(u.role === 'teacher' || u.claimedFacultyMemberId) && (
                                          <p>
                                            <span
                                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                                u.claimedFacultyMemberId
                                                  ? PORTAL_ROLE.badgeTint
                                                  : PORTAL_ROLE.badgeWarning
                                              }`}
                                            >
                                              {u.claimedFacultyMemberId
                                                ? `Profile Claimed (${u.claimedDepartmentCode || u.departmentCode})`
                                                : 'Profile Unclaimed'}
                                            </span>
                                          </p>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-3 px-3 align-top whitespace-nowrap">
                                      <div className="space-y-1">
                                        <span
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                                            u.approvalStatus === 'approved'
                                              ? PORTAL_ROLE.badgeTint
                                              : u.approvalStatus === 'rejected'
                                              ? PORTAL_ROLE.badgeDanger
                                              : PORTAL_ROLE.badgeWarning
                                          }`}
                                        >
                                          {u.approvalStatus === 'approved' ? (
                                            <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                                          ) : u.approvalStatus === 'rejected' ? (
                                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                                          ) : null}
                                          <span className="capitalize">{u.approvalStatus}</span>
                                        </span>
                                        {u.mustChangePassword && (
                                          <p className="block">
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeWarning}`}>
                                              <Clock className="w-3 h-3 shrink-0" />
                                              <span>First-login reset pending</span>
                                            </span>
                                          </p>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-3 px-4 align-top">
                                      {isDeleting ? (
                                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                          <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeDanger} mr-1`}>
                                            Delete user?
                                          </span>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => void handleConfirmDelete(u)}
                                            className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                                          >
                                            Confirm
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => setConfirmDeleteId(null)}
                                            className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                                          {canAppointChairman && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() =>
                                                openAppointChairmanModal(department, u)
                                              }
                                              title={`Appoint ${u.name} as Chairman of ${deptCode}`}
                                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                            >
                                              <Award className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning}`} />
                                              <span>Appoint Chairman</span>
                                            </button>
                                          )}
                                          {u.approvalStatus !== 'approved' && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => void handleQuickApproval(u, 'approved')}
                                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                            >
                                              <Check className="w-3.5 h-3.5" />
                                              Approve
                                            </button>
                                          )}
                                          {u.approvalStatus === 'pending' && !isSelf && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => void handleQuickApproval(u, 'rejected')}
                                              className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                            >
                                              Reject
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => openEditModalFor(u)}
                                            title="Edit account, role, or office"
                                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                          >
                                            <Edit3 className="w-3.5 h-3.5" />
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => {
                                              setError(null);
                                              setPasswordTarget(u);
                                              setNewPassword('');
                                              setShowResetPassword(false);
                                              setResetMustChange(true);
                                            }}
                                            title="Reset account password"
                                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                          >
                                            <KeyRound className="w-3.5 h-3.5" />
                                            Password
                                          </button>
                                          {!isSelf && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => setConfirmDeleteId(u.id)}
                                              title="Delete account"
                                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                              Delete
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {adminOfficeGroups.length > 0 && (
                <div className={`${PORTAL_ROLE.card} rounded-xl overflow-hidden`}>
                  <div className={`px-5 py-4 ${PORTAL_ROLE.cardSubtle} rounded-none border-0 border-b ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-between gap-3`}>
                    <div>
                      <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                        University Administration Offices ({adminOfficeGroups.length} of {universityOffices.length})
                      </h3>
                      <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                        All 33 executive, administrative, hall, welfare, and research/ICT offices. Create or manage dashboard accounts per office.
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${PORTAL_ROLE.badgeTint} tabular-nums`}>
                      {adminOfficeGroups.reduce((acc, g) => acc + g.users.length, 0)} Active Accounts
                    </span>
                  </div>

                  <div className={`divide-y ${PORTAL_ROLE.divider}`}>
                    {adminOfficeGroups.map(({ office, users: officeUsers }) => (
                      <div key={office.key} className="p-4 sm:px-5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className={`text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                                {office.name}
                              </h4>
                              <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeTint}`}>
                                {office.code}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeNeutral}`}>
                                {office.category}
                              </span>
                            </div>
                            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                              Default Role: <strong className={PORTAL_ROLE.heading}>{ROLE_DISPLAY_NAMES[office.defaultRole]}</strong> · {office.defaultAffiliation} ·{' '}
                              <span className="font-mono tabular-nums">
                                {officeUsers.length} {officeUsers.length === 1 ? 'account' : 'accounts'}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openCreateOfficerModal(office.key)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${PORTAL_ROLE.btnOutline} whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center`}
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Create {office.code} Account</span>
                          </button>
                        </div>

                        {officeUsers.length > 0 && (
                          <div className={`rounded-lg border ${PORTAL_ROLE.divider} overflow-hidden`}>
                            {/* Mobile card stack */}
                            <div className={`md:hidden divide-y ${PORTAL_ROLE.divider}`}>
                              {officeUsers.map((u) => {
                                const isSelf = u.id === currentUser.id;
                                const isBusy = busyUserId === u.id;
                                const isDeleting = confirmDeleteId === u.id;
                                return (
                                  <div key={u.id} className="p-3.5 space-y-2 text-xs">
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0 space-y-0.5">
                                        <p className={`font-semibold ${PORTAL_ROLE.heading}`}>{u.name}</p>
                                        {u.designation && (
                                          <p className={`text-[11px] ${PORTAL_ROLE.body}`}>{u.designation}</p>
                                        )}
                                        <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                          {u.email}
                                        </p>
                                      </div>
                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium shrink-0 ${
                                          u.approvalStatus === 'approved'
                                            ? PORTAL_ROLE.badgeTint
                                            : u.approvalStatus === 'rejected'
                                            ? PORTAL_ROLE.badgeDanger
                                            : PORTAL_ROLE.badgeWarning
                                        }`}
                                      >
                                        <span className="capitalize">{u.approvalStatus}</span>
                                      </span>
                                    </div>
                                    <p className={`text-[11px] ${PORTAL_ROLE.body}`}>
                                      {ROLE_DISPLAY_NAMES[u.role]} · <span className="font-mono tabular-nums">ID: {u.academicId}</span>
                                    </p>
                                    <div>
                                      {isDeleting ? (
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => void handleConfirmDelete(u)}
                                            className={`min-h-[34px] px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                                          >
                                            Confirm Delete
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => setConfirmDeleteId(null)}
                                            className={`min-h-[34px] px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          {u.approvalStatus !== 'approved' && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => void handleQuickApproval(u, 'approved')}
                                              className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer`}
                                            >
                                              <Check className="w-3 h-3" />
                                              Approve
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => openEditModalFor(u)}
                                            className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer`}
                                          >
                                            <Edit3 className="w-3 h-3" />
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => {
                                              setError(null);
                                              setPasswordTarget(u);
                                              setNewPassword('');
                                              setShowResetPassword(false);
                                              setResetMustChange(true);
                                            }}
                                            className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer`}
                                          >
                                            <KeyRound className="w-3 h-3" />
                                            Password
                                          </button>
                                          {!isSelf && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => setConfirmDeleteId(u.id)}
                                              className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer`}
                                            >
                                              <Trash2 className="w-3 h-3" />
                                              Delete
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Desktop table */}
                            <div className="hidden md:block overflow-x-auto">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className={`${PORTAL_ROLE.tableHead} border-b ${PORTAL_ROLE.divider} font-medium`}>
                                    <th className="py-2 px-3">Officer &amp; Contact</th>
                                    <th className="py-2 px-3">Role &amp; ID</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 px-3 text-right">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                                  {officeUsers.map((u) => {
                                    const isSelf = u.id === currentUser.id;
                                    const isBusy = busyUserId === u.id;
                                    const isDeleting = confirmDeleteId === u.id;
                                    return (
                                      <tr key={u.id} className={PORTAL_ROLE.row}>
                                        <td className="py-2.5 px-3 align-top">
                                          <p className={`font-semibold ${PORTAL_ROLE.heading}`}>{u.name}</p>
                                          {u.designation && (
                                            <p className={`text-[11px] ${PORTAL_ROLE.body}`}>{u.designation}</p>
                                          )}
                                          <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                            {u.email}
                                          </p>
                                        </td>
                                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                                          <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                                            {ROLE_DISPLAY_NAMES[u.role]}
                                          </p>
                                          <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                            ID: {u.academicId}
                                          </p>
                                        </td>
                                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                                          <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                                              u.approvalStatus === 'approved'
                                                ? PORTAL_ROLE.badgeTint
                                                : u.approvalStatus === 'rejected'
                                                ? PORTAL_ROLE.badgeDanger
                                                : PORTAL_ROLE.badgeWarning
                                            }`}
                                          >
                                            <span className="capitalize">{u.approvalStatus}</span>
                                          </span>
                                        </td>
                                        <td className="py-2.5 px-3 align-top">
                                          {isDeleting ? (
                                            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                              <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => void handleConfirmDelete(u)}
                                                className={`px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                                              >
                                                Confirm
                                              </button>
                                              <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => setConfirmDeleteId(null)}
                                                className={`px-2.5 py-1 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                                              >
                                                Cancel
                                              </button>
                                            </div>
                                          ) : (
                                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                                              {u.approvalStatus !== 'approved' && (
                                                <button
                                                  type="button"
                                                  disabled={isBusy}
                                                  onClick={() => void handleQuickApproval(u, 'approved')}
                                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer`}
                                                >
                                                  <Check className="w-3 h-3" />
                                                  Approve
                                                </button>
                                              )}
                                              <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => openEditModalFor(u)}
                                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer`}
                                              >
                                                <Edit3 className="w-3 h-3" />
                                                Edit
                                              </button>
                                              <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => {
                                                  setError(null);
                                                  setPasswordTarget(u);
                                                  setNewPassword('');
                                                  setShowResetPassword(false);
                                                  setResetMustChange(true);
                                                }}
                                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer`}
                                              >
                                                <KeyRound className="w-3 h-3" />
                                                Password
                                              </button>
                                              {!isSelf && (
                                                <button
                                                  type="button"
                                                  disabled={isBusy}
                                                  onClick={() => setConfirmDeleteId(u.id)}
                                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer`}
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                  Delete
                                                </button>
                                              )}
                                            </div>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {centralOfficeUsers.length > 0 && (
                <div className={`${PORTAL_ROLE.card} rounded-xl overflow-hidden`}>
                  <div className={`px-5 py-4 ${PORTAL_ROLE.cardSubtle} rounded-none border-0 border-b ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-between gap-2`}>
                    <div>
                      <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                        Central Administration &amp; System Governance
                      </h3>
                      <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                        University system administrators and cross-unit accounts.
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${PORTAL_ROLE.badgeMetric} tabular-nums`}>
                      {centralOfficeUsers.length}{' '}
                      {centralOfficeUsers.length === 1 ? 'Account' : 'Accounts'}
                    </span>
                  </div>
                  <div>
                    {/* Mobile card stack */}
                    <div className={`md:hidden divide-y ${PORTAL_ROLE.divider}`}>
                      {centralOfficeUsers.map((u) => {
                        const isSelf = u.id === currentUser.id;
                        const isBusy = busyUserId === u.id;
                        const isDeleting = confirmDeleteId === u.id;
                        return (
                          <div key={u.id} className="p-4 space-y-2.5 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 space-y-0.5">
                                <p className={`font-semibold text-sm ${PORTAL_ROLE.heading} flex flex-wrap items-center gap-1.5`}>
                                  <span>{u.name}</span>
                                  {isSelf && (
                                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-medium ${PORTAL_ROLE.badgeHonor}`}>
                                      Current Session
                                    </span>
                                  )}
                                </p>
                                {u.designation && (
                                  <p className={`text-xs ${PORTAL_ROLE.body}`}>{u.designation}</p>
                                )}
                                <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                  {u.email}
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium shrink-0 ${
                                  u.approvalStatus === 'approved'
                                    ? PORTAL_ROLE.badgeTint
                                    : u.approvalStatus === 'rejected'
                                    ? PORTAL_ROLE.badgeDanger
                                    : PORTAL_ROLE.badgeWarning
                                }`}
                              >
                                <span className="capitalize">{u.approvalStatus}</span>
                              </span>
                            </div>
                            <p className={`text-[11px] ${PORTAL_ROLE.body}`}>
                              {ROLE_DISPLAY_NAMES[u.role]} ·{' '}
                              <span className="font-mono">{u.officeName || u.departmentCode} · {u.academicId}</span>
                            </p>
                            {u.mustChangePassword && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeWarning}`}>
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>First-login reset pending</span>
                              </span>
                            )}
                            <div>
                              {isDeleting ? (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleConfirmDelete(u)}
                                    className={`min-h-[36px] px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className={`min-h-[36px] px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {u.approvalStatus !== 'approved' && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleQuickApproval(u, 'approved')}
                                      className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      Approve
                                    </button>
                                  )}
                                  {u.approvalStatus === 'pending' && !isSelf && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleQuickApproval(u, 'rejected')}
                                      className={`min-h-[36px] px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                    >
                                      Reject
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => openEditModalFor(u)}
                                    className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setError(null);
                                      setPasswordTarget(u);
                                      setNewPassword('');
                                      setShowResetPassword(false);
                                      setResetMustChange(true);
                                    }}
                                    className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                  >
                                    <KeyRound className="w-3.5 h-3.5" />
                                    Password
                                  </button>
                                  {!isSelf && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => setConfirmDeleteId(u.id)}
                                      className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Delete
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`${PORTAL_ROLE.tableHead} border-b ${PORTAL_ROLE.divider} font-medium`}>
                            <th className="py-2.5 px-4">User &amp; Contact</th>
                            <th className="py-2.5 px-3">Role &amp; Office</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                          {centralOfficeUsers.map((u) => {
                            const isSelf = u.id === currentUser.id;
                            const isBusy = busyUserId === u.id;
                            const isDeleting = confirmDeleteId === u.id;
                            return (
                              <tr
                                key={u.id}
                                className={PORTAL_ROLE.row}
                              >
                                <td className="py-3 px-4 align-top">
                                  <div className="space-y-0.5 min-w-[190px]">
                                    <p className={`font-semibold text-sm ${PORTAL_ROLE.heading} flex flex-wrap items-center gap-1.5`}>
                                      <span>{u.name}</span>
                                      {isSelf && (
                                        <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-medium ${PORTAL_ROLE.badgeHonor}`}>
                                          Current Session
                                        </span>
                                      )}
                                    </p>
                                    {u.designation && (
                                      <p className={`text-xs ${PORTAL_ROLE.body}`}>{u.designation}</p>
                                    )}
                                    <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                                      {u.email}
                                    </p>
                                  </div>
                                </td>
                                <td className="py-3 px-3 align-top">
                                  <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                                    {ROLE_DISPLAY_NAMES[u.role]}
                                  </p>
                                  <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                                    {u.officeName || u.departmentCode} · {u.academicId}
                                  </p>
                                </td>
                                <td className="py-3 px-3 align-top whitespace-nowrap">
                                  <div className="space-y-1">
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                                        u.approvalStatus === 'approved'
                                          ? PORTAL_ROLE.badgeTint
                                          : u.approvalStatus === 'rejected'
                                          ? PORTAL_ROLE.badgeDanger
                                          : PORTAL_ROLE.badgeWarning
                                      }`}
                                    >
                                      {u.approvalStatus === 'approved' ? (
                                        <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                                      ) : u.approvalStatus === 'rejected' ? (
                                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                                      ) : null}
                                      <span className="capitalize">{u.approvalStatus}</span>
                                    </span>
                                    {u.mustChangePassword && (
                                      <p className="block">
                                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeWarning}`}>
                                          <Clock className="w-3 h-3 shrink-0" />
                                          <span>First-login reset pending</span>
                                        </span>
                                      </p>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4 align-top">
                                  {isDeleting ? (
                                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeDanger} mr-1`}>
                                        Delete user?
                                      </span>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => void handleConfirmDelete(u)}
                                        className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                                      >
                                        Confirm
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => setConfirmDeleteId(null)}
                                        className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                                      {u.approvalStatus !== 'approved' && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => void handleQuickApproval(u, 'approved')}
                                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                          Approve
                                        </button>
                                      )}
                                      {u.approvalStatus === 'pending' && !isSelf && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => void handleQuickApproval(u, 'rejected')}
                                          className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                        >
                                          Reject
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => openEditModalFor(u)}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => {
                                          setError(null);
                                          setPasswordTarget(u);
                                          setNewPassword('');
                                          setShowResetPassword(false);
                                          setResetMustChange(true);
                                        }}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                      >
                                        <KeyRound className="w-3.5 h-3.5" />
                                        Password
                                      </button>
                                      {!isSelf && (
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() => setConfirmDeleteId(u.id)}
                                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          Delete
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        ) : filteredUsers.length === 0 ? (
          <div className={`${PORTAL_ROLE.cardSubtle} p-8 text-center space-y-3`}>
            <p className={`text-sm font-medium ${PORTAL_ROLE.heading}`}>
              {users.length === 0
                ? 'No directory accounts found yet.'
                : 'No accounts match your search or filter criteria.'}
            </p>
            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
              {users.length === 0
                ? 'Provision your first university officer, faculty member, or administrator account.'
                : 'Try clearing filters or create a new account directly.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {(searchQuery || roleFilter !== 'all' || statusFilter !== 'all' || unitFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setRoleFilter('all');
                    setStatusFilter('all');
                    setUnitFilter('ALL');
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => openCreateOfficerModal()}
                className={`px-4 py-2 text-xs font-semibold rounded-lg ${PORTAL_ROLE.btnPrimary} cursor-pointer`}
              >
                Create Office / Faculty Account
              </button>
            </div>
          </div>
        ) : (
          <div className={`rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
            {/* Mobile card stack */}
            <div className={`md:hidden divide-y ${PORTAL_ROLE.divider}`}>
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUser.id;
                const isBusy = busyUserId === u.id;
                const isDeleting = confirmDeleteId === u.id;
                const officeLabel = u.officeName || u.departmentCode;
                const matchedDept = departmentByCode.get(
                  (u.departmentCode || '').toString().trim().toUpperCase()
                );
                const canAppointChairman =
                  Boolean(matchedDept) &&
                  u.role === 'teacher' &&
                  u.approvalStatus === 'approved';
                return (
                  <div key={u.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className={`font-semibold text-sm ${PORTAL_ROLE.heading} flex flex-wrap items-center gap-1.5`}>
                          <span>{u.name}</span>
                          {isSelf && (
                            <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-medium ${PORTAL_ROLE.badgeHonor}`}>
                              Current Session
                            </span>
                          )}
                        </p>
                        {u.designation && (
                          <p className={`text-xs ${PORTAL_ROLE.body}`}>{u.designation}</p>
                        )}
                        <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                          {u.email}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium shrink-0 ${
                          u.approvalStatus === 'approved'
                            ? PORTAL_ROLE.badgeTint
                            : u.approvalStatus === 'rejected'
                            ? PORTAL_ROLE.badgeDanger
                            : PORTAL_ROLE.badgeWarning
                        }`}
                      >
                        <span className="capitalize">{u.approvalStatus}</span>
                      </span>
                    </div>

                    <div className={`rounded-lg ${PORTAL_ROLE.cardSubtle} px-3 py-2 space-y-0.5`}>
                      <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                        {ROLE_DISPLAY_NAMES[u.role]} · <span className="font-mono tabular-nums">ID: {u.academicId}</span>
                      </p>
                      <p className={PORTAL_ROLE.body}>{officeLabel}</p>
                      <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                        {u.officeCode || u.departmentCode} · {u.hallAffiliation}
                      </p>
                      {(u.role === 'teacher' || u.claimedFacultyMemberId) && (
                        <p className="pt-0.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                              u.claimedFacultyMemberId ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                            }`}
                          >
                            {u.claimedFacultyMemberId
                              ? `Profile Claimed (${u.claimedDepartmentCode || u.departmentCode})`
                              : 'Profile Unclaimed'}
                          </span>
                        </p>
                      )}
                      {u.mustChangePassword && (
                        <p className="pt-0.5">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeWarning}`}>
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>First-login reset pending</span>
                          </span>
                        </p>
                      )}
                    </div>

                    <div>
                      {isDeleting ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleConfirmDelete(u)}
                            className={`min-h-[36px] px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className={`min-h-[36px] px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canAppointChairman && matchedDept && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openAppointChairmanModal(matchedDept, u)}
                              className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                            >
                              <Award className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning}`} />
                              Appoint Chairman
                            </button>
                          )}
                          {u.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickApproval(u, 'approved')}
                              className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </button>
                          )}
                          {u.approvalStatus === 'pending' && !isSelf && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickApproval(u, 'rejected')}
                              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModalFor(u)}
                            className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setError(null);
                              setPasswordTarget(u);
                              setNewPassword('');
                              setShowResetPassword(false);
                              setResetMustChange(true);
                            }}
                            className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Password
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(u.id)}
                              className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`${PORTAL_ROLE.tableHead} border-b ${PORTAL_ROLE.divider} font-medium`}>
                    <th className="py-3 px-4">User &amp; Contact</th>
                    <th className="py-3 px-3">Role &amp; ID</th>
                    <th className="py-3 px-3">Office / Department</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === currentUser.id;
                    const isBusy = busyUserId === u.id;
                    const isDeleting = confirmDeleteId === u.id;
                    const officeLabel = u.officeName || u.departmentCode;
                    const matchedDept = departmentByCode.get(
                      (u.departmentCode || '').toString().trim().toUpperCase()
                    );
                    const canAppointChairman =
                      Boolean(matchedDept) &&
                      u.role === 'teacher' &&
                      u.approvalStatus === 'approved';

                    return (
                      <tr key={u.id} className={PORTAL_ROLE.row}>
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-0.5 min-w-[190px]">
                            <p className={`font-semibold text-sm ${PORTAL_ROLE.heading} flex flex-wrap items-center gap-1.5`}>
                              <span>{u.name}</span>
                              {isSelf && (
                                <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-medium ${PORTAL_ROLE.badgeHonor}`}>
                                  Current Session
                                </span>
                              )}
                            </p>
                            {u.designation && (
                              <p className={`text-xs ${PORTAL_ROLE.body}`}>{u.designation}</p>
                            )}
                            <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                              {u.email}
                            </p>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          <div className="space-y-1">
                            <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                              {ROLE_DISPLAY_NAMES[u.role]}
                            </p>
                            <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                              ID: {u.academicId}
                            </p>
                            {(u.role === 'teacher' || u.claimedFacultyMemberId) && (
                              <p>
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                    u.claimedFacultyMemberId ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                                  }`}
                                >
                                  {u.claimedFacultyMemberId
                                    ? `Profile Claimed (${u.claimedDepartmentCode || u.departmentCode})`
                                    : 'Profile Unclaimed'}
                                </span>
                              </p>
                            )}
                            {u.role === 'teacher' &&
                              ((u.assignedCourses?.length ?? 0) > 0 ||
                                (u.assignedSessions?.length ?? 0) > 0) && (
                                <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} max-w-[210px] truncate`}>
                                  Courses: {(u.assignedCourses || []).join(', ') || '—'}
                                </p>
                              )}
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-top">
                          <div className="space-y-0.5 min-w-[160px] max-w-[240px]">
                            <p className={`font-medium ${PORTAL_ROLE.heading}`}>{officeLabel}</p>
                            <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                              {u.officeCode || u.departmentCode} · {u.hallAffiliation}
                            </p>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                                u.approvalStatus === 'approved'
                                  ? PORTAL_ROLE.badgeTint
                                  : u.approvalStatus === 'rejected'
                                  ? PORTAL_ROLE.badgeDanger
                                  : PORTAL_ROLE.badgeWarning
                              }`}
                            >
                              {u.approvalStatus === 'approved' ? (
                                <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                              ) : u.approvalStatus === 'rejected' ? (
                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                              ) : null}
                              <span className="capitalize">{u.approvalStatus}</span>
                            </span>
                            {u.mustChangePassword && (
                              <p className="block">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeWarning}`}>
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span>First-login reset pending</span>
                                </span>
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          {isDeleting ? (
                            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeDanger} mr-1`}>
                                Delete user?
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleConfirmDelete(u)}
                                className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-semibold disabled:opacity-50 cursor-pointer`}
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {canAppointChairman && matchedDept && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => openAppointChairmanModal(matchedDept, u)}
                                  title={`Appoint ${u.name} as Chairman of ${matchedDept.code}`}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                >
                                  <Award className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning}`} />
                                  Appoint Chairman
                                </button>
                              )}
                              {u.approvalStatus !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleQuickApproval(u, 'approved')}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnPrimary} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                              )}
                              {u.approvalStatus === 'pending' && !isSelf && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleQuickApproval(u, 'rejected')}
                                  className={`px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                >
                                  Reject
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openEditModalFor(u)}
                                title="Edit account, role, or office"
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setError(null);
                                  setPasswordTarget(u);
                                  setNewPassword('');
                                  setShowResetPassword(false);
                                  setResetMustChange(true);
                                }}
                                title="Reset account password"
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                Password
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(u.id)}
                                  title="Delete account"
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
        </>
      )}

      {/* Modal 1: Create Officer or Teacher Account for Any Office / Department
          Kept outside the section ternary so it still mounts when the admin is on
          "Existing Profiles" and clicks Add as People. */}
      {showCreateOfficerModal && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center ${PORTAL_ROLE.modalBackdrop} p-0 sm:p-4`}
          onClick={() => {
            setShowCreateOfficerModal(false);
            setLinkingProfile(null);
            setError(null);
          }}
        >
          <div
            className={`w-full max-w-2xl ${PORTAL_ROLE.modal} rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-current opacity-20" />
            </div>
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.divider} ${PORTAL_ROLE.cardSubtle} rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 shrink-0`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <Building2 className={`w-4 h-4 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                <div className="min-w-0">
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                    {linkingProfile
                      ? `Add ${linkingProfile.member.name} as Dashboard People`
                      : 'Create Officer or Teacher Account'}
                  </h3>
                  <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                    {linkingProfile
                      ? `Creates a dashboard account for ${linkingProfile.departmentCode} and automatically claims this existing directory profile.`
                      : 'Provision faculty or administrative officer credentials for any university office or department.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateOfficerModal(false);
                  setLinkingProfile(null);
                  setError(null);
                }}
                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer shrink-0`}
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOfficerSubmit} className="flex flex-col flex-1 min-h-0 text-xs">
              <div className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
              {error && (
                <div
                  role="alert"
                  className={`p-3 text-xs ${PORTAL_ROLE.calloutDanger}`}
                >
                  {error}
                </div>
              )}
              {linkingProfile && (
                <div className={`px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${PORTAL_ROLE.calloutHonor}`}>
                  <span className={PORTAL_ROLE.body}>
                    Linking to existing profile:{' '}
                    <strong className={PORTAL_ROLE.heading}>{linkingProfile.member.name}</strong> (
                    {linkingProfile.departmentCode} · {linkingProfile.groupLabel})
                  </span>
                  <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeHonor} shrink-0`}>
                    Auto-Claim
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Assigned University Office or Academic Department
                    {linkingProfile ? (
                      <span className={`ml-1.5 font-normal ${PORTAL_ROLE.secondary}`}>
                        (locked while linking directory profile)
                      </span>
                    ) : null}
                  </label>
                  <select
                    required
                    value={officerUnitKey}
                    onChange={(e) => handleOfficerUnitChange(e.target.value)}
                    disabled={Boolean(linkingProfile)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input} disabled:opacity-70 disabled:cursor-not-allowed`}
                  >
                    {groupedUnitOptions.map((grp) => (
                      <optgroup key={grp.label} label={grp.label}>
                        {grp.items.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Dashboard Account Role
                    {linkingProfile && linkingProfile.group !== 'officer' ? (
                      <span className={`ml-1.5 font-normal ${PORTAL_ROLE.secondary}`}>
                        (Teacher or Chairman required to claim faculty profile)
                      </span>
                    ) : null}
                  </label>
                  <select
                    required
                    value={officerRole}
                    onChange={(e) => setOfficerRole(e.target.value as UserRole)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  >
                    {(linkingProfile && linkingProfile.group !== 'officer'
                      ? (['teacher', 'chairman'] as UserRole[])
                      : OFFICER_AND_TEACHER_ROLES
                    ).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_DISPLAY_NAMES[r]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Official Designation
                  </label>
                  <input
                    type="text"
                    value={officerDesignation}
                    onChange={(e) => setOfficerDesignation(e.target.value)}
                    placeholder="e.g. Assistant Professor, Section Officer, Provost"
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={officerName}
                    onChange={(e) => setOfficerName(e.target.value)}
                    placeholder="e.g. Dr. Md. Rafiqul Islam"
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Institutional Email
                    {linkingProfile && !officerEmail.trim() ? (
                      <span className={`ml-1.5 px-1.5 py-0.5 rounded font-normal text-[10px] ${PORTAL_ROLE.badgeWarning}`}>
                        required — profile has no email on file
                      </span>
                    ) : null}
                  </label>
                  <input
                    type="email"
                    required
                    value={officerEmail}
                    onChange={(e) => setOfficerEmail(e.target.value)}
                    placeholder="officer@pust.ac.bd"
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Employee / Academic ID
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={officerAcademicId}
                    onChange={(e) => setOfficerAcademicId(e.target.value)}
                    placeholder="e.g. PUST-FAC-104 or PUST-REG-09"
                    className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Unit Code &amp; Building / Hall
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={officerDeptCode}
                      onChange={(e) => setOfficerDeptCode(e.target.value.toUpperCase())}
                      placeholder="Code"
                      className={`px-2.5 py-2 font-mono uppercase ${PORTAL_ROLE.input}`}
                    />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={officerHallAffiliation}
                      onChange={(e) => setOfficerHallAffiliation(e.target.value)}
                      placeholder="Building / Hall"
                      className={`col-span-2 px-3 py-2 ${PORTAL_ROLE.input}`}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className={`font-medium ${PORTAL_ROLE.body}`}>
                      {officerMustChangePassword
                        ? 'Temporary Password / Token'
                        : 'Initial Password'}
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setOfficerPassword(generateTempLoginToken());
                          setShowOfficerPassword(true);
                          setOfficerMustChangePassword(true);
                        }}
                        className={`text-[11px] font-semibold ${PORTAL_ROLE.link} cursor-pointer`}
                      >
                        Generate Temp Token
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOfficerPassword(generateStrongPassword());
                          setShowOfficerPassword(true);
                        }}
                        className={`text-[11px] font-medium ${PORTAL_ROLE.secondary} hover:underline cursor-pointer`}
                      >
                        Generate Strong
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type={showOfficerPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={officerPassword}
                      onChange={(e) => setOfficerPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className={`w-full pr-9 pl-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowOfficerPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${PORTAL_ROLE.secondary} hover:opacity-80 cursor-pointer`}
                    >
                      {showOfficerPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <label className={`flex items-start gap-2 pt-0.5 text-[11px] ${PORTAL_ROLE.body} cursor-pointer select-none`}>
                    <input
                      type="checkbox"
                      checked={officerMustChangePassword}
                      onChange={(e) => setOfficerMustChangePassword(e.target.checked)}
                      className="mt-0.5 rounded border-[var(--app-border-strong)] accent-[var(--app-accent)]"
                    />
                    <span>
                      Require user to change this temporary password/token from their profile on next login
                    </span>
                  </label>
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Initial Account Status
                  </label>
                  <select
                    value={officerStatus}
                    onChange={(e) => setOfficerStatus(e.target.value as ApprovalStatus)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  >
                    <option value="approved">Approved (Active Immediately)</option>
                    <option value="pending">Pending Review</option>
                  </select>
                </div>

                {officerRole === 'teacher' && (
                  <>
                    <div>
                      <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                        Assigned Courses (optional, comma-separated)
                      </label>
                      <input
                        type="text"
                        value={officerCourses}
                        onChange={(e) => setOfficerCourses(e.target.value)}
                        placeholder="e.g. CSE-3201, CSE-3203"
                        className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                      />
                    </div>
                    <div>
                      <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                        Assigned Sessions (optional, comma-separated)
                      </label>
                      <input
                        type="text"
                        value={officerSessions}
                        onChange={(e) => setOfficerSessions(e.target.value)}
                        placeholder="e.g. 2022-23, 2023-24"
                        className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                      />
                    </div>
                  </>
                )}
              </div>

              </div>

              <div className={`px-4 sm:px-6 py-3.5 border-t ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-end gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateOfficerModal(false);
                    setLinkingProfile(null);
                    setError(null);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-lg ${PORTAL_ROLE.btnNeutral} font-medium cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingOfficer}
                  className={`min-h-[40px] px-5 py-2 rounded-lg ${PORTAL_ROLE.btnPrimary} font-semibold disabled:opacity-60 cursor-pointer`}
                >
                  {creatingOfficer ? 'Creating Account...' : 'Create Officer / Teacher Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Create New University Admin Account */}
      {showCreateAdminModal && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center ${PORTAL_ROLE.modalBackdrop} p-0 sm:p-4`}
          onClick={() => {
            setShowCreateAdminModal(false);
            setError(null);
          }}
        >
          <div
            className={`w-full max-w-lg ${PORTAL_ROLE.modal} rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-current opacity-20" />
            </div>
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.divider} ${PORTAL_ROLE.cardSubtle} rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 shrink-0`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldPlus className={`w-4 h-4 ${PORTAL_ROLE.iconHonor} shrink-0`} />
                <div className="min-w-0">
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                    Add Co-Administrator (Same Full Power)
                  </h3>
                  <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                    Provision an additional admin account with identical, unrestricted permissions.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateAdminModal(false);
                  setError(null);
                }}
                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer shrink-0`}
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAdminSubmit} className="flex flex-col flex-1 min-h-0 text-xs">
              <div className="p-4 sm:p-6 space-y-3.5 overflow-y-auto overscroll-contain flex-1">
              {error && (
                <div
                  role="alert"
                  className={`p-3 text-xs ${PORTAL_ROLE.calloutDanger}`}
                >
                  {error}
                </div>
              )}
              <div className={`p-3.5 leading-relaxed space-y-1 ${PORTAL_ROLE.calloutWarning}`}>
                <p className="font-semibold">Full Administrative Parity</p>
                <p>
                  This account shares your exact system authority: User Directory &amp; Co-Admin provisioning, Audit Log inspection, Public CMS &amp; Edit Mode, Finance &amp; Gateways, and all Academic Office workflows.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Administrator Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="e.g. Md. Tariqul Islam"
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Institutional Email
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin.office@pust.ac.bd"
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Administrator ID
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    placeholder="PUST-ADMIN-02"
                    className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Designation</label>
                  <input
                    type="text"
                    value={adminDesignation}
                    onChange={(e) => setAdminDesignation(e.target.value)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Office Building</label>
                  <input
                    type="text"
                    required
                    value={adminBuilding}
                    onChange={(e) => setAdminBuilding(e.target.value)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className={`font-medium ${PORTAL_ROLE.body}`}>Initial Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        const pw = generateStrongPassword();
                        setAdminPassword(pw);
                        setAdminConfirmPassword(pw);
                        setShowAdminPassword(true);
                      }}
                      className={`text-[11px] font-medium ${PORTAL_ROLE.link} cursor-pointer`}
                    >
                      Generate
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showAdminPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className={`w-full pr-9 pl-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${PORTAL_ROLE.secondary} hover:opacity-80 cursor-pointer`}
                    >
                      {showAdminPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Confirm Password
                  </label>
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Account Status</label>
                  <select
                    value={adminStatus}
                    onChange={(e) => setAdminStatus(e.target.value as ApprovalStatus)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  >
                    <option value="approved">Approved — Immediate Full Admin Login</option>
                    <option value="pending">Pending Review (Login blocked until approved)</option>
                  </select>
                </div>
              </div>

              </div>

              <div className={`px-4 sm:px-6 py-3.5 border-t ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-end gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateAdminModal(false);
                    setError(null);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-lg ${PORTAL_ROLE.btnNeutral} font-medium cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className={`min-h-[40px] px-5 py-2 rounded-lg ${PORTAL_ROLE.btnPrimary} font-semibold disabled:opacity-60 cursor-pointer`}
                >
                  {creatingAdmin ? 'Creating Co-Admin...' : 'Create Co-Admin Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Edit User Details, Role & Office Assignment */}
      {editingUser && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center ${PORTAL_ROLE.modalBackdrop} p-0 sm:p-4`}
          onClick={() => {
            setEditingUser(null);
            setError(null);
          }}
        >
          <div
            className={`w-full max-w-2xl ${PORTAL_ROLE.modal} rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-current opacity-20" />
            </div>
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.divider} ${PORTAL_ROLE.cardSubtle} rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 shrink-0`}>
              <div className="min-w-0">
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} truncate`}>
                  Edit User Account · {editingUser.name}
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  Update role, assigned office or department, designation, and activation state.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null);
                  setError(null);
                }}
                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer shrink-0`}
                aria-label="Close edit modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUserEdit} className="flex flex-col flex-1 min-h-0 text-xs">
              <div className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
              {error && (
                <div
                  role="alert"
                  className={`p-3 text-xs ${PORTAL_ROLE.calloutDanger}`}
                >
                  {error}
                </div>
              )}
              {editRole === 'admin' && editingUser.role !== 'admin' && (
                <div className={`p-3 leading-relaxed ${PORTAL_ROLE.calloutWarning}`}>
                  Promoting this user to <strong>University Admin</strong> grants the exact same full system powers as your own administrator account.
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Email Address</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Role</label>
                  <select
                    value={editRole}
                    disabled={editingUser.id === currentUser.id}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input} disabled:opacity-60`}
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_DISPLAY_NAMES[r]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Account Status</label>
                  <select
                    value={editStatus}
                    disabled={editingUser.id === currentUser.id}
                    onChange={(e) => setEditStatus(e.target.value as ApprovalStatus)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input} disabled:opacity-60`}
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Department / Office Code
                  </label>
                  <input
                    type="text"
                    required
                    value={editDeptCode}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setEditDeptCode(val);
                      setEditOfficeCode(val);
                    }}
                    className={`w-full px-3 py-2 font-mono uppercase ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Assigned Office / Unit Name
                  </label>
                  <select
                    value={
                      officeCatalog.find(
                        (o) =>
                          o.code === editDeptCode &&
                          o.name.replace(/\s+\([^)]+\)$/, '') === editOfficeName
                      )?.key || ''
                    }
                    onChange={(e) => {
                      const found = officeCatalog.find((o) => o.key === e.target.value);
                      if (found) {
                        setEditDeptCode(found.code);
                        setEditOfficeCode(found.code);
                        setEditOfficeName(found.name.replace(/\s+\([^)]+\)$/, ''));
                        setEditHallAffiliation(found.defaultHallAffiliation);
                      }
                    }}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  >
                    <option value="">Keep custom ({editOfficeName || editDeptCode})</option>
                    {groupedUnitOptions.map((grp) => (
                      <optgroup key={grp.label} label={grp.label}>
                        {grp.items.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>Designation</label>
                  <input
                    type="text"
                    value={editDesignation}
                    onChange={(e) => setEditDesignation(e.target.value)}
                    placeholder="Official title / designation"
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Employee / Academic ID
                  </label>
                  <input
                    type="text"
                    required
                    value={editAcademicId}
                    onChange={(e) => setEditAcademicId(e.target.value)}
                    className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Building / Hall Affiliation
                  </label>
                  <input
                    type="text"
                    required
                    value={editHallAffiliation}
                    onChange={(e) => setEditHallAffiliation(e.target.value)}
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                {editRole === 'student' && (
                  <div className="sm:col-span-2">
                    <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                      Academic Session
                    </label>
                    <input
                      type="text"
                      value={editSession}
                      onChange={(e) => setEditSession(e.target.value)}
                      placeholder="e.g. 2024-25"
                      className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                    />
                  </div>
                )}

                {editRole === 'teacher' && (
                  <>
                    <div>
                      <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                        Assigned Courses (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={editCourses}
                        onChange={(e) => setEditCourses(e.target.value)}
                        placeholder="e.g. CSE-3201, CSE-3203"
                        className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                      />
                    </div>
                    <div>
                      <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                        Assigned Sessions (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={editSessions}
                        onChange={(e) => setEditSessions(e.target.value)}
                        placeholder="e.g. 2022-23, 2023-24"
                        className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                      />
                    </div>
                  </>
                )}
              </div>

              </div>

              <div className={`px-4 sm:px-6 py-3.5 border-t ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-end gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setError(null);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-lg ${PORTAL_ROLE.btnNeutral} font-medium cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className={`min-h-[40px] px-5 py-2 rounded-lg ${PORTAL_ROLE.btnPrimary} font-semibold disabled:opacity-60 cursor-pointer`}
                >
                  {savingEdit ? 'Saving...' : 'Save Account Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Admin Password Reset */}
      {passwordTarget && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center ${PORTAL_ROLE.modalBackdrop} p-0 sm:p-4`}
          onClick={() => {
            setPasswordTarget(null);
            setError(null);
          }}
        >
          <div
            className={`w-full max-w-md ${PORTAL_ROLE.modal} rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-current opacity-20" />
            </div>
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.divider} ${PORTAL_ROLE.cardSubtle} rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 shrink-0`}>
              <div className="flex items-center gap-2">
                <KeyRound className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>Reset Password</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPasswordTarget(null);
                  setError(null);
                }}
                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPasswordSubmit} className="flex flex-col flex-1 min-h-0 text-xs">
              <div className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
              {error && (
                <div
                  role="alert"
                  className={`p-3 text-xs ${PORTAL_ROLE.calloutDanger}`}
                >
                  {error}
                </div>
              )}
              <p className={PORTAL_ROLE.secondary}>
                Set a new sign-in password for <strong className={PORTAL_ROLE.heading}>{passwordTarget.name}</strong> ({passwordTarget.email}).
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={`font-medium ${PORTAL_ROLE.body}`}>
                    {resetMustChange ? 'Temporary Password / Token' : 'New Password'}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setNewPassword(generateTempLoginToken());
                        setShowResetPassword(true);
                        setResetMustChange(true);
                      }}
                      className={`text-[11px] font-semibold ${PORTAL_ROLE.link} cursor-pointer`}
                    >
                      Generate Temp Token
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPassword(generateStrongPassword());
                        setShowResetPassword(true);
                      }}
                      className={`text-[11px] font-medium ${PORTAL_ROLE.secondary} hover:underline cursor-pointer`}
                    >
                      Generate Strong
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className={`w-full pr-9 pl-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${PORTAL_ROLE.secondary} hover:opacity-80 cursor-pointer`}
                  >
                    {showResetPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <label className={`flex items-start gap-2 pt-0.5 text-[11px] ${PORTAL_ROLE.body} cursor-pointer select-none`}>
                  <input
                    type="checkbox"
                    checked={resetMustChange}
                    onChange={(e) => setResetMustChange(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--app-border-strong)] accent-[var(--app-accent)]"
                  />
                  <span>
                    Require user to change this temporary credential from My Profile on next login
                  </span>
                </label>
              </div>
              </div>
              <div className={`px-4 sm:px-6 py-3.5 border-t ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-end gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => {
                    setPasswordTarget(null);
                    setError(null);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-lg ${PORTAL_ROLE.btnNeutral} font-medium cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className={`min-h-[40px] px-5 py-2 rounded-lg ${PORTAL_ROLE.btnPrimary} font-semibold disabled:opacity-60 cursor-pointer`}
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 5: Existing Profile Preview & Claim Status */}
      {previewProfile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Existing Faculty Profile Details"
          onClick={() => setPreviewProfile(null)}
          className={`fixed inset-0 z-50 ${PORTAL_ROLE.modalBackdrop} flex items-end sm:items-center justify-center p-0 sm:p-4`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`${PORTAL_ROLE.modal} w-full max-w-2xl rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden`}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-current opacity-20" />
            </div>
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.divider} ${PORTAL_ROLE.cardSubtle} rounded-none border-x-0 border-t-0 flex items-start justify-between gap-3 shrink-0`}>
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-12 h-12 rounded-xl ${PORTAL_ROLE.cardTint} ${PORTAL_ROLE.heading} flex items-center justify-center font-serif text-base font-semibold shrink-0 overflow-hidden`}>
                  {previewProfile.member.photoUrl &&
                  isSafeMediaUrl(previewProfile.member.photoUrl) ? (
                    <img
                      src={previewProfile.member.photoUrl}
                      alt={previewProfile.member.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{previewProfile.member.name.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} font-semibold`}>
                    {previewProfile.departmentCode} · {previewProfile.groupLabel}
                  </p>
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} truncate`}>
                    {previewProfile.member.name}
                  </h3>
                  <p className={`text-xs ${PORTAL_ROLE.secondary} truncate`}>
                    {previewProfile.member.designation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProfile(null)}
                aria-label="Close preview modal"
                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center p-2 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer shrink-0`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 text-xs flex-1">
              <div
                className={`px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${
                  previewProfile.claimedBy ? PORTAL_ROLE.calloutTint : PORTAL_ROLE.calloutWarning
                }`}
              >
                <span className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                  Dashboard Claim Status
                </span>
                {previewProfile.claimedBy ? (
                  <span className={`px-2 py-0.5 rounded font-medium ${PORTAL_ROLE.badgeTintStrong}`}>
                    Claimed by {previewProfile.claimedBy.name} ({previewProfile.claimedBy.email})
                  </span>
                ) : (
                  <span className={`px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                    Unclaimed — Not yet linked to a dashboard user account
                  </span>
                )}
              </div>

              {previewProfile.member.bio && (
                <div className="space-y-1">
                  <p className={`font-semibold ${PORTAL_ROLE.heading}`}>Biography</p>
                  <p className={`${PORTAL_ROLE.body} leading-relaxed whitespace-pre-line`}>
                    {previewProfile.member.bio}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className={`font-semibold ${PORTAL_ROLE.heading}`}>Office &amp; Qualification</p>
                  <p className={`${PORTAL_ROLE.body} mt-1`}>
                    {previewProfile.member.officeLocation || previewProfile.departmentBuilding}
                  </p>
                  {previewProfile.member.qualification && (
                    <p className={`${PORTAL_ROLE.secondary} mt-1`}>{previewProfile.member.qualification}</p>
                  )}
                </div>
                <div>
                  <p className={`font-semibold ${PORTAL_ROLE.heading}`}>Contact Details</p>
                  <div className={`space-y-1 mt-1 font-mono text-[11px] ${PORTAL_ROLE.body}`}>
                    {previewProfile.member.emails?.map((em, i) => (
                      <p key={i}>
                        {em.value} ({em.type})
                      </p>
                    ))}
                    {previewProfile.member.phones?.map((ph, i) => (
                      <p key={i}>
                        {ph.value} ({ph.type})
                      </p>
                    ))}
                    {(!previewProfile.member.emails || previewProfile.member.emails.length === 0) &&
                      (!previewProfile.member.phones ||
                        previewProfile.member.phones.length === 0) && <p>—</p>}
                  </div>
                </div>
              </div>

              {previewProfile.member.researchArea && (
                <div>
                  <p className={`font-semibold ${PORTAL_ROLE.heading}`}>Research Area</p>
                  <p className={`${PORTAL_ROLE.body} mt-1`}>{previewProfile.member.researchArea}</p>
                </div>
              )}

              {previewProfile.member.education && previewProfile.member.education.length > 0 && (
                <div>
                  <p className={`font-semibold ${PORTAL_ROLE.heading}`}>Education</p>
                  <ul className={`list-disc pl-4 ${PORTAL_ROLE.body} mt-1 space-y-0.5`}>
                    {previewProfile.member.education.map((ed, i) => (
                      <li key={i}>{ed}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className={`px-4 sm:px-6 py-3.5 sm:py-4 border-t ${PORTAL_ROLE.divider} ${PORTAL_ROLE.cardSubtle} rounded-none border-x-0 border-b-0 flex flex-wrap items-center justify-between gap-3 shrink-0`}>
              <button
                type="button"
                onClick={() => setPreviewProfile(null)}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium ${PORTAL_ROLE.btnNeutral} cursor-pointer`}
              >
                Close
              </button>
              {previewProfile.claimedBy ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = previewProfile.claimedBy!;
                    setPreviewProfile(null);
                    openEditModalFor(target);
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${PORTAL_ROLE.btnOutline} cursor-pointer`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Manage Linked Account</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const entry = previewProfile;
                    setPreviewProfile(null);
                    openAddPeopleFromProfile(entry);
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${PORTAL_ROLE.btnPrimary} cursor-pointer`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add as People</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal 6: Appoint Department Teacher as Current Chairman */}
      {appointTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Appoint Department Chairman"
          onClick={() => {
            setAppointTarget(null);
            setError(null);
          }}
          className={`fixed inset-0 z-50 ${PORTAL_ROLE.modalBackdrop} flex items-end sm:items-center justify-center p-0 sm:p-4`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg ${PORTAL_ROLE.modal} rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden`}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-current opacity-20" />
            </div>
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.divider} ${PORTAL_ROLE.cardSubtle} rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 shrink-0`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <Award className={`w-4 h-4 ${PORTAL_ROLE.iconWarning} shrink-0`} />
                <div className="min-w-0">
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                    Appoint Chairman · {appointTarget.department.code}
                  </h3>
                  <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                    Department of {appointTarget.department.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAppointTarget(null);
                  setError(null);
                }}
                aria-label="Close modal"
                className={`min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} cursor-pointer shrink-0`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAppointChairmanSubmit} className="flex flex-col flex-1 min-h-0 text-xs">
              <div className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
                {error && (
                  <div
                    role="alert"
                    className={`p-3 text-xs ${PORTAL_ROLE.calloutDanger}`}
                  >
                    {error}
                  </div>
                )}
                <div className={`p-3.5 space-y-2 ${PORTAL_ROLE.calloutWarning}`}>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>
                        Outgoing Chairman (Archived to History)
                      </p>
                      <p className={`font-semibold ${PORTAL_ROLE.heading}`}>
                        {appointTarget.department.chairmanName}
                      </p>
                      {appointTarget.department.chairmanSince && (
                        <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                          Started: {appointTarget.department.chairmanSince}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right min-w-0">
                      <p className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>
                        New Chairman (Appointed)
                      </p>
                      <p className={`font-semibold ${PORTAL_ROLE.heading}`}>
                        {appointTarget.teacher.name}
                      </p>
                      <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                        {appointTarget.teacher.email}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                      Effective Appointment Date
                    </label>
                    <input
                      type="date"
                      required
                      value={appointEffectiveDate}
                      onChange={(e) => setAppointEffectiveDate(e.target.value)}
                      className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                    />
                  </div>
                  {!appointTarget.department.chairmanSince && (
                    <div>
                      <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                        Previous Chairman Start Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={appointPreviousStartedAt}
                        onChange={(e) => setAppointPreviousStartedAt(e.target.value)}
                        className={`w-full px-3 py-2 font-mono ${PORTAL_ROLE.input}`}
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                    Office Order / Transition Note (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={appointNote}
                    onChange={(e) => setAppointNote(e.target.value)}
                    placeholder="e.g. Office Order No. PUST/Reg/2026-114"
                    className={`w-full px-3 py-2 ${PORTAL_ROLE.input}`}
                  />
                </div>

                <label className={`flex items-start gap-2 text-[11px] ${PORTAL_ROLE.body} cursor-pointer select-none`}>
                  <input
                    type="checkbox"
                    checked={appointDemotePrevious}
                    onChange={(e) => setAppointDemotePrevious(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--app-border-strong)] accent-[var(--app-accent)]"
                  />
                  <span>
                    Return any existing active Chairman account in {appointTarget.department.code} to
                    Faculty / Teacher role
                  </span>
                </label>
              </div>

              <div className={`px-4 sm:px-6 py-3.5 border-t ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-end gap-2.5 shrink-0`}>
                <button
                  type="button"
                  onClick={() => {
                    setAppointTarget(null);
                    setError(null);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-lg ${PORTAL_ROLE.btnNeutral} font-medium cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={appointingChairman}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-lg ${PORTAL_ROLE.btnPrimary} font-semibold disabled:opacity-60 cursor-pointer`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>
                    {appointingChairman ? 'Appointing...' : 'Confirm Chairman Appointment'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
