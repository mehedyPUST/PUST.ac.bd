'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Building2,
  Calculator,
  Calendar,
  Check,
  Clock,
  Compass,
  Copy,
  FileText,
  FlaskConical,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  QrCode,
  Search,
  Sparkles,
  Target,
  UserPlus,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { pustApi } from '../lib/api';
import { resolveDepartmentImage } from '../lib/departmentMedia';
import {
  DEPARTMENT_NAV_ITEMS,
  isDepartmentTab,
  type DepartmentTab,
} from '../lib/departmentNav';
import { getDepartmentNotices } from '../lib/departmentNotices';
import {
  findDepartmentPerson,
  getDepartmentPersonHref,
  type PersonRoleCategory,
  resolveDepartmentChairman,
  sanitizeTelHref,
} from '../lib/departmentPeople';
import type {
  DepartmentPersonGroup,
  DepartmentPersonRecord,
  DepartmentRecord,
} from '../types/pust';
import { AddPersonAsUserModal } from './AddPersonAsUserModal';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionCard, MotionReveal, SubPagePanel } from './MotionPrimitives';
import { PersonProfileModal } from './PersonProfileModal';
import { PersonThumbnail } from './PersonProfileView';
import { usePust } from './PustContext';
import { ResilientImage } from './ResilientImage';
import { ScrollableFilterBar } from './ScrollableFilterBar';
import { ShareProfileModal } from './ShareProfileModal';

function buildDepartmentVision(dept: DepartmentRecord): string {
  const focusLead =
    dept.researchFocus[0] || `pure and applied scholarship in ${dept.name}`;
  return `To advance as a nationally recognized center of academic distinction and discovery in ${dept.name}, preparing analytical graduates and researchers to lead scientific, technological, and societal progress across Bangladesh and beyond—anchored by ${focusLead.toLowerCase()}.`;
}

function buildDepartmentMission(dept: DepartmentRecord): string[] {
  const focusSummary =
    dept.researchFocus.slice(0, 2).join(' and ') ||
    `fundamental and applied investigations in ${dept.name}`;
  return [
    `Deliver outcome-based undergraduate and postgraduate instruction across ${dept.degrees.join(', ')} under the PUST Academic Ordinance.`,
    `Strengthen laboratory experimentation and computational inquiry in ${focusSummary.toLowerCase()}.`,
    `Foster collaborative research publications, industry engagement, and ethical scholarly mentorship within the ${dept.faculty}.`,
  ];
}

function buildChairmanMessage(
  dept: DepartmentRecord,
  chairmanName: string
): string[] {
  const focusHighlights = dept.researchFocus.slice(0, 3).join(', ');
  return [
    `Welcome to the Department of ${dept.name} at Pabna University of Science and Technology. Since its establishment in ${dept.established} under the ${dept.faculty}, the department has remained committed to rigorous academic instruction, experimental inquiry, and student mentorship.`,
    `Operating from the ${dept.building} at our Rajapur campus, our faculty and technical staff guide students through structured degree pathways (${dept.degrees.join(', ')}) supported by ${dept.laboratories.length} dedicated academic laboratories${focusHighlights ? ` and active research in ${focusHighlights}` : ''}. We warmly invite prospective students, visiting scholars, and research collaborators to explore our academic programs, publications, and departmental initiatives.`,
    `— ${chairmanName}, Chairman, Department of ${dept.name}`,
  ];
}

function PersonProfileCard({
  person,
  departmentCode,
  roleCategory,
  accentClass,
  delay = 0,
  canEdit = false,
  onViewPerson,
  onEditPerson,
  onSharePerson,
  onAddAsUser,
}: {
  person: DepartmentPersonRecord;
  departmentCode: string;
  roleCategory: PersonRoleCategory;
  accentClass: string;
  delay?: number;
  canEdit?: boolean;
  onViewPerson?: (person: DepartmentPersonRecord, roleCategory: PersonRoleCategory) => void;
  onEditPerson?: (person: DepartmentPersonRecord, roleCategory: PersonRoleCategory) => void;
  onSharePerson?: (person: DepartmentPersonRecord, roleCategory: PersonRoleCategory) => void;
  onAddAsUser?: (person: DepartmentPersonRecord, roleCategory: PersonRoleCategory) => void;
}) {
  const hasPersonalInfo =
    Boolean(person.qualification) ||
    Boolean(person.researchArea) ||
    person.totalPublications !== undefined;

  const profileHref = getDepartmentPersonHref(departmentCode, person.id);

  return (
    <MotionCard
      delay={delay}
      className={`rounded-2xl border ${accentClass} p-5 sm:p-6 flex flex-col justify-between gap-5`}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-4">
          <PersonThumbnail person={person} roleCategory={roleCategory} size="sm" />
          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-lg sm:text-xl font-medium text-[var(--app-text)] leading-snug">
              {onViewPerson ? (
                <button
                  type="button"
                  onClick={() => onViewPerson(person, roleCategory)}
                  className="text-left hover:text-[var(--app-accent-text)] hover:underline underline-offset-4 cursor-pointer"
                >
                  {person.name}
                </button>
              ) : (
                <Link
                  href={profileHref}
                  className="hover:text-[var(--app-accent-text)] hover:underline underline-offset-4"
                >
                  {person.name}
                </Link>
              )}
            </h3>
            <p className="text-xs sm:text-sm font-medium text-[var(--app-accent-text)] mt-0.5 leading-snug">
              {person.designation}
            </p>
            {person.onStudyLeave && (
              <p className="font-mono text-[11px] text-[var(--app-warning-text)] mt-1">
                Status · On Study Leave
              </p>
            )}
          </div>
        </div>

        {(person.phones.length > 0 || person.emails.length > 0) && (
          <div className="pt-3 border-t border-[var(--app-border)] space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Contact Details
            </p>
            <div className="space-y-1.5 text-xs sm:text-[13px]">
              {person.phones.map((phone, idx) => (
                <div key={`${phone.value}-${idx}`} className="flex items-center justify-between gap-3">
                  <a
                    href={`tel:${sanitizeTelHref(phone.value)}`}
                    className="inline-flex items-center gap-2 font-mono text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline tabular-nums min-w-0 truncate"
                  >
                    <Phone className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0" />
                    <span className="truncate">{phone.value}</span>
                  </a>
                  <span className="font-mono text-[11px] text-[var(--app-text-faint)] shrink-0">
                    ({phone.type})
                  </span>
                </div>
              ))}
              {person.emails.map((email, idx) => (
                <div key={`${email.value}-${idx}`} className="flex items-center justify-between gap-3">
                  <a
                    href={`mailto:${email.value}`}
                    className="inline-flex items-center gap-2 font-mono text-[var(--app-text)] hover:text-[var(--app-accent-text)] hover:underline min-w-0 truncate"
                  >
                    <Mail className="w-3.5 h-3.5 text-[var(--app-info-text)] shrink-0" />
                    <span className="truncate">{email.value}</span>
                  </a>
                  <span className="font-mono text-[11px] text-[var(--app-text-faint)] shrink-0">
                    ({email.type})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasPersonalInfo && (
          <div className="pt-3 border-t border-[var(--app-border)] space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
              Academic &amp; Research Snapshot
            </p>
            <dl className="space-y-1.5 text-xs sm:text-[13px]">
              {person.qualification && (
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                  <dt className="text-[var(--app-text-faint)] shrink-0">Qualification</dt>
                  <dd className="text-[var(--app-text)] sm:text-right leading-relaxed line-clamp-2">
                    {person.qualification}
                  </dd>
                </div>
              )}
              {person.researchArea && (
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                  <dt className="text-[var(--app-text-faint)] shrink-0">Research Area</dt>
                  <dd className="text-[var(--app-text)] sm:text-right leading-relaxed line-clamp-2">
                    {person.researchArea}
                  </dd>
                </div>
              )}
              {person.totalPublications !== undefined && (
                <div className="flex items-center justify-between gap-4 pt-1">
                  <dt className="text-[var(--app-text-faint)]">Total Publications</dt>
                  <dd className="font-mono font-semibold text-[var(--app-accent-text)] tabular-nums">
                    {person.totalPublications}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between gap-2.5">
        <span className="font-mono text-[11px] text-[var(--app-text-faint)] truncate">{roleCategory}</span>
        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          {canEdit && onAddAsUser && (
            <button
              type="button"
              onClick={() => onAddAsUser(person, roleCategory)}
              aria-label={`Add ${person.name} as site user`}
              title="Create dashboard account from this profile"
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 sm:px-2.5 py-2 rounded-lg text-xs font-medium bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Add as user</span>
            </button>
          )}
          {canEdit && onEditPerson && (
            <EditTriggerButton
              label="Edit"
              variant="compact"
              onClick={() => onEditPerson(person, roleCategory)}
            />
          )}
          {onSharePerson && (
            <button
              type="button"
              onClick={() => onSharePerson(person, roleCategory)}
              aria-label={`Share ${person.name} profile QR code`}
              title="Share Profile & Save Contact QR"
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 sm:px-2.5 py-2 rounded-lg text-xs font-medium bg-[var(--app-surface-2)] border border-[var(--app-border-strong)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Share</span>
            </button>
          )}
          {onViewPerson ? (
            <button
              type="button"
              onClick={() => onViewPerson(person, roleCategory)}
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserRound className="w-3.5 h-3.5 shrink-0" />
              View Profile
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          ) : (
            <Link
              href={profileHref}
              className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--app-surface)] border border-[var(--app-accent-border)] text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] hover:border-[var(--app-accent)] transition-colors whitespace-nowrap shrink-0"
            >
              <UserRound className="w-3.5 h-3.5 shrink-0" />
              View Profile
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          )}
        </div>
      </div>
    </MotionCard>
  );
}

export function DepartmentDetailView({
  code,
  initialDepartment,
}: {
  code: string;
  initialDepartment?: DepartmentRecord;
}) {
  const {
    departments,
    publications,
    notices,
    user,
    bookmarkedIds,
    editMode,
    departmentTab,
    setDepartmentTab,
    openEditModal,
    navigateTo,
    setActiveNotice,
    loadBookmarks,
  } = usePust();

  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedProfileId = searchParams.get('profile');
  const requestedTab = searchParams.get('tab');

  const activeTab: DepartmentTab = departmentTab;
  const [designationFilter, setDesignationFilter] = useState<string>('All');
  const [memberQuery, setMemberQuery] = useState('');
  const [noticeQuery, setNoticeQuery] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [profileModalTarget, setProfileModalTarget] = useState<{
    person: DepartmentPersonRecord;
    roleCategory: PersonRoleCategory;
  } | null>(null);
  const [shareTarget, setShareTarget] = useState<{
    person: DepartmentPersonRecord;
    roleCategory: PersonRoleCategory;
  } | null>(null);
  const [addAsUserTarget, setAddAsUserTarget] = useState<{
    person: DepartmentPersonRecord;
    roleCategory: PersonRoleCategory;
  } | null>(null);

  useEffect(() => {
    if (isDepartmentTab(requestedTab)) {
      setDepartmentTab(requestedTab, { scrollToTop: false });
    }
  }, [requestedTab, setDepartmentTab]);

  const normalizedCode = code.trim().toUpperCase();
  const { data: queriedDepartment } = useQuery({
    queryKey: ['department', normalizedCode],
    queryFn: async () => {
      const res = await pustApi.getDepartmentByCode(normalizedCode);
      return res.department;
    },
    initialData: initialDepartment,
    staleTime: 5 * 60 * 1000,
  });

  const contextDept = departments.find((d) => d.code.toUpperCase() === normalizedCode);
  const department =
    contextDept && contextDept.facultyMembers !== undefined
      ? contextDept
      : queriedDepartment ?? initialDepartment ?? contextDept ?? null;

  const facultyMembers = useMemo(
    () => department?.facultyMembers ?? [],
    [department?.facultyMembers]
  );
  const contractualFaculty = useMemo(
    () => department?.contractualFacultyMembers ?? [],
    [department?.contractualFacultyMembers]
  );
  const officers = useMemo(() => department?.officers ?? [], [department?.officers]);

  const designationOptions = useMemo(() => {
    const base = new Set<string>(['All']);
    for (const member of facultyMembers) {
      const desig = member.designation.toLowerCase();
      if (desig.includes('associate professor')) {
        base.add('Associate Professor');
      } else if (desig.includes('assistant professor')) {
        base.add('Assistant Professor');
      } else if (desig.includes('professor')) {
        base.add('Professor');
      } else if (desig.includes('lecturer')) {
        base.add('Lecturer');
      }
    }
    return Array.from(base);
  }, [facultyMembers]);

  const filteredFaculty = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return facultyMembers.filter((member) => {
      const desig = member.designation.toLowerCase();
      const matchesRole =
        designationFilter === 'All' ||
        (designationFilter === 'Professor' &&
          desig.includes('professor') &&
          !desig.includes('associate') &&
          !desig.includes('assistant')) ||
        (designationFilter === 'Associate Professor' && desig.includes('associate professor')) ||
        (designationFilter === 'Assistant Professor' && desig.includes('assistant professor')) ||
        (designationFilter === 'Lecturer' && desig.includes('lecturer'));

      const matchesQ =
        !q ||
        member.name.toLowerCase().includes(q) ||
        member.designation.toLowerCase().includes(q) ||
        (member.researchArea || '').toLowerCase().includes(q) ||
        (member.qualification || '').toLowerCase().includes(q) ||
        member.emails.some((e) => e.value.toLowerCase().includes(q));

      return matchesRole && matchesQ;
    });
  }, [facultyMembers, designationFilter, memberQuery]);

  const deptPublications = useMemo(
    () =>
      department
        ? publications.filter((p) => p.departmentCode.toUpperCase() === department.code.toUpperCase())
        : [],
    [publications, department]
  );

  const deptNotices = useMemo(
    () => (department ? getDepartmentNotices(notices, department.code) : []),
    [notices, department]
  );

  const filteredNotices = useMemo(() => {
    const q = noticeQuery.trim().toLowerCase();
    if (!q) return deptNotices;
    return deptNotices.filter((n) =>
      `${n.title} ${n.summary} ${n.referenceNo} ${n.category}`.toLowerCase().includes(q)
    );
  }, [deptNotices, noticeQuery]);

  useEffect(() => {
    if (!department || !requestedProfileId) return;
    const found = findDepartmentPerson(department, requestedProfileId);
    if (found) {
      router.replace(getDepartmentPersonHref(department.code, found.person.id));
    }
  }, [department, requestedProfileId, router]);

  if (!department) {
    return (
      <main className="flex-1 bg-[var(--app-bg)]">
        <section className="pust-container py-12 lg:py-16 text-center space-y-4">
          <h1 className="font-serif text-3xl font-medium text-[var(--app-text)]">Department Not Found</h1>
          <p className="text-sm text-[var(--app-text-muted)]">
            The requested department record ({normalizedCode}) is unavailable.
          </p>
          <Link
            href="/academics/departments"
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to All Departments
          </Link>
        </section>
      </main>
    );
  }

  const isBookmarked = bookmarkedIds.has(department.id);
  const chairman = resolveDepartmentChairman(department);
  const coverPhoto = resolveDepartmentImage(department);
  const isAdmin = user?.role === 'admin';
  const canAdminEdit = editMode && isAdmin;

  const visionStatement = buildDepartmentVision(department);
  const missionPoints = buildDepartmentMission(department);
  const chairmanMessageParagraphs = buildChairmanMessage(department, chairman.name);
  const teacherTotal = department.facultyCount ?? facultyMembers.length;
  const totalRosterCount = facultyMembers.length + contractualFaculty.length;
  const activeNavMeta =
    DEPARTMENT_NAV_ITEMS.find((item) => item.id === activeTab) ?? DEPARTMENT_NAV_ITEMS[0];

  function switchDepartmentTab(nextTab: DepartmentTab) {
    setDepartmentTab(nextTab, { scrollToTop: true });
  }

  function roleCategoryToGroup(roleCategory: PersonRoleCategory): DepartmentPersonGroup {
    if (roleCategory === 'Chairman') return 'chairman';
    if (roleCategory === 'Faculty Member') return 'faculty';
    if (roleCategory === 'Faculty Member (Contractual)') return 'contractual';
    return 'officer';
  }

  function handleEditPerson(
    person: DepartmentPersonRecord | null,
    roleCategory: PersonRoleCategory
  ) {
    if (!department || !canAdminEdit) return;
    openEditModal({
      kind: 'department-person',
      department,
      group: roleCategoryToGroup(roleCategory),
      person,
    });
  }

  async function handleCopyDeptEmail(email: string) {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  }

  async function handleToggleBookmark() {
    if (!department || bookmarkBusy) return;
    if (!user) {
      navigateTo('/dashboard');
      return;
    }
    setBookmarkBusy(true);
    try {
      if (isBookmarked) {
        await pustApi.removeBookmark(department.id);
      } else {
        await pustApi.addBookmark({
          itemType: 'department',
          itemId: department.id,
          title: `Department of ${department.name} (${department.code})`,
          subtitle: department.faculty,
        });
      }
      await loadBookmarks();
    } finally {
      setBookmarkBusy(false);
    }
  }

  return (
    <main className="flex-1 bg-[var(--app-bg)]">
      {activeTab === 'overview' ? (
        <>
          {/* 1. Architectural Departmental Hero Cover Banner */}
          <header className="relative bg-[var(--app-header-from)] text-white overflow-hidden border-b border-[var(--app-header-border)]">
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
              <ResilientImage
                src={coverPhoto}
                alt={`Department of ${department.name}, Pabna University of Science and Technology`}
                containerClassName="w-full h-full m-0"
                frameClassName="w-full h-full bg-[var(--app-header-from)]"
                fallbackMinHeightClassName="min-h-0"
                className="w-full h-full object-cover opacity-40"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-[var(--app-header-from)]/80 to-[var(--app-header-from)]/65" />
            </div>

            <div className="relative pust-container py-8 sm:py-12 lg:py-14 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-amber-200 font-semibold">
                  {department.faculty}
                  <span aria-hidden="true"> · </span>
                  {department.officialCode ? `Dept Code ${department.officialCode}` : department.code}
                  <span aria-hidden="true"> · </span>
                  Established {department.established}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  {canAdminEdit && (
                    <EditTriggerButton
                      onClick={() => openEditModal({ kind: 'department', department })}
                      label="Edit Department"
                      variant="dark"
                    />
                  )}
                  <button
                    type="button"
                    disabled={bookmarkBusy}
                    onClick={handleToggleBookmark}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isBookmarked ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                    {user
                      ? isBookmarked
                        ? 'Saved in Dashboard'
                        : 'Bookmark Department'
                      : 'Sign in to Bookmark'}
                  </button>
                </div>
              </div>

              <div className="max-w-4xl space-y-3">
                <h1 className="font-serif text-fluid-h1 font-semibold text-white tracking-tight leading-tight text-balance">
                  Department of {department.name}
                </h1>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-3xl">
                  {department.summary}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/85 font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                  {department.building}, Rajapur Campus
                </span>
                {department.contactPhone && (
                  <a
                    href={`tel:${sanitizeTelHref(department.contactPhone)}`}
                    className="inline-flex items-center gap-1.5 hover:text-amber-200 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                    {department.contactPhone}
                  </a>
                )}
                {department.contactEmail && (
                  <a
                    href={`mailto:${department.contactEmail}`}
                    className="inline-flex items-center gap-1.5 hover:text-amber-200 transition-colors break-all"
                  >
                    <Mail className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                    {department.contactEmail}
                  </a>
                )}
              </div>
            </div>
          </header>

          {/* 2. Full-Width 4-Column Departmental Key Fact Ribbon */}
          <div className="bg-[var(--app-surface)] border-b border-[var(--app-border)]">
            <dl className="pust-container grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--app-border)]">
              <div className="py-3.5 sm:py-4 pr-3 sm:px-5 first:sm:pl-0">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
                  Established
                </dt>
                <dd className="font-serif text-xl sm:text-2xl font-semibold text-[var(--app-text)] tabular-nums mt-0.5">
                  {department.established}
                </dd>
                <p className="font-mono text-[11px] text-[var(--app-accent-text)] mt-0.5 tabular-nums">
                  {department.officialCode ? `Code ${department.officialCode} · ` : ''}
                  {department.code}
                </p>
              </div>

              <div className="py-3.5 sm:py-4 min-[360px]:pl-3 sm:px-5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
                  Academic Personnel
                </dt>
                <dd className="font-serif text-xl sm:text-2xl font-semibold text-[var(--app-text)] tabular-nums mt-0.5">
                  {teacherTotal} Teachers
                </dd>
                <p className="font-mono text-[11px] text-[var(--app-info-text)] mt-0.5 tabular-nums">
                  {officers.length} Departmental {officers.length === 1 ? 'Officer' : 'Officers'}
                </p>
              </div>

              <div className="py-3.5 sm:py-4 pr-3 sm:px-5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
                  Undergraduate Intake
                </dt>
                <dd className="font-serif text-xl sm:text-2xl font-semibold text-[var(--app-text)] tabular-nums mt-0.5">
                  {department.intakeSeats} Seats
                </dd>
                <p className="font-mono text-[11px] text-[var(--app-text-muted)] mt-0.5 truncate">
                  {department.degrees.join(' · ')}
                </p>
              </div>

              <div className="py-3.5 sm:py-4 min-[360px]:pl-3 sm:px-5">
                <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-text-faint)]">
                  Research &amp; Laboratories
                </dt>
                <dd className="font-serif text-xl sm:text-2xl font-semibold text-[var(--app-text)] tabular-nums mt-0.5">
                  {department.researchTotal !== undefined
                    ? `${department.researchTotal.toLocaleString('en-US')} Works`
                    : `${deptPublications.length} Indexed`}
                </dd>
                <p className="font-mono text-[11px] text-[var(--app-accent-text)] mt-0.5 tabular-nums">
                  {department.laboratories.length} Academic Laboratories
                </p>
              </div>
            </dl>
          </div>
        </>
      ) : (
        /* Compact Departmental Sub-Page Masthead for Dedicated Navbar Views */
        <header className="relative [background:linear-gradient(120deg,var(--app-header-from)_0%,var(--app-header-via)_65%,var(--app-header-to)_100%)] text-white border-b border-[var(--app-header-border)]">
          <div className="pust-container py-6 sm:py-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-200 font-semibold">
                Department of {department.name}
                <span aria-hidden="true"> · </span>
                {activeNavMeta.mastheadKicker}
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight text-balance">
                {activeNavMeta.mastheadTitle}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => switchDepartmentTab('overview')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/25 bg-white/10 text-white hover:bg-white hover:text-slate-950 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Department Overview
              </button>
              {canAdminEdit && (
                <EditTriggerButton
                  onClick={() => openEditModal({ kind: 'department', department })}
                  label="Edit Dept"
                  variant="dark"
                />
              )}
              <button
                type="button"
                disabled={bookmarkBusy}
                onClick={handleToggleBookmark}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/25 bg-white/10 text-white hover:bg-white hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isBookmarked ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                {isBookmarked ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* 3. Active Departmental Sub-Page Stage */}
      <section className="pust-container py-10 lg:py-12">
        <SubPagePanel subKey={activeTab} className="space-y-12">
          {activeTab === 'overview' && (
            <>
              {/* DUET-Style 8/4 Split: Chairman Message + Vision/Mission (Left) & Notice Board + Glance (Right) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-8 space-y-8">
                  {/* Message from the Chairman */}
                  <MotionReveal className="rounded-2xl border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                    <div className="px-4 sm:px-6 py-4 bg-[var(--app-surface-2)] border-b border-[var(--app-border)] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <UserRound className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                        <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                          From the Chairman&apos;s Desk
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                        {canAdminEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              setAddAsUserTarget({ person: chairman, roleCategory: 'Chairman' })
                            }
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] transition-colors cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            Add as user
                          </button>
                        )}
                        {canAdminEdit && (
                          <EditTriggerButton
                            label="Edit Chairman"
                            variant="compact"
                            onClick={() => handleEditPerson(chairman, 'Chairman')}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setShareTarget({ person: chairman, roleCategory: 'Chairman' })}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--app-surface)] border border-[var(--app-border-strong)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Share QR
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setProfileModalTarget({ person: chairman, roleCategory: 'Chairman' })
                          }
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] transition-colors cursor-pointer"
                        >
                          Chairman Profile
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 sm:p-7 space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-[var(--app-border)]">
                        <PersonThumbnail person={chairman} roleCategory="Chairman" size="lg" />
                        <div className="min-w-0 space-y-1">
                          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[var(--app-text)] leading-snug">
                            <button
                              type="button"
                              onClick={() =>
                                setProfileModalTarget({ person: chairman, roleCategory: 'Chairman' })
                              }
                              className="text-left hover:text-[var(--app-accent-text)] hover:underline underline-offset-4 cursor-pointer"
                            >
                              {chairman.name}
                            </button>
                          </h2>
                          <p className="text-sm font-medium text-[var(--app-accent-text)]">
                            {chairman.designation}
                            {department.chairmanSince && (
                              <span className="font-mono text-xs text-[var(--app-text-faint)] font-normal ml-2 tabular-nums">
                                · Since {department.chairmanSince}
                              </span>
                            )}
                          </p>
                          {chairman.qualification && (
                            <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                              {chairman.qualification}
                            </p>
                          )}
                          <div className="pt-1.5 flex flex-col gap-1.5 font-mono text-xs text-[var(--app-text-secondary)] tabular-nums">
                            {(() => {
                              const emailList = chairman.emails || [];
                              const officialEmail =
                                emailList.find((e) => e.type === 'Office')?.value?.trim() ||
                                emailList.find((e) =>
                                  /@pust\.ac\.bd$/i.test(e.value || '')
                                )?.value?.trim() ||
                                emailList[0]?.value?.trim() ||
                                department.contactEmail?.trim() ||
                                '';
                              const officialPhone =
                                (chairman.phones || []).find((p) => p.type === 'Office')?.value ||
                                (chairman.phones || [])[0]?.value ||
                                department.contactPhone ||
                                '';
                              return (
                                <>
                                  {officialEmail ? (
                                    <a
                                      href={`mailto:${officialEmail}`}
                                      className="inline-flex items-center gap-1.5 text-[var(--app-info-text)] hover:text-[var(--app-accent-text)] hover:underline w-fit max-w-full"
                                      title="Official email — Chairman's Desk"
                                    >
                                      <Mail className="w-3.5 h-3.5 shrink-0" />
                                      <span className="truncate">
                                        <span className="text-[var(--app-text-faint)] font-sans text-[11px] mr-1.5 not-italic">
                                          Official email
                                        </span>
                                        {officialEmail}
                                      </span>
                                    </a>
                                  ) : null}
                                  {officialPhone ? (
                                    <a
                                      href={`tel:${sanitizeTelHref(officialPhone)}`}
                                      className="inline-flex items-center gap-1.5 hover:text-[var(--app-accent-text)] hover:underline w-fit"
                                    >
                                      <Phone className="w-3.5 h-3.5 text-[var(--app-accent-text)] shrink-0" />
                                      {officialPhone}
                                    </a>
                                  ) : null}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3.5">
                        <h3 className="font-serif text-lg font-medium text-[var(--app-text)]">
                          Message from the Chairman
                        </h3>
                        {chairmanMessageParagraphs.map((para, idx) => (
                          <p
                            key={idx}
                            className={`text-sm sm:text-[15px] leading-[1.76] prose-justify pust-prose-measure ${
                              idx === chairmanMessageParagraphs.length - 1
                                ? 'font-serif italic font-medium text-[var(--app-accent-text)] pt-1'
                                : 'text-[var(--app-text-secondary)]'
                            }`}
                          >
                            {para}
                          </p>
                        ))}
                      </div>

                      {department.chairmanHistory && department.chairmanHistory.length > 0 && (
                        <div className="pt-5 border-t border-[var(--app-border)] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-serif text-base font-medium text-[var(--app-text)]">
                              Former Chairmen &amp; Tenure History
                            </h3>
                            <span className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
                              {department.chairmanHistory.length}{' '}
                              {department.chairmanHistory.length === 1 ? 'Record' : 'Records'}
                            </span>
                          </div>
                          <div className="divide-y divide-[var(--app-border)] rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)]">
                            {department.chairmanHistory.map((entry) => (
                              <div
                                key={entry.id}
                                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-[var(--app-text)]">{entry.name}</p>
                                  {entry.designation && (
                                    <p className="text-[11px] text-[var(--app-text-muted)]">{entry.designation}</p>
                                  )}
                                </div>
                                <div className="sm:text-right shrink-0">
                                  <p className="font-mono text-[11px] font-medium text-[var(--app-accent-text)] tabular-nums">
                                    {entry.startedAt
                                      ? `${entry.startedAt} — ${entry.endedAt}`
                                      : `Ended ${entry.endedAt}`}
                                  </p>
                                  {entry.note && (
                                    <p className="text-[11px] text-[var(--app-text-faint)]">{entry.note}</p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </MotionReveal>

                  {/* About & Vision / Mission */}
                  <MotionReveal className="editable-region rounded-2xl border border-[var(--app-border)] card-surface-gradient p-4 sm:p-7 space-y-6">
                    <div className="pb-3 border-b border-[var(--app-border)] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-info-text)]">
                          Departmental Mandate &amp; Academic Scope
                        </p>
                        <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)] mt-0.5">
                          About Department of {department.name}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2.5">
                        {canAdminEdit && (
                          <EditTriggerButton
                            label="Edit Dept Info"
                            variant="compact"
                            onClick={() => openEditModal({ kind: 'department', department })}
                          />
                        )}
                        <span className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums">
                          Est. {department.established}
                        </span>
                      </div>
                    </div>

                    <p className="flow-root prose-justify pust-prose-measure text-[15px] leading-[1.78] text-[var(--app-text-secondary)] first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-[0.86] first-letter:text-[var(--app-accent-text)]">
                      {department.summary} Operating within the {department.faculty} at Pabna
                      University of Science and Technology, the department integrates structured
                      classroom instruction, laboratory experimentation, and supervised thesis
                      research across {department.degrees.join(', ')}.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 items-stretch">
                      <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 space-y-2.5 flex flex-col">
                        <div className="flex items-center gap-2 text-[var(--app-accent-text)]">
                          <Compass className="w-4 h-4 shrink-0" />
                          <h3 className="font-mono text-xs uppercase tracking-widest font-semibold">
                            Vision
                          </h3>
                        </div>
                        <p className="text-xs sm:text-[13.5px] text-[var(--app-text-secondary)] leading-relaxed prose-justify">
                          {visionStatement}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-5 space-y-2.5 flex flex-col">
                        <div className="flex items-center gap-2 text-[var(--app-accent-text)]">
                          <Target className="w-4 h-4 shrink-0" />
                          <h3 className="font-mono text-xs uppercase tracking-widest font-semibold">
                            Mission
                          </h3>
                        </div>
                        <ul className="space-y-2 text-xs sm:text-[13.5px] text-[var(--app-text-secondary)] leading-relaxed list-disc pl-4 prose-justify">
                          {missionPoints.map((point, idx) => (
                            <li key={idx}>{point}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </MotionReveal>
                </div>

                {/* Right Sidebar: Departmental Notice Board + Department at a Glance + Quick Portal Links */}
                <aside className="lg:col-span-4 space-y-6">
                  {/* Signature Right-Rail Notice Board */}
                  <MotionReveal className="rounded-2xl border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                    <div className="px-5 py-3.5 [background:linear-gradient(135deg,var(--app-header-from),var(--app-header-via))] text-white flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-amber-200 shrink-0" />
                        <h2 className="font-serif text-base font-medium text-white">Notice Board</h2>
                      </div>
                      <span className="font-mono text-[11px] text-amber-100 tabular-nums">
                        {deptNotices.length} {deptNotices.length === 1 ? 'Circular' : 'Circulars'}
                      </span>
                    </div>

                    {canAdminEdit && (
                      <div className="px-5 py-2.5 bg-[var(--app-surface-2)] border-b border-[var(--app-border)] flex justify-end">
                        <EditTriggerButton
                          icon="add"
                          label="Post Department Notice"
                          variant="compact"
                          onClick={() =>
                            openEditModal({
                              kind: 'notice',
                              notice: null,
                              defaultDepartmentCode: department.code,
                            })
                          }
                        />
                      </div>
                    )}

                    {deptNotices.length === 0 ? (
                      <div className="p-5 text-xs text-[var(--app-text-muted)] leading-relaxed">
                        No active notices are currently published under {department.code}.
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--app-border)]">
                        {deptNotices.slice(0, 5).map((notice) => (
                          <button
                            key={notice.id}
                            type="button"
                            onClick={() => setActiveNotice(notice)}
                            className="w-full text-left px-5 py-3.5 hover:bg-[var(--app-surface-2)] transition-colors flex items-start justify-between gap-3 cursor-pointer group"
                          >
                            <div className="min-w-0 space-y-1">
                              <p className="font-mono text-[11px] text-[var(--app-accent-text)] tabular-nums text-left">
                                {notice.publishedAt} · {notice.category}
                              </p>
                              <h3 className="font-serif text-sm font-medium text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] leading-snug line-clamp-2 text-left [text-wrap:pretty]">
                                {notice.title}
                              </h3>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[var(--app-text-faint)] group-hover:text-[var(--app-accent-text)] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="px-5 py-3 bg-[var(--app-surface-2)] border-t border-[var(--app-border)] flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => switchDepartmentTab('notices')}
                        className="font-semibold text-[var(--app-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        All Dept Notices
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        href="/notices"
                        className="font-medium text-[var(--app-text-muted)] hover:text-[var(--app-accent-text)] hover:underline"
                      >
                        Central Board
                      </Link>
                    </div>
                  </MotionReveal>

                  {/* Department Contact & Quick Directory */}
                  <MotionReveal
                    delay={0.05}
                    className="rounded-2xl border border-[var(--app-border)] card-surface-gradient-alt p-5 space-y-4"
                  >
                    <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--app-border)]">
                      <Building2 className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                      <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                        Department Office
                      </h2>
                    </div>

                    <dl className="divide-y divide-[var(--app-border)] text-xs">
                      <div className="py-2.5 flex justify-between gap-3">
                        <dt className="text-[var(--app-text-muted)]">Location</dt>
                        <dd className="font-medium text-[var(--app-text)] text-right">
                          {department.building}, Rajapur
                        </dd>
                      </div>
                      {department.contactPhone && (
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-[var(--app-text-muted)]">Office Phone</dt>
                          <dd className="font-mono font-semibold text-[var(--app-text)] tabular-nums text-right">
                            <a
                              href={`tel:${sanitizeTelHref(department.contactPhone)}`}
                              className="hover:text-[var(--app-accent-text)] hover:underline"
                            >
                              {department.contactPhone}
                            </a>
                          </dd>
                        </div>
                      )}
                      {department.contactEmail && (
                        <div className="py-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <dt className="text-[var(--app-text-muted)]">Office Email</dt>
                            <button
                              type="button"
                              onClick={() => handleCopyDeptEmail(department.contactEmail!)}
                              className="min-h-[30px] inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[10px] font-medium text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] cursor-pointer transition-colors"
                            >
                              {copiedEmail ? (
                                <>
                                  <Check className="w-3 h-3 text-[var(--app-accent-text)]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                          <dd className="font-mono font-semibold text-[var(--app-info-text)] break-all">
                            <a
                              href={`mailto:${department.contactEmail}`}
                              className="hover:text-[var(--app-accent-text)] hover:underline"
                            >
                              {department.contactEmail}
                            </a>
                          </dd>
                        </div>
                      )}
                      <div className="py-2.5 flex justify-between gap-3">
                        <dt className="text-[var(--app-text-muted)]">Degrees Offered</dt>
                        <dd className="font-medium text-[var(--app-text)] text-right">
                          {department.degrees.join(' · ')}
                        </dd>
                      </div>
                    </dl>

                    <div className="pt-2 space-y-2">
                      <button
                        type="button"
                        onClick={() => switchDepartmentTab('faculty')}
                        className="w-full min-h-[40px] px-3.5 py-2.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[var(--app-accent-border)] text-xs font-semibold text-[var(--app-text)] flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span>Faculty Directory ({totalRosterCount})</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => switchDepartmentTab('officers')}
                        className="w-full min-h-[40px] px-3.5 py-2.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[var(--app-accent-border)] text-xs font-semibold text-[var(--app-text)] flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span>Officers &amp; Technical Staff ({officers.length})</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => switchDepartmentTab('research')}
                        className="w-full min-h-[40px] px-3.5 py-2.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[var(--app-accent-border)] text-xs font-semibold text-[var(--app-text)] flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span>Laboratories &amp; Research ({department.laboratories.length})</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                      </button>
                    </div>
                  </MotionReveal>
                </aside>
              </div>

              {/* Faculty Spotlight Preview on Overview */}
              <div className="space-y-5 pt-4 border-t border-[var(--app-border)]">
                <MotionReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-info-text)]">
                      Academic Faculty Spotlight
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)] mt-0.5">
                      Teachers of Department of {department.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchDepartmentTab('faculty')}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] transition-colors sm:whitespace-nowrap text-center cursor-pointer self-start sm:self-auto"
                  >
                    Browse All {totalRosterCount} Faculty Members
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </MotionReveal>

                {facultyMembers.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-[var(--app-border)] card-surface-gradient text-sm text-[var(--app-text-muted)]">
                    Individual faculty profiles for the Department of {department.name} will appear
                    here once published. Departmental strength: {teacherTotal} teachers.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {facultyMembers.slice(0, 4).map((member, idx) => (
                      <PersonProfileCard
                        key={member.id}
                        person={member}
                        departmentCode={department.code}
                        roleCategory="Faculty Member"
                        delay={idx * 0.04}
                        accentClass={
                          idx % 2 === 0
                            ? 'card-surface-gradient border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                            : 'card-surface-gradient-alt border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                        }
                        canEdit={canAdminEdit}
                        onViewPerson={(person, roleCategory) =>
                          setProfileModalTarget({ person, roleCategory })
                        }
                        onEditPerson={handleEditPerson}
                        onSharePerson={(person, roleCategory) =>
                          setShareTarget({ person, roleCategory })
                        }
                        onAddAsUser={(person, roleCategory) =>
                          setAddAsUserTarget({ person, roleCategory })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Research Focus & Laboratories Preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--app-border)] items-stretch">
                <MotionCard
                  delay={0}
                  className="rounded-2xl border border-[var(--app-border)] card-surface-gradient p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                      <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                        Research Priorities
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchDepartmentTab('research')}
                      className="text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
                    >
                      Details →
                    </button>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[var(--app-text-secondary)] prose-justify">
                    {department.researchFocus.map((topic, idx) => (
                      <li
                        key={`${topic}-${idx}`}
                        className="pb-2.5 border-b border-[var(--app-border)] last:border-b-0 last:pb-0 leading-relaxed"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>
                </MotionCard>

                <MotionCard
                  delay={0.05}
                  className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-[var(--app-info-text)] shrink-0" />
                      <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-info-text)]">
                        Academic Laboratories
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums">
                      {department.laboratories.length} Labs
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[var(--app-text-secondary)] prose-justify">
                    {department.laboratories.map((lab, idx) => (
                      <li
                        key={`${lab}-${idx}`}
                        className="pb-2.5 border-b border-[var(--app-border)] last:border-b-0 last:pb-0 leading-relaxed"
                      >
                        {lab}
                      </li>
                    ))}
                  </ul>
                </MotionCard>
              </div>
            </>
          )}

          {activeTab === 'faculty' && (
            <div className="space-y-10">
              {/* Chairman Feature Row */}
              <div className="space-y-4">
                <MotionReveal className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                      Department Leadership
                    </p>
                    <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)] mt-0.5">
                      Chairman of the Department
                    </h2>
                  </div>
                  {canAdminEdit && (
                    <EditTriggerButton
                      label="Edit Chairman"
                      variant="compact"
                      onClick={() => handleEditPerson(chairman, 'Chairman')}
                    />
                  )}
                </MotionReveal>

                <PersonProfileCard
                  person={chairman}
                  departmentCode={department.code}
                  roleCategory="Chairman"
                  accentClass="card-surface-gradient border-[var(--app-border)] hover:border-[var(--app-accent-border)]"
                  canEdit={canAdminEdit}
                  onViewPerson={(person, roleCategory) =>
                    setProfileModalTarget({ person, roleCategory })
                  }
                  onEditPerson={handleEditPerson}
                  onSharePerson={(person, roleCategory) => setShareTarget({ person, roleCategory })}
                  onAddAsUser={(person, roleCategory) =>
                    setAddAsUserTarget({ person, roleCategory })
                  }
                />
              </div>

              {/* Regular Faculty Roster with Search & Designation Filters */}
              <div className="space-y-6 pt-4 border-t border-[var(--app-border)]">
                <MotionReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--app-info-text)] shrink-0" />
                      <p className="font-mono text-xs uppercase tracking-widest text-[var(--app-info-text)] font-semibold">
                        Academic Roster
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--app-text)]">
                        Faculty Members
                      </h2>
                      <span className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums">
                        ({filteredFaculty.length} of {facultyMembers.length})
                      </span>
                      {canAdminEdit && (
                        <EditTriggerButton
                          icon="add"
                          label="Add Teacher"
                          variant="compact"
                          onClick={() => handleEditPerson(null, 'Faculty Member')}
                        />
                      )}
                    </div>
                  </div>

                  {facultyMembers.length > 0 && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      {designationOptions.length > 2 && (
                        <ScrollableFilterBar
                          variant="plain"
                          role="group"
                          aria-label="Filter faculty by designation"
                          trackClassName="gap-1.5 py-0.5"
                        >
                          {designationOptions.map((roleOpt) => (
                            <button
                              key={roleOpt}
                              type="button"
                              aria-pressed={designationFilter === roleOpt}
                              onClick={() => setDesignationFilter(roleOpt)}
                              className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] ${
                                designationFilter === roleOpt
                                  ? 'bg-[var(--app-accent)] border-[var(--app-accent)] text-[var(--app-accent-ink)]'
                                  : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
                              }`}
                            >
                              {roleOpt}
                            </button>
                          ))}
                        </ScrollableFilterBar>
                      )}

                      <div className="relative w-full sm:w-64">
                        <label htmlFor="dept-faculty-filter" className="sr-only">
                          Filter faculty members
                        </label>
                        <Search className="w-3.5 h-3.5 text-[var(--app-text-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="dept-faculty-filter"
                          type="search"
                          enterKeyHint="search"
                          value={memberQuery}
                          onChange={(e) => setMemberQuery(e.target.value)}
                          placeholder="Filter by name or research..."
                          className="w-full min-h-[44px] sm:min-h-[38px] pl-8 pr-11 sm:pr-8 py-1.5 text-xs rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:border-[var(--app-accent)] focus:outline-none"
                        />
                        {memberQuery.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => setMemberQuery('')}
                            aria-label="Clear faculty search"
                            className="absolute right-0.5 sm:right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[28px] sm:min-h-[28px] inline-flex items-center justify-center rounded-md text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </MotionReveal>

                {facultyMembers.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-[var(--app-border)] card-surface-gradient text-sm text-[var(--app-text-muted)] prose-justify">
                    Individual faculty profiles for the Department of {department.name} have not been
                    published yet.
                    {department.facultyCount
                      ? ` Departmental faculty strength: ${department.facultyCount} teachers.`
                      : ''}
                  </div>
                ) : filteredFaculty.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-[var(--app-border)] card-surface-gradient text-center space-y-3">
                    <p className="text-sm text-[var(--app-text-secondary)]">
                      No faculty members matched your current designation filter or search query.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDesignationFilter('All');
                        setMemberQuery('');
                      }}
                      className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] cursor-pointer transition-colors active:scale-[0.98]"
                    >
                      Reset Faculty Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {filteredFaculty.map((member, idx) => (
                      <PersonProfileCard
                        key={member.id}
                        person={member}
                        departmentCode={department.code}
                        roleCategory="Faculty Member"
                        delay={(idx % 6) * 0.03}
                        accentClass={
                          idx % 2 === 0
                            ? 'card-surface-gradient border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                            : 'card-surface-gradient-alt border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                        }
                        canEdit={canAdminEdit}
                        onViewPerson={(person, roleCategory) =>
                          setProfileModalTarget({ person, roleCategory })
                        }
                        onEditPerson={handleEditPerson}
                        onSharePerson={(person, roleCategory) =>
                          setShareTarget({ person, roleCategory })
                        }
                        onAddAsUser={(person, roleCategory) =>
                          setAddAsUserTarget({ person, roleCategory })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Contractual Faculty */}
              <div className="space-y-4 pt-4 border-t border-[var(--app-border)]">
                <MotionReveal className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <GraduationCap className="w-4 h-4 text-[var(--app-warning-text)] shrink-0" />
                    <h2 className="font-serif text-xl sm:text-2xl font-medium text-[var(--app-text)]">
                      Faculty Members (Contractual)
                    </h2>
                    {canAdminEdit && (
                      <EditTriggerButton
                        icon="add"
                        label="Add Contractual"
                        variant="compact"
                        onClick={() => handleEditPerson(null, 'Faculty Member (Contractual)')}
                      />
                    )}
                  </div>
                  <span className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums">
                    {contractualFaculty.length} Listed
                  </span>
                </MotionReveal>

                {contractualFaculty.length === 0 ? (
                  <div className="px-5 py-4 rounded-xl border border-[var(--app-border)] card-surface-gradient text-xs sm:text-sm text-[var(--app-text-muted)] prose-justify">
                    No contractual faculty members are currently listed for the Department of{' '}
                    {department.name}.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {contractualFaculty.map((member, idx) => (
                      <PersonProfileCard
                        key={member.id}
                        person={member}
                        departmentCode={department.code}
                        roleCategory="Faculty Member (Contractual)"
                        delay={idx * 0.03}
                        accentClass={
                          idx % 2 === 0
                            ? 'card-surface-gradient border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                            : 'card-surface-gradient-alt border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                        }
                        canEdit={canAdminEdit}
                        onViewPerson={(person, roleCategory) =>
                          setProfileModalTarget({ person, roleCategory })
                        }
                        onEditPerson={handleEditPerson}
                        onSharePerson={(person, roleCategory) =>
                          setShareTarget({ person, roleCategory })
                        }
                        onAddAsUser={(person, roleCategory) =>
                          setAddAsUserTarget({ person, roleCategory })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'officers' && (
            <div className="space-y-6">
              <MotionReveal className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--app-border)]">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                    Departmental Administration &amp; Laboratory Support
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-0.5">
                    <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--app-text)]">
                      Officers &amp; Technical Staff
                    </h2>
                    <span className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums">
                      ({officers.length})
                    </span>
                    {canAdminEdit && (
                      <EditTriggerButton
                        icon="add"
                        label="Add Officer"
                        variant="compact"
                        onClick={() => handleEditPerson(null, 'Department Officer')}
                      />
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => switchDepartmentTab('faculty')}
                  className="text-xs font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
                >
                  View Faculty Members →
                </button>
              </MotionReveal>

              {officers.length === 0 ? (
                <div className="px-6 py-8 rounded-2xl border border-[var(--app-border)] card-surface-gradient text-sm text-[var(--app-text-muted)] prose-justify">
                  No departmental administrative or technical officers have been published for the
                  Department of {department.name} yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {officers.map((officer, idx) => (
                    <PersonProfileCard
                      key={officer.id}
                      person={officer}
                      departmentCode={department.code}
                      roleCategory="Department Officer"
                      delay={idx * 0.04}
                      accentClass={
                        idx % 2 === 0
                          ? 'card-surface-gradient border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                          : 'card-surface-gradient-alt border-[var(--app-border)] hover:border-[var(--app-accent-border)]'
                      }
                      canEdit={canAdminEdit}
                      onViewPerson={(person, roleCategory) =>
                        setProfileModalTarget({ person, roleCategory })
                      }
                      onEditPerson={handleEditPerson}
                      onSharePerson={(person, roleCategory) =>
                        setShareTarget({ person, roleCategory })
                      }
                      onAddAsUser={(person, roleCategory) =>
                        setAddAsUserTarget({ person, roleCategory })
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'research' && (
            <div className="space-y-10">
              {/* Academic Degree Programs & Academic Tools */}
              <MotionReveal className="rounded-2xl border border-[var(--app-border)] card-surface-gradient p-6 sm:p-7 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--app-border)]">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                      Degree Pathways · {department.faculty}
                    </p>
                    <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)] mt-0.5">
                      Academic Programs &amp; Curriculum
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/governance/academic-ordinance#cgpa-calculator"
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--app-accent-border)] bg-[var(--app-surface-2)] text-[var(--app-accent-text)] hover:bg-[var(--app-accent)] hover:text-[var(--app-accent-ink)] transition-colors"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      SGPA / CGPA Calculator
                    </Link>
                    <Link
                      href="/academics/calendar"
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] transition-colors"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Academic Calendar
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {department.degrees.map((degree, idx) => (
                    <div
                      key={`${degree}-${idx}`}
                      className={`rounded-xl border border-[var(--app-border)] p-4 space-y-1.5 ${
                        idx % 2 === 0 ? 'bg-[var(--app-surface-2)]' : 'bg-[var(--app-surface)]'
                      }`}
                    >
                      <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[var(--app-accent-text)]">
                        Program Track {String(idx + 1).padStart(2, '0')}
                      </p>
                      <h3 className="font-serif text-lg font-semibold text-[var(--app-text)]">{degree}</h3>
                      <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                        {idx === 0
                          ? `Undergraduate admission via GST Merit Cluster (${department.intakeSeats} annual intake seats).`
                          : 'Postgraduate research & coursework governed by PUST Academic Council regulations.'}
                      </p>
                    </div>
                  ))}
                </div>
              </MotionReveal>

              {/* Research Priorities & Academic Laboratories */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                <MotionCard
                  delay={0}
                  className="rounded-2xl border border-[var(--app-border)] card-surface-gradient p-6 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                    <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                      Research Priorities
                    </h2>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[var(--app-text-secondary)] prose-justify">
                    {department.researchFocus.map((topic, idx) => (
                      <li
                        key={`${topic}-${idx}`}
                        className="pb-2.5 border-b border-[var(--app-border)] last:border-b-0 last:pb-0 leading-relaxed"
                      >
                        {topic}
                      </li>
                    ))}
                  </ul>
                </MotionCard>

                <MotionCard
                  delay={0.05}
                  className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-6 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-[var(--app-info-text)] shrink-0" />
                    <h2 className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-info-text)]">
                      Academic Laboratories
                    </h2>
                  </div>
                  <ul className="space-y-2.5 text-sm text-[var(--app-text-secondary)] prose-justify">
                    {department.laboratories.map((lab, idx) => (
                      <li
                        key={`${lab}-${idx}`}
                        className="pb-2.5 border-b border-[var(--app-border)] last:border-b-0 last:pb-0 leading-relaxed"
                      >
                        {lab}
                      </li>
                    ))}
                  </ul>
                </MotionCard>
              </div>

              {/* Departmental Publications */}
              <div className="editable-region space-y-4 pt-4 border-t border-[var(--app-border)]">
                <MotionReveal className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                    <h2 className="font-serif text-2xl font-medium text-[var(--app-text)]">
                      Featured Research Output ({deptPublications.length})
                    </h2>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {canAdminEdit && (
                      <EditTriggerButton
                        icon="add"
                        label="Add Publication"
                        variant="compact"
                        onClick={() => openEditModal({ kind: 'publication', publication: null })}
                      />
                    )}
                    <Link
                      href="/academics/publications"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
                    >
                      Central Publications Index
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </MotionReveal>

                {deptPublications.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-[var(--app-border)] card-surface-gradient text-sm text-[var(--app-text-muted)]">
                    Individual indexed publications can be browsed inside each faculty member&apos;s
                    dossier or in the central PUST research archive.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                    {deptPublications.map((pub, idx) => {
                      const externalUrl =
                        pub.url || (pub.doi ? `https://doi.org/${pub.doi}` : undefined);
                      return (
                        <MotionCard
                          key={pub.id}
                          delay={(idx % 4) * 0.04}
                          className={`h-full p-5 rounded-2xl border border-[var(--app-border)] ${
                            idx % 2 === 0 ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                          } hover:border-[var(--app-accent-border)] transition-colors flex flex-col justify-between gap-4`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--app-border)]">
                              <p className="font-mono text-[11px] font-semibold text-[var(--app-accent-text)] tabular-nums text-left">
                                {pub.year} · {pub.domain}
                              </p>
                              {canAdminEdit && (
                                <EditTriggerButton
                                  label="Edit"
                                  variant="compact"
                                  onClick={() => openEditModal({ kind: 'publication', publication: pub })}
                                />
                              )}
                            </div>
                            <h3 className="font-serif text-base font-medium text-[var(--app-text)] leading-snug text-left [text-wrap:pretty]">
                              {pub.title}
                            </h3>
                            <p className="text-xs text-[var(--app-text-muted)] leading-relaxed">
                              <span className="text-[var(--app-text-faint)]">Authors:</span> {pub.authors}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between gap-3 text-xs">
                            <span className="text-[var(--app-text-muted)] truncate min-w-0">
                              {pub.venue || `${pub.departmentCode} Research Archive`}
                            </span>
                            {externalUrl && (
                              <a
                                href={externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--app-accent-text)] hover:underline whitespace-nowrap shrink-0"
                              >
                                {pub.doi ? 'DOI' : 'Paper'}
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </MotionCard>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'notices' && (
            <div className="space-y-5">
              <MotionReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--app-border)]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                    <p className="font-mono text-xs uppercase tracking-widest text-[var(--app-accent-text)] font-semibold">
                      Official Department Circulars · {department.code}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[var(--app-text)]">
                      Departmental Notice Board
                    </h2>
                    <span className="font-mono text-xs text-[var(--app-text-faint)] tabular-nums">
                      ({filteredNotices.length})
                    </span>
                    {canAdminEdit && (
                      <EditTriggerButton
                        icon="add"
                        label="Post Notice"
                        variant="compact"
                        onClick={() =>
                          openEditModal({
                            kind: 'notice',
                            notice: null,
                            defaultDepartmentCode: department.code,
                          })
                        }
                      />
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-full sm:w-64">
                    <label htmlFor="dept-notices-filter" className="sr-only">
                      Search departmental notices
                    </label>
                    <Search className="w-3.5 h-3.5 text-[var(--app-text-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="dept-notices-filter"
                      type="search"
                      enterKeyHint="search"
                      value={noticeQuery}
                      onChange={(e) => setNoticeQuery(e.target.value)}
                      placeholder="Search circulars or memo..."
                      className="w-full min-h-[44px] sm:min-h-[38px] pl-8 pr-11 sm:pr-8 py-1.5 text-xs rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:border-[var(--app-accent)] focus:outline-none"
                    />
                    {noticeQuery.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => setNoticeQuery('')}
                        aria-label="Clear notice search"
                        className="absolute right-0.5 sm:right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[28px] sm:min-h-[28px] inline-flex items-center justify-center rounded-md text-[var(--app-text-faint)] hover:text-[var(--app-text)] cursor-pointer transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <Link
                    href="/notices"
                    className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    All University Notices
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </MotionReveal>

              {filteredNotices.length === 0 ? (
                <div className="rounded-2xl border border-[var(--app-border)] card-surface-gradient px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-[var(--app-text-muted)]">
                    {noticeQuery.trim()
                      ? 'No departmental circulars matched your search query.'
                      : `No department-specific circulars are currently posted for the Department of ${department.name}.`}
                  </p>
                  <Link
                    href="/notices"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Browse Central Notice Board
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <MotionReveal className="rounded-2xl border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                  <div className="hidden lg:grid lg:grid-cols-12 lg:gap-6 px-6 py-3 bg-[var(--app-surface-2)] border-b border-[var(--app-border)] font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--app-text-muted)] items-center">
                    <div className="lg:col-span-2">Date &amp; Category</div>
                    <div className="lg:col-span-7">Department Circular</div>
                    <div className="lg:col-span-3 text-right">Memo &amp; Action</div>
                  </div>
                  <div className="divide-y divide-[var(--app-border)]">
                    {filteredNotices.map((notice, idx) => (
                      <div
                        key={notice.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setActiveNotice(notice)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveNotice(notice);
                          }
                        }}
                        className={`w-full text-left px-5 sm:px-6 py-5 hover:bg-[var(--app-surface-2)] transition-colors grid grid-cols-1 lg:grid-cols-12 gap-y-3 lg:gap-x-6 items-start group cursor-pointer ${
                          idx % 2 === 0 ? 'bg-[var(--app-surface)]' : 'bg-[var(--app-surface-2)]/65'
                        }`}
                      >
                        <div className="lg:col-span-2 flex flex-row lg:flex-col items-center lg:items-start justify-between lg:justify-start gap-2 lg:gap-1 pt-0.5 font-mono text-xs tabular-nums">
                          <span className="font-medium text-[var(--app-text-secondary)] whitespace-nowrap">
                            {notice.publishedAt}
                          </span>
                          <span className="font-semibold text-[var(--app-accent-text)] uppercase tracking-wide text-[11px] leading-tight">
                            {notice.category}
                          </span>
                        </div>

                        <div className="lg:col-span-7 min-w-0 space-y-1.5">
                          {(notice.pinned ||
                            notice.visibility === 'registered' ||
                            notice.targetSession ||
                            notice.targetCourseCode) && (
                            <p className="font-mono text-[11px] text-[var(--app-text-faint)] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5 text-left">
                              {notice.pinned && (
                                <span className="uppercase tracking-wider font-semibold text-[var(--app-accent-text)]">
                                  Pinned
                                </span>
                              )}
                              {notice.visibility === 'registered' && (
                                <>
                                  {notice.pinned && <span aria-hidden="true">·</span>}
                                  <span className="uppercase tracking-wider font-semibold text-[var(--app-warning-text)]">
                                    Registered Dashboard
                                  </span>
                                </>
                              )}
                              {notice.targetSession && (
                                <>
                                  {(notice.pinned || notice.visibility === 'registered') && (
                                    <span aria-hidden="true">·</span>
                                  )}
                                  <span>Session {notice.targetSession}</span>
                                </>
                              )}
                              {notice.targetCourseCode && (
                                <>
                                  {(notice.pinned ||
                                    notice.visibility === 'registered' ||
                                    notice.targetSession) && <span aria-hidden="true">·</span>}
                                  <span>{notice.targetCourseCode}</span>
                                </>
                              )}
                            </p>
                          )}
                          <h3 className="font-serif text-base sm:text-lg font-medium text-[var(--app-text)] group-hover:text-[var(--app-accent-text)] transition-colors leading-snug text-left [text-wrap:pretty]">
                            {notice.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[var(--app-text-muted)] line-clamp-2 leading-relaxed max-w-3xl">
                            {notice.summary}
                          </p>
                        </div>

                        <div className="lg:col-span-3 min-w-0 self-stretch pt-3 border-t border-[var(--app-border)] lg:border-0 lg:pt-0.5 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 font-mono text-xs tabular-nums">
                          <span className="text-[var(--app-text-muted)] font-medium lg:text-right break-words">
                            {notice.referenceNo}
                          </span>
                          <div
                            className="flex items-center gap-2.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {canAdminEdit && (
                              <EditTriggerButton
                                variant="compact"
                                label="Edit"
                                onClick={() => openEditModal({ kind: 'notice', notice })}
                              />
                            )}
                            <span
                              onClick={() => setActiveNotice(notice)}
                              className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[var(--app-accent-text)] group-hover:translate-x-0.5 transition-transform whitespace-nowrap"
                            >
                              Read Circular
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </MotionReveal>
              )}
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <MotionReveal className="lg:col-span-7 rounded-2xl border border-[var(--app-border)] card-surface-gradient p-4 sm:p-7 space-y-5">
                <div className="pb-3 border-b border-[var(--app-border)]">
                  <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-accent-text)]">
                    Official Address &amp; Correspondence
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)] mt-0.5">
                    Contact Department of {department.name}
                  </h2>
                </div>

                <dl className="divide-y divide-[var(--app-border)] text-sm">
                  <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                    <dt className="text-[var(--app-text-muted)] font-medium inline-flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                      Department Office
                    </dt>
                    <dd className="text-[var(--app-text)] font-medium sm:text-right">
                      {department.building}, Pabna University of Science and Technology, Rajapur,
                      Pabna-6600
                    </dd>
                  </div>

                  <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                    <dt className="text-[var(--app-text-muted)] font-medium inline-flex items-center gap-2">
                      <UserRound className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                      Chairman
                    </dt>
                    <dd className="sm:text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setProfileModalTarget({ person: chairman, roleCategory: 'Chairman' })
                        }
                        className="font-semibold text-[var(--app-accent-text)] hover:underline cursor-pointer"
                      >
                        {chairman.name}
                      </button>
                    </dd>
                  </div>

                  {department.contactPhone && (
                    <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                      <dt className="text-[var(--app-text-muted)] font-medium inline-flex items-center gap-2">
                        <Phone className="w-4 h-4 text-[var(--app-accent-text)] shrink-0" />
                        Telephone / PABX
                      </dt>
                      <dd className="font-mono font-semibold text-[var(--app-text)] tabular-nums sm:text-right">
                        <a
                          href={`tel:${sanitizeTelHref(department.contactPhone)}`}
                          className="hover:text-[var(--app-accent-text)] hover:underline"
                        >
                          {department.contactPhone}
                        </a>
                      </dd>
                    </div>
                  )}

                  {department.contactEmail && (
                    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                      <dt className="text-[var(--app-text-muted)] font-medium inline-flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[var(--app-info-text)] shrink-0" />
                        Official Email
                      </dt>
                      <dd className="flex flex-wrap items-center gap-2 font-mono font-semibold text-[var(--app-info-text)]">
                        <a
                          href={`mailto:${department.contactEmail}`}
                          className="hover:text-[var(--app-accent-text)] hover:underline break-all"
                        >
                          {department.contactEmail}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyDeptEmail(department.contactEmail!)}
                          className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-xs font-sans font-medium text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] cursor-pointer transition-colors"
                        >
                          {copiedEmail ? (
                            <>
                              <Check className="w-3 h-3 text-[var(--app-accent-text)]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </dd>
                    </div>
                  )}

                  <div className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                    <dt className="text-[var(--app-text-muted)] font-medium inline-flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[var(--app-text-faint)] shrink-0" />
                      Office Hours
                    </dt>
                    <dd className="font-mono text-[var(--app-text-secondary)] tabular-nums sm:text-right">
                      Sunday – Thursday · 09:00 AM – 05:00 PM
                    </dd>
                  </div>
                </dl>
              </MotionReveal>

              <MotionReveal
                delay={0.08}
                className="lg:col-span-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-4 sm:p-7 space-y-4"
              >
                <p className="font-mono text-xs uppercase tracking-widest font-semibold text-[var(--app-info-text)]">
                  Student &amp; Academic Services
                </p>
                <h3 className="font-serif text-xl font-semibold text-[var(--app-text)]">
                  Quick University Links
                </h3>
                <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] leading-relaxed">
                  Submit an admission inquiry, download prescribed university forms, verify issued
                  academic documents, or access the PUST Digital Campus Dashboard.
                </p>

                <div className="space-y-2.5 pt-1">
                  <Link
                    href="/admissions/undergraduate#admission-inquiry-form"
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[var(--app-accent)] text-xs font-semibold text-[var(--app-text)] flex items-center justify-between transition-colors"
                  >
                    <span>Admission Inquiry Desk</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                  </Link>
                  <Link
                    href="/academics/forms-download"
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[var(--app-accent)] text-xs font-semibold text-[var(--app-text)] flex items-center justify-between transition-colors"
                  >
                    <span>Academic &amp; Exam Forms Download</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                  </Link>
                  <Link
                    href="/verify"
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[var(--app-accent)] text-xs font-semibold text-[var(--app-text)] flex items-center justify-between transition-colors"
                  >
                    <span>Certificate &amp; Receipt Verification</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--app-accent-text)]" />
                  </Link>
                  <Link
                    href="/dashboard"
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] text-xs font-semibold flex items-center justify-between transition-colors"
                  >
                    <span>Open Digital Campus Dashboard</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </MotionReveal>
            </div>
          )}
        </SubPagePanel>
      </section>

      {profileModalTarget && (
        <PersonProfileModal
          open={true}
          onClose={() => setProfileModalTarget(null)}
          person={profileModalTarget.person}
          department={department}
          roleCategory={profileModalTarget.roleCategory}
          publications={publications}
          canEdit={canAdminEdit}
          onEditPerson={handleEditPerson}
          onSharePerson={(person, roleCategory) => setShareTarget({ person, roleCategory })}
          onAddAsUser={(person, roleCategory) => {
            setProfileModalTarget(null);
            setAddAsUserTarget({ person, roleCategory });
          }}
        />
      )}

      {shareTarget && (
        <ShareProfileModal
          open={true}
          onClose={() => setShareTarget(null)}
          person={shareTarget.person}
          department={department}
          roleCategory={shareTarget.roleCategory}
        />
      )}

      {addAsUserTarget && (
        <AddPersonAsUserModal
          open={true}
          onClose={() => setAddAsUserTarget(null)}
          person={addAsUserTarget.person}
          department={department}
          roleCategory={addAsUserTarget.roleCategory}
        />
      )}
    </main>
  );
}
