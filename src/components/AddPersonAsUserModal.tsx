'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Shield,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { pustApi } from '../lib/api';
import type { PersonRoleCategory } from '../lib/departmentPeople';
import type {
  ApprovalStatus,
  AuthUser,
  DepartmentPersonRecord,
  DepartmentRecord,
  UserRole,
} from '../types/pust';
import { AssignAdditionalRolesModal } from './AssignAdditionalRolesModal';
import { usePust } from './PustContext';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'teacher', label: 'Faculty / Teacher (recommended primary)' },
  { value: 'chairman', label: 'Department Chairman (primary — prefer additional role instead)' },
  { value: 'registrar', label: 'Office / Registrar Officer' },
  { value: 'proctor', label: 'Proctorial Officer' },
  { value: 'library', label: 'Library Officer' },
  { value: 'hall', label: 'Hall Provost / Officer' },
  { value: 'dean', label: 'Dean' },
  { value: 'advisor', label: 'Student Advisor' },
  { value: 'vc', label: 'Vice-Chancellor / Pro-VC' },
];

function generateTempLoginToken(): string {
  const pool = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += pool[Math.floor(Math.random() * pool.length)];
  }
  return `PUST-TMP-${suffix}`;
}

function roleCategoryToGroup(
  roleCategory: PersonRoleCategory
): 'faculty' | 'contractual' | 'officer' {
  if (roleCategory === 'Department Officer') return 'officer';
  if (roleCategory === 'Faculty Member (Contractual)') return 'contractual';
  return 'faculty';
}

function defaultRoleForCategory(roleCategory: PersonRoleCategory): UserRole {
  // Faculty / chairman profiles: primary account is always teacher;
  // chairman, hall, proctor, dean, advisor, etc. are assigned as additional roles.
  if (roleCategory === 'Department Officer') return 'registrar';
  return 'teacher';
}

export interface AddPersonAsUserModalProps {
  open: boolean;
  onClose: () => void;
  person: DepartmentPersonRecord;
  department: DepartmentRecord;
  roleCategory: PersonRoleCategory;
  onCreated?: (user: AuthUser) => void;
}

export function AddPersonAsUserModal({
  open,
  onClose,
  person,
  department,
  roleCategory,
  onCreated,
}: AddPersonAsUserModalProps) {
  const { departments: ctxDepartments } = usePust();
  const group = roleCategoryToGroup(roleCategory);
  const deptCode = (department.code || '').trim().toUpperCase();
  // Prefer the real chairmanProfile.id when the UI resolved a synthetic `${dept.id}-chair` person
  const claimMemberId = (() => {
    const rawId = (person.id || '').trim();
    if (
      roleCategory === 'Chairman' &&
      department.chairmanProfile?.id &&
      (rawId === `${department.id}-chair` || rawId === department.chairmanProfile.id)
    ) {
      return department.chairmanProfile.id;
    }
    return rawId;
  })();

  const [loadingUsers, setLoadingUsers] = useState(false);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [name, setName] = useState(person.name);
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState(person.designation || '');
  const [role, setRole] = useState<UserRole>(defaultRoleForCategory(roleCategory));
  const [academicId, setAcademicId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [mustChangePassword, setMustChangePassword] = useState(true);
  const [hallAffiliation, setHallAffiliation] = useState('');
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>('approved');
  const [courses, setCourses] = useState('');
  const [sessions, setSessions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [issuedSecret, setIssuedSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [createdUser, setCreatedUser] = useState<AuthUser | null>(null);
  const [assignRolesOpen, setAssignRolesOpen] = useState(false);

  const claimedBy = useMemo(() => {
    return (
      users.find(
        (u) =>
          (u.claimedFacultyMemberId === claimMemberId ||
            u.claimedFacultyMemberId === person.id) &&
          (u.claimedDepartmentCode || u.departmentCode || '').toUpperCase() === deptCode
      ) || null
    );
  }, [users, claimMemberId, person.id, deptCode]);

  const resetForm = useCallback(() => {
    const primaryEmail = (person.emails?.[0]?.value || '').trim();
    const isOfficer = group === 'officer';
    const existingCount = users.filter((u) => {
      const userDept = (u.departmentCode || '').toString().trim().toUpperCase();
      if (userDept !== deptCode) return false;
      return isOfficer
        ? u.role !== 'student' && u.role !== 'teacher' && u.role !== 'chairman'
        : u.role === 'teacher' || u.role === 'chairman';
    }).length;
    const suggestedId = isOfficer
      ? `PUST-${deptCode}-OFF-${String(existingCount + 1).padStart(2, '0')}`
      : `PUST-${deptCode}-FAC-${String(existingCount + 1).padStart(2, '0')}`;
    const hall = (
      person.officeLocation ||
      department.building ||
      'Academic Block'
    ).trim();

    setName(person.name);
    setEmail(primaryEmail);
    setDesignation(
      person.designation || (isOfficer ? 'Department Officer' : 'Faculty Member')
    );
    setRole(defaultRoleForCategory(roleCategory));
    setAcademicId(suggestedId);
    setPassword(generateTempLoginToken());
    setShowPassword(true);
    setMustChangePassword(true);
    setHallAffiliation(hall.length >= 2 ? hall : 'Academic Block');
    setApprovalStatus('approved');
    setCourses('');
    setSessions('');
    setError(
      primaryEmail
        ? null
        : 'This directory profile has no email on file. Enter a valid institutional email before creating the dashboard account.'
    );
    setFeedback(null);
    setIssuedSecret(null);
    setCopied(false);
  }, [person, department, roleCategory, group, deptCode, users]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingUsers(true);
    setError(null);
    setFeedback(null);
    setIssuedSecret(null);
    pustApi
      .getUsers()
      .then((res) => {
        if (cancelled) return;
        setUsers(Array.isArray(res.users) ? res.users : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load existing dashboard users.');
        setUsers([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingUsers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, person.id]);

  useEffect(() => {
    if (!open || loadingUsers) return;
    resetForm();
  }, [open, loadingUsers, resetForm]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (claimedBy) {
      setError(
        `This profile is already linked to ${claimedBy.name} (${claimedBy.email} · ${claimedBy.academicId}).`
      );
      return;
    }

    if (password.length < 8) {
      setError('Initial password must be at least 8 characters.');
      return;
    }
    const emailTrimmed = email.trim();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setError('A valid institutional email is required to create the dashboard account.');
      return;
    }
    const hallTrimmed = hallAffiliation.trim();
    if (hallTrimmed.length < 2) {
      setError('Office / building affiliation must be at least 2 characters.');
      return;
    }

    const isOfficer = group === 'officer';
    const canLink =
      isOfficer
        ? role !== 'student' && role !== 'admin'
        : role === 'teacher' || role === 'chairman';
    if (!canLink) {
      setError(
        isOfficer
          ? 'Linked officer profiles require a non-student, non-admin dashboard role.'
          : 'Linked faculty profiles require Teacher or Department Chairman role.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const assignedCourses =
        role === 'teacher'
          ? courses
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      const assignedSessions =
        role === 'teacher'
          ? sessions
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

      const secret = password;
      const res = await pustApi.createAdminUser({
        name: name.trim(),
        email: emailTrimmed,
        password: secret,
        role,
        departmentCode: deptCode,
        academicId: academicId.trim(),
        hallAffiliation: hallTrimmed,
        officeCode: deptCode,
        officeName: `Department of ${department.name}`,
        designation: designation.trim() || undefined,
        approvalStatus,
        assignedCourses,
        assignedSessions,
        mustChangePassword,
        claimedFacultyMemberId: claimMemberId,
        claimedDepartmentCode: deptCode,
        claimedFacultyGroup: group,
      });

      setIssuedSecret(secret);
      setCreatedUser(res.user);
      setFeedback(
        `Added ${res.user.name} as ${ROLE_OPTIONS.find((r) => r.value === res.user.role)?.label || res.user.role} and linked to this directory profile.${mustChangePassword ? ' First-login password change is required.' : ''} You can now assign additional roles (hall provost, other-dept chairman, proctor, dean, advisor, …).`
      );
      onCreated?.(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create dashboard account.');
    } finally {
      setSubmitting(false);
    }
  }

  async function copyCredentials() {
    if (!issuedSecret) return;
    const text = `Name: ${name.trim()}\nEmail: ${email.trim()}\nAcademic ID: ${academicId.trim()}\nTemporary password: ${issuedSecret}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy to clipboard.');
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-person-as-user-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg modal-surface-gradient rounded-t-3xl sm:rounded-2xl border border-[var(--app-border)] shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            background:
              'linear-gradient(135deg, var(--app-header-from) 0%, var(--app-header-via) 55%, var(--app-header-to) 100%)',
          }}
          className="text-white px-4 sm:px-5 pt-2.5 pb-3.5 sm:py-4 shrink-0 border-b border-white/15"
        >
          <div className="sm:hidden flex justify-center pb-2">
            <span aria-hidden="true" className="w-10 h-1 rounded-full bg-white/30" />
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber-200">
                Create dashboard account · {department.code} · {roleCategory}
              </p>
              <h2
                id="add-person-as-user-title"
                className="font-serif text-lg sm:text-xl font-medium text-white leading-snug flex items-center gap-2"
              >
                <UserPlus className="w-5 h-5 shrink-0 text-amber-200" />
                <span className="truncate">Add as site user</span>
              </h2>
              <p className="text-xs text-white/85 truncate">{person.name}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl hover:bg-white/15 active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5 space-y-4 text-xs">
          {loadingUsers ? (
            <p className="text-[var(--app-text-muted)] flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Checking existing dashboard accounts…
            </p>
          ) : claimedBy ? (
            <div className="rounded-xl border grad-surface-emerald px-4 py-3 space-y-2">
              <p className="font-semibold text-[var(--app-accent-text)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--app-accent-text)]" />
                Already linked to a dashboard account
              </p>
              <p className="text-[var(--app-text)] font-medium">{claimedBy.name}</p>
              <p className="font-mono text-[11px] text-[var(--app-text-secondary)] break-all">
                {claimedBy.email} · {claimedBy.academicId} · primary: {claimedBy.role}
              </p>
              {(claimedBy.additionalRoles || []).length > 0 && (
                <p className="text-[11px] text-[var(--app-text-muted)]">
                  Additional:{' '}
                  {(claimedBy.additionalRoles || [])
                    .map((a) => a.title || a.role)
                    .join(', ')}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setCreatedUser(claimedBy);
                  setAssignRolesOpen(true);
                }}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 sm:h-8 px-3 rounded-lg border grad-surface-violet text-[var(--app-chip-violet-fg)] hover:brightness-95 dark:hover:brightness-110 transition-all cursor-pointer font-semibold"
              >
                <Shield className="w-3.5 h-3.5" />
                Assign additional roles
              </button>
            </div>
          ) : null}

          {error && (
            <div
              role="alert"
              className="rounded-xl border grad-surface-rose px-3 py-2.5 text-[var(--app-danger-text)] flex items-start gap-2"
            >
              <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--app-danger-text)]" />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className="rounded-xl border grad-surface-emerald px-3 py-2.5 text-[var(--app-accent-text)] space-y-2"
            >
              <p className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--app-accent-text)]" />
                <span>{feedback}</span>
              </p>
              {issuedSecret && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <code className="font-mono text-[11px] bg-[var(--app-surface)] text-[var(--app-text)] border border-[var(--app-accent-border)] rounded-lg px-2 py-1 break-all">
                    {issuedSecret}
                  </code>
                  <button
                    type="button"
                    onClick={copyCredentials}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 sm:h-8 px-3 sm:px-2.5 rounded-lg border border-[var(--app-accent-border)] portal-surface-gradient text-[var(--app-accent-text)] hover:brightness-95 dark:hover:brightness-110 transition-all cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy credentials'}
                  </button>
                </div>
              )}
            </div>
          )}

          {!claimedBy && !issuedSecret && (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-medium text-[var(--app-text-secondary)]">Full name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-medium text-[var(--app-text-secondary)]">Institutional email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="name@pust.ac.bd"
                    className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[var(--app-text-secondary)]">Designation</span>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[var(--app-text-secondary)]">Dashboard role</span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[var(--app-text-secondary)]">Academic / staff ID</span>
                  <input
                    type="text"
                    value={academicId}
                    onChange={(e) => setAcademicId(e.target.value)}
                    required
                    className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] font-mono text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[var(--app-text-secondary)]">Office / building</span>
                  <input
                    type="text"
                    value={hallAffiliation}
                    onChange={(e) => setHallAffiliation(e.target.value)}
                    required
                    className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2 rounded-xl border grad-surface-amber p-3">
                  <span className="font-semibold text-[var(--app-warning-text)] flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[var(--app-warning-text)]" />
                    Temporary password / login token
                  </span>
                  <div className="flex gap-2">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={8}
                        className="w-full min-h-[44px] sm:min-h-0 sm:h-10 px-3 pr-11 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] font-mono text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] inline-flex items-center justify-center text-[var(--app-text-muted)] hover:text-[var(--app-text)] cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPassword(generateTempLoginToken());
                        setShowPassword(true);
                      }}
                      className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] px-3 rounded-lg border border-[var(--app-border-strong)] portal-surface-gradient text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center"
                      title="Generate temporary token"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </label>
                <label className="min-h-[44px] sm:min-h-0 flex items-center gap-2.5 sm:col-span-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mustChangePassword}
                    onChange={(e) => setMustChangePassword(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--app-border-strong)] accent-[var(--app-accent)]"
                  />
                  <span className="text-[var(--app-text-secondary)]">Require password change on first login</span>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[var(--app-text-secondary)]">Approval status</span>
                  <select
                    value={approvalStatus}
                    onChange={(e) => setApprovalStatus(e.target.value as ApprovalStatus)}
                    className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </label>
                {role === 'teacher' && (
                  <>
                    <label className="block space-y-1 sm:col-span-2">
                      <span className="font-medium text-[var(--app-text-secondary)]">
                        Assigned courses (comma-separated)
                      </span>
                      <input
                        type="text"
                        value={courses}
                        onChange={(e) => setCourses(e.target.value)}
                        placeholder="e.g. PHAR 1101, PHAR 1203"
                        className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                      />
                    </label>
                    <label className="block space-y-1 sm:col-span-2">
                      <span className="font-medium text-[var(--app-text-secondary)]">
                        Assigned sessions (comma-separated)
                      </span>
                      <input
                        type="text"
                        value={sessions}
                        onChange={(e) => setSessions(e.target.value)}
                        placeholder="e.g. 2022-23, 2023-24"
                        className="w-full min-h-[44px] sm:min-h-0 sm:h-9 px-3 rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] focus:bg-[var(--app-surface)] focus:outline-none focus:border-[var(--app-accent)]"
                      />
                    </label>
                  </>
                )}
              </div>

              <p className="text-[11px] text-[var(--app-text-muted)] leading-relaxed">
                Create the <strong>primary</strong> account first (usually Teacher). After
                creation you can assign hall provost, chairman of another department, proctor,
                dean, student advisor, and other appointments without changing the primary role.
                Linked to profile <span className="font-mono">{claimMemberId}</span> · unit{' '}
                <strong>
                  {department.name} ({deptCode})
                </strong>
                .
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] sm:min-h-[40px] px-4 sm:px-3.5 rounded-lg border border-[var(--app-border-strong)] card-surface-gradient-alt text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-text)] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || loadingUsers}
                  className="min-h-[44px] sm:min-h-[40px] px-4 rounded-lg btn-primary-sheen text-white font-semibold disabled:opacity-60 transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Creating…
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      Create site user
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {(claimedBy || issuedSecret) && (
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {(createdUser || claimedBy) && (
                <button
                  type="button"
                  onClick={() => {
                    setCreatedUser(createdUser || claimedBy);
                    setAssignRolesOpen(true);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-lg border grad-surface-violet text-[var(--app-chip-violet-fg)] font-semibold hover:brightness-95 dark:hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Assign additional roles
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-[40px] px-4 rounded-lg btn-primary-sheen text-white font-semibold transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>

      {assignRolesOpen && (createdUser || claimedBy) && (
        <AssignAdditionalRolesModal
          open={true}
          onClose={() => setAssignRolesOpen(false)}
          user={(createdUser || claimedBy)!}
          departments={
            ctxDepartments?.length
              ? ctxDepartments
              : [department]
          }
          onUpdated={(u) => {
            setCreatedUser(u);
            onCreated?.(u);
          }}
        />
      )}
    </div>
  );
}
