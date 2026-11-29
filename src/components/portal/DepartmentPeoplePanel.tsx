'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  RefreshCw,
  ScrollText,
  Search,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { isSafeMediaUrl } from '../../lib/media';
import { AdminFacultyRequestsPanel } from './AdminFacultyRequestsPanel';
import type {
  ApprovalStatus,
  AuditLogRecord,
  AuthUser,
  CourseRecord,
  DepartmentPersonRecord,
  DepartmentRecord,
  SignupTokenRecord,
} from '../../types/pust';

export type DepartmentPeopleSection =
  | 'teachers'
  | 'existing-profiles'
  | 'faculty-requests'
  | 'students'
  | 'activity';

interface DeptExistingProfileEntry {
  key: string;
  member: DepartmentPersonRecord;
  group: 'faculty' | 'contractual' | 'officer';
  groupLabel: string;
  claimedBy: AuthUser | null;
}

interface DepartmentPeoplePanelProps {
  currentUser: AuthUser;
  departments: DepartmentRecord[];
  initialSection?: DepartmentPeopleSection | null;
  onConsumeInitialSection?: () => void;
  onUsersChanged?: () => void;
  onCmsChange?: () => Promise<void>;
  onPendingFacultyRequestsChange?: (count: number) => void;
}

const PUST_HALL_OPTIONS = [
  'July 06 Hall (Male Hall 1)',
  'Swadhinota Hall (Male Hall 2)',
  'Matribhasha Hall (Female Hall 1)',
  'Ganatantra Hall (Female Hall 2)',
  'Non-Resident / Academic Block',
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

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DepartmentPeoplePanel({
  currentUser,
  departments,
  initialSection,
  onConsumeInitialSection,
  onUsersChanged,
  onCmsChange,
  onPendingFacultyRequestsChange,
}: DepartmentPeoplePanelProps) {
  const deptCode = currentUser.departmentCode.toUpperCase();
  const [liveDepartment, setLiveDepartment] = useState<DepartmentRecord | null>(null);
  const departmentObj = useMemo(
    () =>
      (liveDepartment && liveDepartment.code.toUpperCase() === deptCode ? liveDepartment : null) ||
      departments.find((d) => d.code.toUpperCase() === deptCode) ||
      null,
    [liveDepartment, departments, deptCode]
  );
  const deptTitle = departmentObj ? `${departmentObj.name} (${deptCode})` : `Department of ${deptCode}`;
  const defaultBuilding = departmentObj?.building || 'Academic Building';

  const [activeSection, setActiveSection] = useState<DepartmentPeopleSection>(
    initialSection || 'teachers'
  );
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [tokens, setTokens] = useState<SignupTokenRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<AuditLogRecord[]>([]);
  const [pendingFacultyCount, setPendingFacultyCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);

  // Filters
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherStatusFilter, setTeacherStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [existingSearch, setExistingSearch] = useState('');
  const [existingClaimFilter, setExistingClaimFilter] = useState<'all' | 'claimed' | 'unclaimed'>('all');
  const [existingGroupFilter, setExistingGroupFilter] = useState<
    'all' | 'faculty' | 'contractual' | 'officer'
  >('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentSessionFilter, setStudentSessionFilter] = useState('ALL');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [activitySearch, setActivitySearch] = useState('');

  // Preview & linking existing faculty profile
  const [previewProfile, setPreviewProfile] = useState<DeptExistingProfileEntry | null>(null);
  const [linkingProfile, setLinkingProfile] = useState<DeptExistingProfileEntry | null>(null);

  // Modal: Create Teacher
  const [showCreateTeacherModal, setShowCreateTeacherModal] = useState(false);
  const [tName, setTName] = useState('');
  const [tDesignation, setTDesignation] = useState('Lecturer');
  const [tEmail, setTEmail] = useState('');
  const [tAcademicId, setTAcademicId] = useState('');
  const [tBuilding, setTBuilding] = useState(defaultBuilding);
  const [tPassword, setTPassword] = useState('');
  const [showTPassword, setShowTPassword] = useState(false);
  const [tMustChangePassword, setTMustChangePassword] = useState(true);
  const [tStatus, setTStatus] = useState<ApprovalStatus>('approved');
  const [tCourses, setTCourses] = useState('');
  const [tSessions, setTSessions] = useState('');
  const [creatingTeacher, setCreatingTeacher] = useState(false);

  // One-time credential handoff notice after provisioning with temp token/password
  const [issuedCredentialNotice, setIssuedCredentialNotice] = useState<{
    name: string;
    email: string;
    secret: string;
    mustChange: boolean;
  } | null>(null);
  const [copiedCredential, setCopiedCredential] = useState(false);

  // Modal: Create Student
  const [showCreateStudentModal, setShowCreateStudentModal] = useState(false);
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sAcademicId, setSAcademicId] = useState('');
  const [sSession, setSSession] = useState('2025-26');
  const [sHall, setSHall] = useState(PUST_HALL_OPTIONS[0]);
  const [sPassword, setSPassword] = useState('');
  const [showSPassword, setShowSPassword] = useState(false);
  const [sStatus, setSStatus] = useState<ApprovalStatus>('approved');
  const [creatingStudent, setCreatingStudent] = useState(false);

  // Modal: Issue Signup Token
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [tokName, setTokName] = useState('');
  const [tokEmail, setTokEmail] = useState('');
  const [tokPhone, setTokPhone] = useState('');
  const [tokAcademicId, setTokAcademicId] = useState('');
  const [tokSession, setTokSession] = useState('2025-26');
  const [tokHall, setTokHall] = useState(PUST_HALL_OPTIONS[0]);
  const [creatingToken, setCreatingToken] = useState(false);

  // Modal: Edit Teacher or Student
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAcademicId, setEditAcademicId] = useState('');
  const [editDesignation, setEditDesignation] = useState('');
  const [editSession, setEditSession] = useState('');
  const [editHall, setEditHall] = useState('');
  const [editStatus, setEditStatus] = useState<ApprovalStatus>('approved');
  const [editCourses, setEditCourses] = useState('');
  const [editSessions, setEditSessions] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal: Reset Password
  const [passwordTarget, setPasswordTarget] = useState<AuthUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetMustChange, setResetMustChange] = useState(true);
  const [savingPassword, setSavingPassword] = useState(false);

  const [deptCourses, setDeptCourses] = useState<CourseRecord[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, tokensRes, reqRes, deptRes, examsRes] = await Promise.all([
        pustApi.getUsers(),
        pustApi.getSignupTokens(),
        pustApi.getAdminFacultyProfileRequests().catch(() => ({ requests: [] })),
        pustApi.getDepartmentByCode(deptCode).catch(() => null),
        pustApi.getExamsOverview().catch(() => ({ courses: [] })),
      ]);
      setUsers(usersRes.users);
      setTokens(tokensRes.tokens);
      setDeptCourses(
        (examsRes.courses || []).filter(
          (c) => c.departmentCode.toUpperCase() === deptCode.toUpperCase()
        )
      );
      if (deptRes?.department) {
        setLiveDepartment(deptRes.department);
      }
      const pendingCount = reqRes.requests.filter((r) => r.status === 'pending').length;
      setPendingFacultyCount(pendingCount);
      onPendingFacultyRequestsChange?.(pendingCount);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Unable to load ${deptCode} teachers, students, and onboarding records.`
      );
    } finally {
      setLoading(false);
    }
  }, [deptCode, onPendingFacultyRequestsChange]);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await pustApi.getAuditLogs({ limit: 80 });
      setActivityLogs(res.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load department activity log.');
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeSection === 'activity') {
      void loadLogs();
    }
  }, [activeSection, loadLogs]);

  useEffect(() => {
    if (!initialSection) return;
    setActiveSection(initialSection);
    onConsumeInitialSection?.();
  }, [initialSection, onConsumeInitialSection]);

  // Escape closes any active modal
  useEffect(() => {
    const anyModal =
      showCreateTeacherModal ||
      showCreateStudentModal ||
      showTokenModal ||
      Boolean(editingUser) ||
      Boolean(passwordTarget) ||
      Boolean(previewProfile);
    if (!anyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShowCreateTeacherModal(false);
      setLinkingProfile(null);
      setShowCreateStudentModal(false);
      setShowTokenModal(false);
      setEditingUser(null);
      setPasswordTarget(null);
      setPreviewProfile(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showCreateTeacherModal,
    showCreateStudentModal,
    showTokenModal,
    editingUser,
    passwordTarget,
    previewProfile,
  ]);

  const teachers = useMemo(
    () =>
      users
        .filter((u) => u.role === 'teacher')
        .sort((a, b) => {
          if (a.approvalStatus === 'pending' && b.approvalStatus !== 'pending') return -1;
          if (b.approvalStatus === 'pending' && a.approvalStatus !== 'pending') return 1;
          return a.name.localeCompare(b.name);
        }),
    [users]
  );

  const students = useMemo(
    () =>
      users
        .filter((u) => u.role === 'student')
        .sort((a, b) => {
          if (a.approvalStatus === 'pending' && b.approvalStatus !== 'pending') return -1;
          if (b.approvalStatus === 'pending' && a.approvalStatus !== 'pending') return 1;
          return a.name.localeCompare(b.name);
        }),
    [users]
  );

  const pendingAccountsCount = useMemo(
    () => users.filter((u) => u.approvalStatus === 'pending').length,
    [users]
  );

  const availableSessions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.session) set.add(s.session);
    }
    for (const t of tokens) {
      if (t.session) set.add(t.session);
    }
    return Array.from(set).sort().reverse();
  }, [students, tokens]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    return teachers.filter((t) => {
      if (teacherStatusFilter !== 'all' && t.approvalStatus !== teacherStatusFilter) return false;
      if (!q) return true;
      const hay = [
        t.name,
        t.email,
        t.academicId,
        t.designation || '',
        ...(t.assignedCourses || []),
        ...(t.assignedSessions || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [teachers, teacherSearch, teacherStatusFilter]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentStatusFilter !== 'all' && s.approvalStatus !== studentStatusFilter) return false;
      if (studentSessionFilter !== 'ALL' && (s.session || '') !== studentSessionFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [s.name, s.email, s.academicId, s.session || '', s.hallAffiliation]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [students, studentSearch, studentSessionFilter, studentStatusFilter]);

  const filteredTokens = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return tokens.filter((t) => {
      if (studentSessionFilter !== 'ALL' && t.session !== studentSessionFilter) return false;
      if (!q) return true;
      const hay = [t.token, t.studentName, t.studentEmail, t.academicId, t.session, t.hallAffiliation]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [tokens, studentSearch, studentSessionFilter]);

  const filteredLogs = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    if (!q) return activityLogs;
    return activityLogs.filter((entry) =>
      [entry.actorName, entry.actorRole, entry.action, entry.target, entry.details || '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [activityLogs, activitySearch]);

  const existingProfiles = useMemo<DeptExistingProfileEntry[]>(() => {
    if (!departmentObj) return [];
    const entries: DeptExistingProfileEntry[] = [];
    const appendGroup = (
      members: DepartmentPersonRecord[] | undefined,
      group: 'faculty' | 'contractual' | 'officer',
      groupLabel: string
    ) => {
      for (const member of members || []) {
        const claimedBy =
          users.find(
            (u) =>
              u.claimedFacultyMemberId === member.id &&
              (u.claimedDepartmentCode || u.departmentCode).toUpperCase() === deptCode
          ) || null;
        entries.push({
          key: `${deptCode}:${group}:${member.id}`,
          member,
          group,
          groupLabel,
          claimedBy,
        });
      }
    };
    appendGroup(departmentObj.facultyMembers, 'faculty', 'Regular Faculty');
    appendGroup(
      departmentObj.contractualFacultyMembers,
      'contractual',
      'Contractual / Adjunct'
    );
    appendGroup(departmentObj.officers, 'officer', 'Department Officer');
    return entries;
  }, [departmentObj, deptCode, users]);

  const existingProfilesSummary = useMemo(() => {
    const total = existingProfiles.length;
    const claimed = existingProfiles.filter((p) => Boolean(p.claimedBy)).length;
    return {
      total,
      claimed,
      unclaimed: total - claimed,
    };
  }, [existingProfiles]);

  const filteredExistingProfiles = useMemo(() => {
    const q = existingSearch.trim().toLowerCase();
    return existingProfiles.filter((entry) => {
      if (existingGroupFilter !== 'all' && entry.group !== existingGroupFilter) return false;
      if (existingClaimFilter === 'claimed' && !entry.claimedBy) return false;
      if (existingClaimFilter === 'unclaimed' && entry.claimedBy) return false;
      if (!q) return true;
      const hay = [
        entry.member.name,
        entry.member.designation,
        entry.member.officeLocation || '',
        ...(entry.member.emails || []).map((em) => em.value),
        ...(entry.member.phones || []).map((ph) => ph.value),
        entry.claimedBy?.name || '',
        entry.claimedBy?.email || '',
        entry.claimedBy?.academicId || '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [existingProfiles, existingSearch, existingGroupFilter, existingClaimFilter]);

  function openCreateTeacher() {
    setError(null);
    setFeedback(null);
    setIssuedCredentialNotice(null);
    setLinkingProfile(null);
    setTName('');
    setTDesignation('Lecturer');
    setTEmail('');
    setTAcademicId('');
    setTBuilding(defaultBuilding);
    setTPassword('');
    setShowTPassword(false);
    setTMustChangePassword(true);
    setTStatus('approved');
    setTCourses('');
    setTSessions('');
    setShowCreateTeacherModal(true);
  }

  function openAddPeopleFromProfile(entry: DeptExistingProfileEntry) {
    setFeedback(null);
    setIssuedCredentialNotice(null);
    setPreviewProfile(null);
    setLinkingProfile(entry);
    const primaryEmail = entry.member.emails?.[0]?.value?.trim() || '';
    const slugSuffix = entry.member.id.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase();
    setError(
      primaryEmail
        ? null
        : 'This directory profile has no email on file. Enter a valid institutional email before creating the portal account.'
    );
    setTName(entry.member.name);
    setTDesignation(entry.member.designation || 'Lecturer');
    setTEmail(primaryEmail);
    setTAcademicId(`PUST-${deptCode}-FAC-${slugSuffix || '01'}`);
    setTBuilding(entry.member.officeLocation || defaultBuilding);
    setTPassword('');
    setShowTPassword(true);
    setTMustChangePassword(true);
    setTStatus('approved');
    setTCourses('');
    setTSessions('');
    setShowCreateTeacherModal(true);
  }

  function openCreateStudent() {
    setError(null);
    setFeedback(null);
    setSName('');
    setSEmail('');
    setSAcademicId('');
    setSSession('2025-26');
    setSHall(PUST_HALL_OPTIONS[0]);
    setSPassword('');
    setShowSPassword(false);
    setSStatus('approved');
    setShowCreateStudentModal(true);
  }

  function openIssueToken() {
    setError(null);
    setFeedback(null);
    setTokName('');
    setTokEmail('');
    setTokPhone('');
    setTokAcademicId('');
    setTokSession('2025-26');
    setTokHall(PUST_HALL_OPTIONS[0]);
    setShowTokenModal(true);
  }

  function openEditModal(u: AuthUser) {
    setError(null);
    setFeedback(null);
    setEditingUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditAcademicId(u.academicId);
    setEditDesignation(u.designation || '');
    setEditSession(u.session || '2025-26');
    setEditHall(u.hallAffiliation);
    setEditStatus(u.approvalStatus);
    setEditCourses((u.assignedCourses || []).join(', '));
    setEditSessions((u.assignedSessions || []).join(', '));
  }

  async function handleCreateTeacher(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (tPassword.length < 8) {
      setError('Temporary password / token must be at least 8 characters.');
      return;
    }
    const emailTrimmed = tEmail.trim();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setError('A valid institutional email is required to create the portal account.');
      return;
    }
    setCreatingTeacher(true);
    try {
      const courses = tCourses
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const sessions = tSessions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const issuedSecret = tPassword;
      const res = await pustApi.createAdminUser({
        name: tName.trim(),
        email: emailTrimmed,
        password: issuedSecret,
        role: 'teacher',
        departmentCode: deptCode,
        academicId: tAcademicId.trim(),
        hallAffiliation: tBuilding.trim() || defaultBuilding,
        officeName: `Department of ${deptCode}`,
        designation: tDesignation.trim() || 'Lecturer',
        approvalStatus: tStatus,
        assignedCourses: courses,
        assignedSessions: sessions,
        mustChangePassword: tMustChangePassword,
        ...(linkingProfile
          ? {
              claimedFacultyMemberId: linkingProfile.member.id,
              claimedDepartmentCode: deptCode,
              claimedFacultyGroup: linkingProfile.group,
            }
          : {}),
      });
      if (courses.length > 0 || sessions.length > 0) {
        await pustApi.assignTeacher(res.user.id, courses, sessions).catch(() => null);
      }
      const wasLinked = Boolean(linkingProfile);
      setShowCreateTeacherModal(false);
      setLinkingProfile(null);
      setTPassword('');
      setIssuedCredentialNotice({
        name: res.user.name,
        email: res.user.email,
        secret: issuedSecret,
        mustChange: tMustChangePassword,
      });
      setCopiedCredential(false);
      setFeedback(
        wasLinked
          ? `Added ${res.user.name} (${res.user.email}) as ${deptCode} people and linked existing directory profile.`
          : `Provisioned ${deptCode} teacher account for ${res.user.name} (${res.user.email}).`
      );
      await loadData();
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create teacher account.');
    } finally {
      setCreatingTeacher(false);
    }
  }

  async function handleCreateStudent(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (sPassword.length < 8) {
      setError('Initial password must be at least 8 characters.');
      return;
    }
    setCreatingStudent(true);
    try {
      const res = await pustApi.createAdminUser({
        name: sName.trim(),
        email: sEmail.trim(),
        password: sPassword,
        role: 'student',
        departmentCode: deptCode,
        academicId: sAcademicId.trim(),
        session: sSession.trim() || '2025-26',
        hallAffiliation: sHall,
        approvalStatus: sStatus,
      });
      setShowCreateStudentModal(false);
      setFeedback(
        `Created ${deptCode} student account for ${res.user.name} (ID ${res.user.academicId}).`
      );
      await loadData();
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create student account.');
    } finally {
      setCreatingStudent(false);
    }
  }

  async function handleIssueToken(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setCreatingToken(true);
    try {
      const res = await pustApi.createSignupToken({
        studentName: tokName.trim(),
        studentEmail: tokEmail.trim(),
        studentPhone: tokPhone.trim(),
        departmentCode: deptCode,
        session: tokSession.trim(),
        academicId: tokAcademicId.trim(),
        hallAffiliation: tokHall,
      });
      setShowTokenModal(false);
      setFeedback(
        `Issued single-use onboarding token ${res.token.token} for ${res.token.studentName} (${res.token.academicId}).`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to issue signup token.');
    } finally {
      setCreatingToken(false);
    }
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setError(null);
    setFeedback(null);
    setSavingEdit(true);
    try {
      const courses = editCourses
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const sessions = editSessions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await pustApi.updateAdminUser(editingUser.id, {
        name: editName.trim(),
        email: editEmail.trim(),
        academicId: editAcademicId.trim(),
        hallAffiliation: editHall.trim(),
        approvalStatus: editStatus,
        ...(editingUser.role === 'teacher'
          ? {
              designation: editDesignation.trim(),
              assignedCourses: courses,
              assignedSessions: sessions,
            }
          : {
              session: editSession.trim(),
            }),
      });
      if (editingUser.role === 'teacher') {
        await pustApi.assignTeacher(editingUser.id, courses, sessions).catch(() => null);
      }
      setEditingUser(null);
      setFeedback(`Updated ${res.user.role} account for ${res.user.name}.`);
      await loadData();
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update department account.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleQuickStatus(u: AuthUser, nextStatus: 'approved' | 'rejected') {
    setError(null);
    setFeedback(null);
    setBusyUserId(u.id);
    try {
      await pustApi.approveUser(u.id, nextStatus);
      setFeedback(
        nextStatus === 'approved'
          ? `Approved ${u.name} (${u.role}) for ${deptCode} portal access.`
          : `Suspended ${u.name} (${u.role}) portal access.`
      );
      await loadData();
      onUsersChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update account status.');
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    if (!passwordTarget) return;
    if (newPassword.length < 8) {
      setError('Password / temporary token must be at least 8 characters.');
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
      setFeedback(`Password updated for ${passwordTarget.name} (${passwordTarget.email}).`);
      setPasswordTarget(null);
      setNewPassword('');
      await loadData();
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
        `Portal Login: ${issuedCredentialNotice.email}\nTemporary Password/Token: ${issuedCredentialNotice.secret}`
      );
      setCopiedCredential(true);
      window.setTimeout(() => setCopiedCredential(false), 2000);
    } catch {
      setFeedback(
        `Temporary password/token for ${issuedCredentialNotice.email}: ${issuedCredentialNotice.secret}`
      );
    }
  }

  async function handleCopyToken(tok: SignupTokenRecord) {
    try {
      await navigator.clipboard.writeText(tok.token);
      setCopiedTokenId(tok.id);
      window.setTimeout(() => {
        setCopiedTokenId((cur) => (cur === tok.id ? null : cur));
      }, 2000);
    } catch {
      setFeedback(`Signup token: ${tok.token}`);
    }
  }

  return (
    <div className="space-y-6">
      {/* Feedback & Error Alerts */}
      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl border grad-surface-emerald text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-950 dark:hover:text-emerald-200 cursor-pointer shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {issuedCredentialNotice && (
        <div
          role="status"
          className="px-4 py-3.5 rounded-xl border grad-surface-amber text-xs text-amber-950 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1 min-w-0">
            <p className="font-semibold flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-amber-800 dark:text-amber-300 shrink-0" />
              <span>
                One-Time First-Login Handoff for {issuedCredentialNotice.name}
              </span>
            </p>
            <p className="font-mono text-[11px] text-amber-900 dark:text-amber-200 break-all">
              Email: {issuedCredentialNotice.email} · Temporary Token/Password:{' '}
              <strong className="text-slate-950 dark:text-zinc-100">{issuedCredentialNotice.secret}</strong>
            </p>
            <p className="text-[11px] text-amber-900 dark:text-amber-300">
              {issuedCredentialNotice.mustChange
                ? 'User will be required to replace this temporary credential from My Profile on first sign-in.'
                : 'Initial password stored cleanly. Share securely and dismiss when copied.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyIssuedCredential()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border card-surface-gradient-alt border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-950 dark:text-amber-200 hover:border-amber-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedCredential ? 'Copied' : 'Copy Credentials'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIssuedCredentialNotice(null)}
              className="p-1.5 rounded-lg text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 cursor-pointer"
              aria-label="Dismiss credential handoff"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl border grad-surface-rose text-xs font-medium text-rose-900 dark:text-rose-200 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-700 dark:text-rose-400 hover:text-rose-950 dark:hover:text-rose-200 cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header + 4-Column KPI Strip + Segmented Section Switcher */}
      <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 dark:border-zinc-800 pb-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wider">
              Department Account Governance · {deptTitle}
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-slate-950 dark:text-zinc-100">
              {deptCode} Teachers, Students &amp; Profile Approvals
            </h2>
            <p className="text-xs text-slate-600 dark:text-zinc-400 max-w-3xl">
              Provision and manage faculty and student accounts strictly within {deptCode}, assign teaching courses, issue single-use admission tokens, and publish verified faculty directory updates. Permanent account deletions and cross-department transfers remain under Central University Admin.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void loadData();
              if (activeSection === 'activity') void loadLogs();
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 self-start lg:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh {deptCode} Directory</span>
          </button>
        </div>

        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border grad-surface-amber px-4 py-3">
            <dt className="text-[11px] font-medium text-amber-800 dark:text-amber-300">Department Teachers</dt>
            <dd className="font-mono text-2xl font-semibold text-amber-900 dark:text-amber-200 tabular-nums mt-0.5">
              {teachers.length}
            </dd>
            {existingProfilesSummary.total > 0 && (
              <button
                type="button"
                onClick={() => setActiveSection('existing-profiles')}
                className="text-[11px] font-medium text-amber-800 dark:text-amber-300 hover:underline mt-0.5 cursor-pointer text-left tabular-nums"
              >
                {existingProfilesSummary.total} existing profiles ({existingProfilesSummary.unclaimed} unclaimed)
              </button>
            )}
          </div>
          <div className="rounded-xl border grad-surface-orange px-4 py-3">
            <dt className="text-[11px] font-medium text-orange-800 dark:text-orange-300">Pending Profile Edits</dt>
            <dd className="font-mono text-2xl font-semibold text-orange-900 dark:text-orange-200 tabular-nums mt-0.5">
              {pendingFacultyCount}
            </dd>
          </div>
          <div className="rounded-xl border grad-surface-violet px-4 py-3">
            <dt className="text-[11px] font-medium text-violet-800 dark:text-violet-300">Department Students</dt>
            <dd className="font-mono text-2xl font-semibold text-violet-900 dark:text-violet-200 tabular-nums mt-0.5">
              {students.length}
            </dd>
          </div>
          <div className="rounded-xl border grad-surface-emerald px-4 py-3">
            <dt className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">Pending Account Approvals</dt>
            <dd className="font-mono text-2xl font-semibold text-emerald-900 dark:text-emerald-200 tabular-nums mt-0.5">
              {pendingAccountsCount}
            </dd>
          </div>
        </dl>

        {/* Sub-view Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl card-surface-gradient-alt border border-stone-200 dark:border-zinc-700">
            <button
              type="button"
              onClick={() => setActiveSection('teachers')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'teachers'
                  ? 'btn-primary-sheen text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Teachers ({teachers.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('existing-profiles')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'existing-profiles'
                  ? 'btn-primary-sheen text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Existing Profiles ({existingProfiles.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('faculty-requests')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'faculty-requests'
                  ? 'btn-primary-sheen text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>
                Faculty Profile Approvals
                {pendingFacultyCount > 0 ? ` (${pendingFacultyCount} Pending)` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('students')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'students'
                  ? 'btn-primary-sheen text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Students &amp; Tokens ({students.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('activity')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'activity'
                  ? 'btn-primary-sheen text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Department Activity</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: TEACHERS */}
      {activeSection === 'teachers' && (
        <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-stone-200 dark:border-zinc-800 pb-4">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-80">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder={`Search ${deptCode} teachers by name, email, ID, course...`}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-lg card-surface-gradient-alt border border-stone-200 dark:border-zinc-700">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'approved', label: 'Approved' },
                    { id: 'pending', label: 'Pending' },
                    { id: 'rejected', label: 'Suspended' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTeacherStatusFilter(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      teacherStatusFilter === item.id
                        ? 'btn-primary-sheen text-white shadow-xs'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={openCreateTeacher}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold btn-primary-sheen text-white transition-all whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add {deptCode} Teacher</span>
            </button>
          </div>

          {existingProfilesSummary.total > 0 && (
            <div className="rounded-xl border grad-surface-amber px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-slate-700 dark:text-zinc-200">
                <strong className="text-slate-950 dark:text-zinc-100 tabular-nums">
                  {existingProfilesSummary.total}
                </strong>{' '}
                existing public profiles published under {deptCode} (faculty &amp; officers):{' '}
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {existingProfilesSummary.claimed} claimed
                </span>
                {' · '}
                <span className="font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                  {existingProfilesSummary.unclaimed} unclaimed
                </span>
              </p>
              <button
                type="button"
                onClick={() => setActiveSection('existing-profiles')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg portal-surface-gradient border border-stone-300 dark:border-zinc-700 text-amber-800 dark:text-amber-300 font-semibold hover:border-amber-500/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" />
                <span>View Existing Profiles ({existingProfilesSummary.total})</span>
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-12 rounded-xl card-surface-gradient-alt animate-pulse border border-stone-200 dark:border-zinc-800"
                />
              ))}
            </div>
          ) : filteredTeachers.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt p-8 text-center space-y-2">
              <Users className="w-6 h-6 text-slate-400 dark:text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                No {deptCode} teacher accounts match the current filter
              </p>
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Create a faculty account directly for your department, add an account from Existing Profiles, or clear active search filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-zinc-800 portal-surface-gradient shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="card-surface-gradient-alt border-b border-stone-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-semibold">
                    <th className="py-2.5 px-3 w-12 font-mono">S.N</th>
                    <th className="py-2.5 px-3">Teacher &amp; Contact</th>
                    <th className="py-2.5 px-3">ID &amp; Directory Link</th>
                    <th className="py-2.5 px-3">Courses &amp; Sessions</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {filteredTeachers.map((t, idx) => {
                    const isBusy = busyUserId === t.id;
                    return (
                      <tr
                        key={t.id}
                        className={`${idx % 2 === 0 ? 'portal-surface-gradient' : 'card-surface-gradient-alt'} hover:bg-amber-50/40 dark:hover:bg-zinc-800/50 transition-colors`}
                      >
                        <td className="py-3 px-3 font-mono text-slate-500 dark:text-zinc-400 tabular-nums align-top">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <p className="font-semibold text-slate-950 dark:text-zinc-100">{t.name}</p>
                          <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                            {t.designation || 'Faculty Member'} · {t.hallAffiliation}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 break-all">
                            {t.email}
                          </p>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <p className="font-mono text-slate-800 dark:text-zinc-200 tabular-nums">
                            ID: {t.academicId}
                          </p>
                          {t.claimedFacultyMemberId ? (
                            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
                              <UserCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>Claimed · Public Directory</span>
                            </p>
                          ) : (
                            <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium mt-0.5">
                              Unclaimed
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <p className="font-mono text-[11px] text-slate-800 dark:text-zinc-200">
                            Courses: {(t.assignedCourses || []).join(', ') || 'None assigned'}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                            Sessions: {(t.assignedSessions || []).join(', ') || '—'}
                          </p>
                        </td>
                        <td className="py-3 px-3 align-top whitespace-nowrap">
                          {t.approvalStatus === 'approved' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approved</span>
                            </span>
                          ) : t.approvalStatus === 'pending' ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Pending</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Suspended</span>
                            </span>
                          )}
                          {t.mustChangePassword && (
                            <p className="font-mono text-[11px] text-amber-800 dark:text-amber-300 mt-1">
                              First-login reset pending
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {t.approvalStatus !== 'approved' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickStatus(t, 'approved')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg btn-primary-sheen text-white font-medium transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            )}
                            {t.approvalStatus === 'approved' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickStatus(t, 'rejected')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border grad-surface-rose text-rose-800 dark:text-rose-200 font-medium hover:brightness-95 dark:hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openEditModal(t)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit / Assign</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setError(null);
                                setPasswordTarget(t);
                                setNewPassword('');
                                setShowResetPassword(false);
                                setResetMustChange(true);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Password</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 1B: EXISTING DEPARTMENT FACULTY PROFILES & CLAIM STATUS */}
      {activeSection === 'existing-profiles' && (
        <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-stone-200 dark:border-zinc-800 pb-4">
            <div className="space-y-1">
              <h3 className="font-serif text-lg sm:text-xl font-medium text-slate-950 dark:text-zinc-100">
                Existing {deptCode} Faculty &amp; Officer Profiles · Claim Status
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 max-w-3xl">
                Review every faculty and officer profile published under {deptTitle}. Profiles linked to a portal account are marked Claimed; click Add as People on any Unclaimed profile to create and link an account.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                {existingProfilesSummary.claimed} Claimed
              </span>
              <span className="text-stone-300 dark:text-zinc-700">·</span>
              <span className="font-mono text-xs text-amber-800 dark:text-amber-300 font-semibold tabular-nums">
                {existingProfilesSummary.unclaimed} Unclaimed
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={existingSearch}
                  onChange={(e) => setExistingSearch(e.target.value)}
                  placeholder={`Search ${deptCode} profiles by name, email, office...`}
                  className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                />
              </div>

              <select
                value={existingGroupFilter}
                onChange={(e) =>
                  setExistingGroupFilter(
                    e.target.value as 'all' | 'faculty' | 'contractual' | 'officer'
                  )
                }
                aria-label="Filter existing profiles by group"
                className="h-9 px-3 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
              >
                <option value="all">All Profiles (Faculty &amp; Officers)</option>
                <option value="faculty">Regular Faculty</option>
                <option value="contractual">Contractual / Adjunct</option>
                <option value="officer">Department Officers</option>
              </select>

              <div className="inline-flex items-center gap-1 p-1 rounded-lg card-surface-gradient-alt border border-stone-200 dark:border-zinc-700">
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
                    onClick={() => setExistingClaimFilter(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      existingClaimFilter === item.id
                        ? 'btn-primary-sheen text-white shadow-xs'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="font-mono text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
              Showing {filteredExistingProfiles.length} of {existingProfiles.length}
            </p>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-12 rounded-xl card-surface-gradient-alt animate-pulse border border-stone-200 dark:border-zinc-800"
                />
              ))}
            </div>
          ) : filteredExistingProfiles.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt p-8 text-center space-y-2">
              <Users className="w-6 h-6 text-slate-400 dark:text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                No {deptCode} existing profiles match the current filter
              </p>
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Adjust your search or claim status filter to view published faculty members.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-zinc-800 portal-surface-gradient shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="card-surface-gradient-alt border-b border-stone-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-semibold">
                    <th className="py-2.5 px-3 w-12 font-mono">S.N</th>
                    <th className="py-2.5 px-3">Person &amp; Contact</th>
                    <th className="py-2.5 px-3">Group &amp; Office</th>
                    <th className="py-2.5 px-3">Claim Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {filteredExistingProfiles.map((entry, idx) => {
                    const primaryEmail = entry.member.emails?.[0]?.value || '—';
                    const primaryPhone = entry.member.phones?.[0]?.value;
                    return (
                      <tr
                        key={entry.key}
                        className={`${idx % 2 === 0 ? 'portal-surface-gradient' : 'card-surface-gradient-alt'} hover:bg-amber-50/40 dark:hover:bg-zinc-800/50 transition-colors`}
                      >
                        <td className="py-3 px-3 font-mono text-slate-500 dark:text-zinc-400 tabular-nums align-top">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <div className="flex items-start gap-2.5 min-w-[200px]">
                            <div className="w-9 h-9 rounded-full border grad-surface-amber text-amber-900 dark:text-amber-200 flex items-center justify-center font-serif text-xs font-semibold shrink-0 overflow-hidden">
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
                              <p className="font-semibold text-slate-950 dark:text-zinc-100">{entry.member.name}</p>
                              <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                                {entry.member.designation}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 break-all">
                                {primaryEmail}
                                {primaryPhone ? ` · ${primaryPhone}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <p className="font-medium text-slate-900 dark:text-zinc-100">{entry.groupLabel}</p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                            {entry.member.officeLocation || defaultBuilding}
                          </p>
                        </td>
                        <td className="py-3 px-3 align-top">
                          {entry.claimedBy ? (
                            <div className="space-y-0.5 min-w-[170px]">
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Claimed</span>
                              </span>
                              <p className="font-medium text-slate-900 dark:text-zinc-100">{entry.claimedBy.name}</p>
                              <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 break-all">
                                {entry.claimedBy.email} · {entry.claimedBy.academicId}
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-0.5 min-w-[140px]">
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300">
                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>Unclaimed</span>
                              </span>
                              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                                No portal account linked
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewProfile(entry)}
                              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            {entry.claimedBy ? (
                              <button
                                type="button"
                                onClick={() => openEditModal(entry.claimedBy!)}
                                className="h-8 inline-flex items-center gap-1 px-3 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 font-medium hover:border-amber-500/70 transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Manage Account</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openAddPeopleFromProfile(entry)}
                                className="h-8 inline-flex items-center gap-1 px-3 rounded-lg btn-primary-sheen text-white font-semibold transition-all cursor-pointer"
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
          )}
        </div>
      )}

      {/* SECTION 2: FACULTY PROFILE APPROVALS */}
      {activeSection === 'faculty-requests' && (
        <AdminFacultyRequestsPanel
          actorRole="chairman"
          departmentCode={deptCode}
          onPendingCountChange={(count) => {
            setPendingFacultyCount(count);
            onPendingFacultyRequestsChange?.(count);
          }}
          onCmsChange={onCmsChange}
        />
      )}

      {/* SECTION 3: STUDENTS & ONBOARDING TOKENS */}
      {activeSection === 'students' && (
        <div className="space-y-6">
          <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-stone-200 dark:border-zinc-800 pb-4">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder={`Search ${deptCode} students, ID, or token...`}
                    className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>

                <select
                  value={studentSessionFilter}
                  onChange={(e) => setStudentSessionFilter(e.target.value)}
                  aria-label="Filter by session"
                  className="h-9 px-3 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                >
                  <option value="ALL">All Sessions</option>
                  {availableSessions.map((sess) => (
                    <option key={sess} value={sess}>
                      Session {sess}
                    </option>
                  ))}
                </select>

                <div className="inline-flex items-center gap-1 p-1 rounded-lg card-surface-gradient-alt border border-stone-200 dark:border-zinc-700">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'approved', label: 'Approved' },
                      { id: 'pending', label: 'Pending' },
                      { id: 'rejected', label: 'Suspended' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStudentStatusFilter(item.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        studentStatusFilter === item.id
                          ? 'btn-primary-sheen text-white shadow-xs'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openIssueToken}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-semibold border grad-surface-violet text-violet-800 dark:text-violet-300 hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Issue Signup Token</span>
                </button>
                <button
                  type="button"
                  onClick={openCreateStudent}
                  className="h-9 inline-flex items-center gap-1.5 px-4 rounded-lg text-xs font-semibold btn-primary-sheen text-white transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create Student Account</span>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="h-12 rounded-xl card-surface-gradient-alt animate-pulse border border-stone-200 dark:border-zinc-800"
                  />
                ))}
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="rounded-xl border border-stone-200 dark:border-zinc-800 card-surface-gradient-alt p-8 text-center space-y-2">
                <GraduationCap className="w-6 h-6 text-slate-400 dark:text-zinc-500 mx-auto" />
                <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                  No {deptCode} student accounts match the current filter
                </p>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Provision a student account directly or issue a single-use onboarding token below.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-zinc-800 portal-surface-gradient shadow-2xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="card-surface-gradient-alt border-b border-stone-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-semibold">
                      <th className="py-2.5 px-3 w-12 font-mono">S.N</th>
                      <th className="py-2.5 px-3">Student &amp; Email</th>
                      <th className="py-2.5 px-3">Academic ID &amp; Session</th>
                      <th className="py-2.5 px-3">Hall Affiliation</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
                    {filteredStudents.map((s, idx) => {
                      const isBusy = busyUserId === s.id;
                      return (
                        <tr
                          key={s.id}
                          className={`${idx % 2 === 0 ? 'portal-surface-gradient' : 'card-surface-gradient-alt'} hover:bg-amber-50/40 dark:hover:bg-zinc-800/50 transition-colors`}
                        >
                          <td className="py-3 px-3 font-mono text-slate-500 dark:text-zinc-400 tabular-nums align-top">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <p className="font-semibold text-slate-950 dark:text-zinc-100">{s.name}</p>
                            <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 break-all">
                              {s.email}
                            </p>
                          </td>
                          <td className="py-3 px-3 align-top whitespace-nowrap">
                            <p className="font-mono text-slate-900 dark:text-zinc-100 tabular-nums">
                              ID: {s.academicId}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                              Session: {s.session || '—'}
                            </p>
                          </td>
                          <td className="py-3 px-3 align-top text-slate-700 dark:text-zinc-300">
                            {s.hallAffiliation}
                          </td>
                          <td className="py-3 px-3 align-top whitespace-nowrap">
                            {s.approvalStatus === 'approved' ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approved</span>
                              </span>
                            ) : s.approvalStatus === 'pending' ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Pending</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-red-700 dark:text-red-400">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Suspended</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {s.approvalStatus !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleQuickStatus(s, 'approved')}
                                  className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg btn-primary-sheen text-white font-medium transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                              )}
                              {s.approvalStatus === 'approved' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleQuickStatus(s, 'rejected')}
                                  className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border grad-surface-rose text-rose-800 dark:text-rose-200 font-medium hover:brightness-95 dark:hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Suspend</span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openEditModal(s)}
                                className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setError(null);
                                  setPasswordTarget(s);
                                  setNewPassword('');
                                  setShowResetPassword(false);
                                }}
                                className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Password</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Single-Use Student Onboarding Tokens Ledger */}
          <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
                  {deptCode} Single-Use Student Signup Tokens ({filteredTokens.length})
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-400">
                  Students can redeem an unused token on the Portal sign-up screen to self-register into {deptCode}.
                </p>
              </div>
              <button
                type="button"
                onClick={openIssueToken}
                className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold border grad-surface-violet text-violet-800 dark:text-violet-300 hover:brightness-95 dark:hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Generate Token</span>
              </button>
            </div>

            {filteredTokens.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                No {deptCode} signup tokens issued for the active filter.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-zinc-800 portal-surface-gradient shadow-2xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="card-surface-gradient-alt border-b border-stone-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-semibold">
                      <th className="py-2.5 px-3 w-12 font-mono">S.N</th>
                      <th className="py-2.5 px-3">Signup Token</th>
                      <th className="py-2.5 px-3">Student &amp; Email</th>
                      <th className="py-2.5 px-3">Academic ID</th>
                      <th className="py-2.5 px-3">Session &amp; Hall</th>
                      <th className="py-2.5 px-3">State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
                    {filteredTokens.map((tok, idx) => (
                      <tr
                        key={tok.id}
                        className={`${idx % 2 === 0 ? 'portal-surface-gradient' : 'card-surface-gradient-alt'} hover:bg-amber-50/40 dark:hover:bg-zinc-800/50 transition-colors`}
                      >
                        <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                              {tok.token}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyToken(tok)}
                              aria-label={`Copy token ${tok.token}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-[11px] text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>{copiedTokenId === tok.id ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-medium text-slate-950 dark:text-zinc-100">{tok.studentName}</p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                            {tok.studentEmail}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-800 dark:text-zinc-200 tabular-nums">
                          {tok.academicId}
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-mono text-[11px] text-slate-800 dark:text-zinc-200 tabular-nums">
                            {tok.session}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400">{tok.hallAffiliation}</p>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {tok.used ? (
                            <span className="text-slate-500 dark:text-zinc-400 font-medium">Redeemed</span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Available</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: DEPARTMENT ACTIVITY LOG */}
      {activeSection === 'activity' && (
        <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-zinc-800 pb-4">
            <div>
              <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
                {deptCode} Department Activity &amp; Audit Trail
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Scoped ledger of account provisioning, approvals, password resets, and faculty profile reviews inside {deptCode}.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  placeholder="Filter activity log..."
                  className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                />
              </div>
              <button
                type="button"
                onClick={() => void loadLogs()}
                disabled={loadingLogs}
                className="h-9 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                <span>Reload</span>
              </button>
            </div>
          </div>

          {loadingLogs ? (
            <div className="space-y-2">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-11 rounded-lg card-surface-gradient-alt animate-pulse border border-stone-200 dark:border-zinc-800"
                />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <p className="text-xs text-slate-600 dark:text-zinc-400 py-4">
              No {deptCode} activity records match your filter.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-zinc-800 portal-surface-gradient shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="card-surface-gradient-alt border-b border-stone-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-semibold">
                    <th className="py-2.5 px-3 w-12 font-mono">S.N</th>
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Actor</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Target</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {filteredLogs.map((entry, idx) => (
                    <tr
                      key={entry.id}
                      className={`${idx % 2 === 0 ? 'portal-surface-gradient' : 'card-surface-gradient-alt'} hover:bg-amber-50/40 dark:hover:bg-zinc-800/50 transition-colors`}
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-zinc-400 tabular-nums align-top">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap align-top">
                        {formatDateTime(entry.timestamp)}
                      </td>
                      <td className="py-2.5 px-3 align-top">
                        <p className="font-medium text-slate-900 dark:text-zinc-100">{entry.actorName}</p>
                        <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 uppercase">
                          {entry.actorRole}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-zinc-100 align-top">
                        {entry.action}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 dark:text-zinc-200 align-top">{entry.target}</td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-zinc-400 align-top max-w-xs break-words">
                        {entry.details || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD DEPARTMENT TEACHER */}
      {showCreateTeacherModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Department Teacher"
          onClick={() => {
            setShowCreateTeacherModal(false);
            setLinkingProfile(null);
            setError(null);
          }}
          className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl modal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Scoped to {deptTitle}
                </p>
                <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
                  {linkingProfile
                    ? `Add ${linkingProfile.member.name} as ${deptCode} People`
                    : `Add ${deptCode} Teacher Account`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateTeacherModal(false);
                  setLinkingProfile(null);
                  setError(null);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTeacher} className="p-6 space-y-4 text-xs">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border grad-surface-rose text-xs text-rose-900 dark:text-rose-200"
                >
                  {error}
                </div>
              )}
              {linkingProfile && (
                <div className="rounded-xl border grad-surface-violet px-3.5 py-2.5 flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-violet-900 dark:text-violet-200">
                      Linking existing {deptCode} directory profile
                    </p>
                    <p className="text-[11px] text-slate-700 dark:text-zinc-300">
                      {linkingProfile.member.name} · {linkingProfile.member.designation} ({linkingProfile.groupLabel})
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-violet-800 dark:text-violet-300 shrink-0">
                    Auto-Claim
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={tName}
                    onChange={(e) => setTName(e.target.value)}
                    placeholder="e.g. Dr. Farhana Yasmin"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Designation</label>
                  <input
                    type="text"
                    value={tDesignation}
                    onChange={(e) => setTDesignation(e.target.value)}
                    placeholder="Lecturer / Assistant Professor"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Institutional Email
                  </label>
                  <input
                    type="email"
                    required
                    value={tEmail}
                    onChange={(e) => setTEmail(e.target.value)}
                    placeholder="teacher@pust.ac.bd"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Employee / Faculty ID
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={tAcademicId}
                    onChange={(e) => setTAcademicId(e.target.value)}
                    placeholder={`e.g. PUST-${deptCode}-FAC-12`}
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Department Building
                  </label>
                  <input
                    type="text"
                    required
                    value={tBuilding}
                    onChange={(e) => setTBuilding(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Account Status</label>
                  <select
                    value={tStatus}
                    onChange={(e) => setTStatus(e.target.value as ApprovalStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  >
                    <option value="approved">Approved (Active Immediately)</option>
                    <option value="pending">Pending Review</option>
                  </select>
                </div>
                <div className="sm:col-span-2 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-medium text-slate-700 dark:text-zinc-300">
                      {tMustChangePassword
                        ? 'Temporary Password / First-Login Token'
                        : 'Initial Password'}
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setTPassword(generateTempLoginToken());
                          setShowTPassword(true);
                          setTMustChangePassword(true);
                        }}
                        className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                      >
                        Generate Temp Token
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTPassword(generateStrongPassword());
                          setShowTPassword(true);
                        }}
                        className="text-[11px] font-medium text-slate-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-300 hover:underline cursor-pointer"
                      >
                        Generate Strong
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type={showTPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={tPassword}
                      onChange={(e) => setTPassword(e.target.value)}
                      placeholder="Enter temporary password/token (min 8 chars)"
                      className="w-full pr-9 pl-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {showTPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <label className="flex items-start gap-2 pt-0.5 text-[11px] text-slate-700 dark:text-zinc-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={tMustChangePassword}
                      onChange={(e) => setTMustChangePassword(e.target.checked)}
                      className="mt-0.5 rounded border-stone-300 dark:border-zinc-600 accent-amber-600"
                    />
                    <span>
                      Require user to change this temporary password/token from their profile on first login
                    </span>
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Assigned Courses (comma-separated or pick from {deptCode} catalog)
                  </label>
                  <input
                    type="text"
                    value={tCourses}
                    onChange={(e) => setTCourses(e.target.value)}
                    placeholder={`e.g. ${deptCode}-3101, ${deptCode}-3103`}
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                  {deptCourses.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {Array.from(new Set(deptCourses.map((c) => c.code.toUpperCase()))).map(
                        (code) => {
                          const selected = tCourses
                            .split(',')
                            .map((s) => s.trim().toUpperCase())
                            .includes(code);
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => {
                                const cur = tCourses
                                  .split(',')
                                  .map((s) => s.trim().toUpperCase())
                                  .filter(Boolean);
                                const next = cur.includes(code)
                                  ? cur.filter((x) => x !== code)
                                  : [...cur, code];
                                setTCourses(next.join(', '));
                              }}
                              className={`px-2 py-0.5 font-mono text-[11px] rounded border transition-all cursor-pointer ${
                                selected
                                  ? 'btn-primary-sheen text-white border-amber-700'
                                  : 'card-surface-gradient-alt text-slate-700 dark:text-zinc-200 border-stone-300 dark:border-zinc-700 hover:border-amber-500/70'
                              }`}
                            >
                              {selected ? '✓ ' : '+ '}
                              {code}
                            </button>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Assigned Sessions (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={tSessions}
                    onChange={(e) => setTSessions(e.target.value)}
                    placeholder="e.g. 2022-23, 2023-24"
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateTeacherModal(false);
                    setLinkingProfile(null);
                    setError(null);
                  }}
                  className="px-4 py-2 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-medium hover:border-amber-500/70 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingTeacher}
                  className="px-5 py-2 rounded-lg btn-primary-sheen text-white font-semibold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {creatingTeacher
                    ? 'Saving Account...'
                    : linkingProfile
                    ? 'Add as People & Link Profile'
                    : `Create ${deptCode} Teacher`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE STUDENT ACCOUNT */}
      {showCreateStudentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Student Account"
          onClick={() => {
            setShowCreateStudentModal(false);
            setError(null);
          }}
          className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl modal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Scoped to {deptTitle}
                </p>
                <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
                  Create {deptCode} Student Account
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreateStudentModal(false);
                  setError(null);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="p-6 space-y-4 text-xs">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border grad-surface-rose text-xs text-rose-900 dark:text-rose-200"
                >
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Student Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    placeholder="e.g. Tasnim Tabassum"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Student Email</label>
                  <input
                    type="email"
                    required
                    value={sEmail}
                    onChange={(e) => setSEmail(e.target.value)}
                    placeholder="student@pust.ac.bd"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Academic Roll / ID</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={sAcademicId}
                    onChange={(e) => setSAcademicId(e.target.value)}
                    placeholder="e.g. 220105"
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Academic Session</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={sSession}
                    onChange={(e) => setSSession(e.target.value)}
                    placeholder="e.g. 2025-26"
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Hall Affiliation</label>
                  <select
                    value={sHall}
                    onChange={(e) => setSHall(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  >
                    {PUST_HALL_OPTIONS.map((hall) => (
                      <option key={hall} value={hall}>
                        {hall}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Account Status</label>
                  <select
                    value={sStatus}
                    onChange={(e) => setSStatus(e.target.value as ApprovalStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  >
                    <option value="approved">Approved (Active Immediately)</option>
                    <option value="pending">Pending Review</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-medium text-slate-700 dark:text-zinc-300">Initial Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setSPassword(generateStrongPassword());
                        setShowSPassword(true);
                      }}
                      className="text-[11px] font-medium text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      Generate Strong
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showSPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={sPassword}
                      onChange={(e) => setSPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full pr-9 pl-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      {showSPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateStudentModal(false);
                    setError(null);
                  }}
                  className="px-4 py-2 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-medium hover:border-amber-500/70 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingStudent}
                  className="px-5 py-2 rounded-lg btn-primary-sheen text-white font-semibold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {creatingStudent ? 'Creating Student...' : `Create ${deptCode} Student`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ISSUE SINGLE-USE STUDENT SIGNUP TOKEN */}
      {showTokenModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Issue Student Signup Token"
          onClick={() => {
            setShowTokenModal(false);
            setError(null);
          }}
          className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl modal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                  Single-Use Onboarding · {deptCode}
                </p>
                <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
                  Issue {deptCode} Student Signup Token
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowTokenModal(false);
                  setError(null);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleIssueToken} className="p-6 space-y-4 text-xs">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border grad-surface-rose text-xs text-rose-900 dark:text-rose-200"
                >
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Student Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={tokName}
                    onChange={(e) => setTokName(e.target.value)}
                    placeholder="e.g. Nabil Hasan"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Student Email</label>
                  <input
                    type="email"
                    required
                    value={tokEmail}
                    onChange={(e) => setTokEmail(e.target.value)}
                    placeholder="student@pust.ac.bd"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={tokPhone}
                    onChange={(e) => setTokPhone(e.target.value)}
                    placeholder="+880-17XX-XXXXXX"
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Academic Roll / ID</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={tokAcademicId}
                    onChange={(e) => setTokAcademicId(e.target.value)}
                    placeholder="e.g. 250112"
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Session</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={tokSession}
                    onChange={(e) => setTokSession(e.target.value)}
                    placeholder="e.g. 2025-26"
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Hall Affiliation</label>
                  <select
                    value={tokHall}
                    onChange={(e) => setTokHall(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  >
                    {PUST_HALL_OPTIONS.map((hall) => (
                      <option key={hall} value={hall}>
                        {hall}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowTokenModal(false);
                    setError(null);
                  }}
                  className="px-4 py-2 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-medium hover:border-amber-500/70 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingToken}
                  className="px-5 py-2 rounded-lg btn-primary-sheen text-white font-semibold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {creatingToken ? 'Issuing Token...' : 'Issue Signup Token'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: EDIT DEPARTMENT TEACHER OR STUDENT */}
      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Department Account"
          onClick={() => {
            setEditingUser(null);
            setError(null);
          }}
          className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl modal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300 uppercase">
                  {deptCode} {editingUser.role} · ID {editingUser.academicId}
                </p>
                <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
                  Edit {editingUser.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null);
                  setError(null);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 text-xs">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border grad-surface-rose text-xs text-rose-900 dark:text-rose-200"
                >
                  {error}
                </div>
              )}
              <div className="rounded-xl border grad-surface-amber px-3.5 py-2.5 text-[11px] text-amber-900 dark:text-amber-200">
                Department (<span className="font-mono font-semibold text-slate-950 dark:text-zinc-100">{deptCode}</span>) and role (<span className="font-mono font-semibold text-slate-950 dark:text-zinc-100 uppercase">{editingUser.role}</span>) are locked to department governance. Role changes or department transfers require Central University Admin.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Academic / Employee ID</label>
                  <input
                    type="text"
                    required
                    value={editAcademicId}
                    onChange={(e) => setEditAcademicId(e.target.value)}
                    className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Account Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as ApprovalStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Suspended / Rejected</option>
                  </select>
                </div>

                {editingUser.role === 'teacher' ? (
                  <>
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Designation</label>
                      <input
                        type="text"
                        value={editDesignation}
                        onChange={(e) => setEditDesignation(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Building / Office</label>
                      <input
                        type="text"
                        required
                        value={editHall}
                        onChange={(e) => setEditHall(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">
                        Assigned Courses (comma-separated or pick from {deptCode} catalog)
                      </label>
                      <input
                        type="text"
                        value={editCourses}
                        onChange={(e) => setEditCourses(e.target.value)}
                        placeholder={`e.g. ${deptCode}-3101, ${deptCode}-3205`}
                        className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      />
                      {deptCourses.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {Array.from(new Set(deptCourses.map((c) => c.code.toUpperCase()))).map(
                            (code) => {
                              const selected = editCourses
                                .split(',')
                                .map((s) => s.trim().toUpperCase())
                                .includes(code);
                              return (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => {
                                    const cur = editCourses
                                      .split(',')
                                      .map((s) => s.trim().toUpperCase())
                                      .filter(Boolean);
                                    const next = cur.includes(code)
                                      ? cur.filter((x) => x !== code)
                                      : [...cur, code];
                                    setEditCourses(next.join(', '));
                                  }}
                                  className={`px-2 py-0.5 font-mono text-[11px] rounded border transition-all cursor-pointer ${
                                    selected
                                      ? 'btn-primary-sheen text-white border-amber-700'
                                      : 'card-surface-gradient-alt text-slate-700 dark:text-zinc-200 border-stone-300 dark:border-zinc-700 hover:border-amber-500/70'
                                  }`}
                                >
                                  {selected ? '✓ ' : '+ '}
                                  {code}
                                </button>
                              );
                            }
                          )}
                        </div>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">
                        Assigned Sessions (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={editSessions}
                        onChange={(e) => setEditSessions(e.target.value)}
                        placeholder="e.g. 2022-23, 2023-24"
                        className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Session</label>
                      <input
                        type="text"
                        value={editSession}
                        onChange={(e) => setEditSession(e.target.value)}
                        placeholder="e.g. 2025-26"
                        className="w-full px-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 dark:text-zinc-300 mb-1">Hall Affiliation</label>
                      <select
                        value={PUST_HALL_OPTIONS.includes(editHall) ? editHall : '__custom'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom') setEditHall(e.target.value);
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                      >
                        {PUST_HALL_OPTIONS.map((hall) => (
                          <option key={hall} value={hall}>
                            {hall}
                          </option>
                        ))}
                        {!PUST_HALL_OPTIONS.includes(editHall) && (
                          <option value="__custom">{editHall}</option>
                        )}
                      </select>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setError(null);
                  }}
                  className="px-4 py-2 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-medium hover:border-amber-500/70 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-lg btn-primary-sheen text-white font-semibold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: RESET PASSWORD */}
      {passwordTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reset Account Password"
          onClick={() => {
            setPasswordTarget(null);
            setError(null);
          }}
          className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md modal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-700 dark:text-amber-300" />
                <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">Reset Password</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPasswordTarget(null);
                  setError(null);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4 text-xs">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border grad-surface-rose text-xs text-rose-900 dark:text-rose-200"
                >
                  {error}
                </div>
              )}
              <p className="text-slate-600 dark:text-zinc-400">
                Set a new sign-in password for <strong className="text-slate-900 dark:text-zinc-100">{passwordTarget.name}</strong> ({passwordTarget.email}).
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-medium text-slate-700 dark:text-zinc-300">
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
                      className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      Generate Temp Token
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPassword(generateStrongPassword());
                        setShowResetPassword(true);
                      }}
                      className="text-[11px] font-medium text-slate-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-300 hover:underline cursor-pointer"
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
                    className="w-full pr-9 pl-3 py-2 font-mono rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:border-amber-600 dark:focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    {showResetPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <label className="flex items-start gap-2 pt-0.5 text-[11px] text-slate-700 dark:text-zinc-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={resetMustChange}
                    onChange={(e) => setResetMustChange(e.target.checked)}
                    className="mt-0.5 rounded border-stone-300 dark:border-zinc-600 accent-amber-600"
                  />
                  <span>
                    Require user to replace this temporary credential from My Profile on next login
                  </span>
                </label>
              </div>
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordTarget(null);
                    setError(null);
                  }}
                  className="px-4 py-2 rounded-lg card-surface-gradient-alt border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-medium hover:border-amber-500/70 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-5 py-2 rounded-lg btn-primary-sheen text-white font-semibold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: EXISTING PUBLIC PROFILE PREVIEW */}
      {previewProfile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Existing Faculty Profile Details"
          onClick={() => setPreviewProfile(null)}
          className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex items-start justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl border grad-surface-amber text-amber-900 dark:text-amber-200 flex items-center justify-center font-serif text-base font-semibold shrink-0 overflow-hidden">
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
                  <p className="font-mono text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                    {deptCode} · {previewProfile.groupLabel}
                  </p>
                  <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100 truncate">
                    {previewProfile.member.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 truncate">
                    {previewProfile.member.designation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProfile(null)}
                aria-label="Close preview modal"
                className="p-2 rounded-lg portal-surface-gradient border border-stone-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs flex-1">
              <div
                className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${
                  previewProfile.claimedBy ? 'grad-surface-emerald' : 'grad-surface-amber'
                }`}
              >
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                  Portal Claim Status
                </span>
                {previewProfile.claimedBy ? (
                  <span className="font-medium text-emerald-800 dark:text-emerald-300">
                    Claimed by {previewProfile.claimedBy.name} ({previewProfile.claimedBy.email})
                  </span>
                ) : (
                  <span className="font-semibold text-amber-900 dark:text-amber-200">
                    Unclaimed — Not yet linked to a portal account
                  </span>
                )}
              </div>

              {previewProfile.member.bio && (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-zinc-100">Biography</p>
                  <p className="text-slate-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                    {previewProfile.member.bio}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-zinc-100">Office &amp; Qualification</p>
                  <p className="text-slate-700 dark:text-zinc-300 mt-1">
                    {previewProfile.member.officeLocation || defaultBuilding}
                  </p>
                  {previewProfile.member.qualification && (
                    <p className="text-slate-600 dark:text-zinc-400 mt-1">{previewProfile.member.qualification}</p>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-zinc-100">Contact Details</p>
                  <div className="space-y-1 mt-1 font-mono text-[11px] text-slate-700 dark:text-zinc-300">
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
                  <p className="font-semibold text-slate-900 dark:text-zinc-100">Research Area</p>
                  <p className="text-slate-700 dark:text-zinc-300 mt-1">{previewProfile.member.researchArea}</p>
                </div>
              )}

              {previewProfile.member.education && previewProfile.member.education.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-zinc-100">Education</p>
                  <ul className="list-disc pl-4 text-slate-700 dark:text-zinc-300 mt-1 space-y-0.5">
                    {previewProfile.member.education.map((ed, i) => (
                      <li key={i}>{ed}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-stone-200 dark:border-zinc-800 card-surface-gradient-alt flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setPreviewProfile(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium portal-surface-gradient border border-stone-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:border-amber-500/70 transition-colors cursor-pointer"
              >
                Close
              </button>
              {previewProfile.claimedBy ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = previewProfile.claimedBy!;
                    setPreviewProfile(null);
                    openEditModal(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold portal-surface-gradient border border-stone-300 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:border-amber-500/70 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Manage Linked Account</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAddPeopleFromProfile(previewProfile)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold btn-primary-sheen text-white transition-all cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add as People</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
