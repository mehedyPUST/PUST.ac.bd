'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  Plus,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { deduplicateById } from '../../lib/listKeys';
import { usePust } from '../PustContext';
import { PortalRecordsSkeleton } from '../PustSkeletons';
import { ScrollableFilterBar, scrollFilterItemWithNeighbors } from '../ScrollableFilterBar';
import { DigitalCheckoutModal, type CheckoutTarget } from './DigitalCheckoutModal';
import { DigitalDocumentModal, type DigitalDocumentData } from './DigitalDocumentModal';
import { ExamCommitteeGradesDashboard } from './ExamCommitteeGradesDashboard';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AuthUser,
  CourseRecord,
  DepartmentFacultySummary,
  DepartmentRecord,
  ExamApplicationRecord,
  ExamCircularRecord,
  ExamCommitteeRecord,
  ExamResultRecord,
  HallDueRecord,
  PaymentGatewayConfig,
  StudentRecord,
} from '../../types/pust';

interface ExamPanelProps {
  user: AuthUser;
  departments: DepartmentRecord[];
}

interface GradeRowInput {
  key: string;
  code: string;
  title: string;
  credits: number;
  marks: number;
}

function computePustGrade(marks: number): { letter: string; gp: number } {
  const m = Math.max(0, Math.min(100, Number(marks) || 0));
  if (m >= 80) return { letter: 'A+', gp: 4.0 };
  if (m >= 75) return { letter: 'A', gp: 3.75 };
  if (m >= 70) return { letter: 'A-', gp: 3.5 };
  if (m >= 65) return { letter: 'B+', gp: 3.25 };
  if (m >= 60) return { letter: 'B', gp: 3.0 };
  if (m >= 55) return { letter: 'B-', gp: 2.75 };
  if (m >= 50) return { letter: 'C+', gp: 2.5 };
  if (m >= 45) return { letter: 'C', gp: 2.25 };
  if (m >= 40) return { letter: 'D', gp: 2.0 };
  return { letter: 'F', gp: 0.0 };
}

const ACADEMIC_SESSIONS = ['2025-26', '2024-25', '2023-24', '2022-23', '2021-22', '2020-21'];

const ACADEMIC_YEARS = [
  { value: 1, label: '1st' },
  { value: 2, label: '2nd' },
  { value: 3, label: '3rd' },
  { value: 4, label: '4th' },
  { value: 5, label: '5th' },
] as const;

const YEAR_SEMESTERS = [
  { value: 1, label: '1st' },
  { value: 2, label: '2nd' },
] as const;

export function ExamPanel({ user, departments }: ExamPanelProps) {
  const { navigateTo } = usePust();
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [circulars, setCirculars] = useState<ExamCircularRecord[]>([]);
  const [applications, setApplications] = useState<ExamApplicationRecord[]>([]);
  const [results, setResults] = useState<ExamResultRecord[]>([]);
  const [gateways, setGateways] = useState<PaymentGatewayConfig[]>([]);
  const [committees, setCommittees] = useState<ExamCommitteeRecord[]>([]);
  const [departmentFaculty, setDepartmentFaculty] = useState<DepartmentFacultySummary[]>([]);
  const [hallBlocked, setHallBlocked] = useState(false);
  const [unpaidHallDues, setUnpaidHallDues] = useState<HallDueRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Digital Checkout & Document Modals
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [activeDoc, setActiveDoc] = useState<DigitalDocumentData | null>(null);

  // Student Exam Apply
  const [selectedCircularId, setSelectedCircularId] = useState('');
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);

  // Chairman/Admin Create Course
  const [courseCodeSuffix, setCourseCodeSuffix] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCredits, setCourseCredits] = useState(3);
  const [courseDept, setCourseDept] = useState(
    user.departmentCode === 'ADMIN' ? 'CSE' : user.departmentCode
  );
  const [courseYear, setCourseYear] = useState(3);
  const [courseTermSem, setCourseTermSem] = useState(2);
  const [courseSession, setCourseSession] = useState('2022-23');
  const [courseTeacherId, setCourseTeacherId] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);
  const [catalogSessionFilter, setCatalogSessionFilter] = useState('ALL');
  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);

  // Chairman/Admin Assign Courses to Faculty Member
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [assignCourseCodes, setAssignCourseCodes] = useState<string[]>([]);
  const [assignSessions, setAssignSessions] = useState<string[]>([]);
  const [savingTeacherAssign, setSavingTeacherAssign] = useState(false);

  // Chairman/Admin Create Exam Committee (Session + Semester)
  const [ecSession, setEcSession] = useState('2022-23');
  const [ecYear, setEcYear] = useState(3);
  const [ecTermSem, setEcTermSem] = useState(1);
  const [ecTitle, setEcTitle] = useState('');
  const [ecChairId, setEcChairId] = useState('');
  const [ecMemberIds, setEcMemberIds] = useState<string[]>([]);
  const [savingCommittee, setSavingCommittee] = useState(false);
  const [busyCommitteeId, setBusyCommitteeId] = useState<string | null>(null);

  // Chairman / Admin / Exam Committee Create Exam Circular
  const [circTitle, setCircTitle] = useState('');
  const [circDept, setCircDept] = useState(
    user.departmentCode === 'ADMIN' ? 'CSE' : user.departmentCode
  );
  const [circYear, setCircYear] = useState(3);
  const [circTermSem, setCircTermSem] = useState(1);
  const [circSession, setCircSession] = useState('2022-23');
  const [circDeadline, setCircDeadline] = useState('2026-12-10');
  const [circExamStartDate, setCircExamStartDate] = useState('2026-12-20');
  const [circExamVenue, setCircExamVenue] = useState('Department Academic Building');
  const [circScheduleNote, setCircScheduleNote] = useState('');
  const [circFee, setCircFee] = useState(1450);
  const [circCourseCodes, setCircCourseCodes] = useState<string[]>([]);
  const [showAllDeptCourses, setShowAllDeptCourses] = useState(false);
  const [publishingCircular, setPublishingCircular] = useState(false);
  const [activeCommitteeIdForArrange, setActiveCommitteeIdForArrange] = useState('');

  // Teacher / Exam Committee / Chairman / Admin Multi-Course Gradebook Entry
  const [resAcademicId, setResAcademicId] = useState('');
  const [resYear, setResYear] = useState(3);
  const [resTermSem, setResTermSem] = useState(1);
  const [resPromoMode, setResPromoMode] = useState<'auto' | 'manual_promoted' | 'manual_repeat'>(
    'auto'
  );
  const [resSubmissionTarget, setResSubmissionTarget] = useState<'publish' | 'chairman' | 'admin'>(
    user.role === 'teacher' ? 'chairman' : 'publish'
  );
  const [retrievedStudent, setRetrievedStudent] = useState<StudentRecord | null>(null);
  const [previousStudentResults, setPreviousStudentResults] = useState<ExamResultRecord[]>([]);
  const [studentLookupLoading, setStudentLookupLoading] = useState(false);
  const [studentLookupError, setStudentLookupError] = useState<string | null>(null);
  const [publishingResult, setPublishingResult] = useState(false);
  const [courseRows, setCourseRows] = useState<GradeRowInput[]>([
    { key: 'row-1', code: 'CSE-3201', title: 'Operating Systems', credits: 3, marks: 82 },
    { key: 'row-2', code: 'CSE-3203', title: 'Computer Networks', credits: 3, marks: 76 },
  ]);
  const [pendingPromoModes, setPendingPromoModes] = useState<
    Record<string, 'auto' | 'manual_promoted' | 'manual_repeat'>
  >({});
  const [rawGradesTermKey, setRawGradesTermKey] = useState<string | null>(null);

  const initializedCircularRef = useRef(false);
  const manualGradebookLockRef = useRef<{ academicId: string; semester: number } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pustApi.getExamsOverview();
      const nextCirculars = deduplicateById(data.circulars || []);
      setCourses(deduplicateById(data.courses || []));
      setCirculars(nextCirculars);
      setApplications(deduplicateById(data.applications || []));
      setResults(deduplicateById(data.results || []));
      setGateways(deduplicateById(data.gateways || []));
      setCommittees(deduplicateById(data.committees || []));
      setDepartmentFaculty(deduplicateById(data.departmentFaculty || []));
      setHallBlocked(data.hallClearanceBlocked);
      setUnpaidHallDues(data.unpaidHallDues);
      if (nextCirculars.length > 0 && !initializedCircularRef.current) {
        initializedCircularRef.current = true;
        setSelectedCircularId(nextCirculars[0].id);
        setSelectedCourses(nextCirculars[0].eligibleCourseCodes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load examination records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    setResSubmissionTarget(user.role === 'teacher' ? 'chairman' : 'publish');
  }, [user.role]);

  useEffect(() => {
    if (user.role === 'chairman' && user.departmentCode && user.departmentCode !== 'ADMIN') {
      setCourseDept(user.departmentCode);
      setCircDept(user.departmentCode);
    } else if (departments.length > 0) {
      if (!courseDept) setCourseDept(departments[0].code);
      if (!circDept) setCircDept(departments[0].code);
    }
  }, [user.role, user.departmentCode, departments, courseDept, circDept]);

  const courseDeptPrefix = (courseDept || 'CSE')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();
  const computedCourseSemester = (courseYear - 1) * 2 + courseTermSem;
  const computedCircSemester = (circYear - 1) * 2 + circTermSem;
  const computedEcSemester = (ecYear - 1) * 2 + ecTermSem;

  const myActiveCommittees = useMemo(() => {
    const emailLower = user.email.toLowerCase();
    return committees.filter(
      (c) =>
        c.status === 'active' &&
        c.members.some((m) => m.userId === user.id || m.email.toLowerCase() === emailLower)
    );
  }, [committees, user.id, user.email]);

  const selectedArrangeCommittee = useMemo(
    () =>
      myActiveCommittees.find((c) => c.id === activeCommitteeIdForArrange) ||
      myActiveCommittees[0] ||
      null,
    [myActiveCommittees, activeCommitteeIdForArrange]
  );

  const isCommitteeOperator =
    myActiveCommittees.length > 0 && user.role !== 'chairman' && user.role !== 'admin';

  useEffect(() => {
    if (isCommitteeOperator && selectedArrangeCommittee) {
      setCircDept(selectedArrangeCommittee.departmentCode);
      setCircSession(selectedArrangeCommittee.session);
      setCircYear(Math.ceil(selectedArrangeCommittee.semester / 2));
      setCircTermSem(selectedArrangeCommittee.semester % 2 === 1 ? 1 : 2);
    }
  }, [isCommitteeOperator, selectedArrangeCommittee]);

  const scopedDeptFaculty = useMemo(() => {
    if (user.role === 'chairman') {
      return departmentFaculty.filter(
        (f) => f.departmentCode.toUpperCase() === user.departmentCode.toUpperCase()
      );
    }
    return departmentFaculty.filter(
      (f) => f.departmentCode.toUpperCase() === courseDept.toUpperCase()
    );
  }, [departmentFaculty, user.role, user.departmentCode, courseDept]);

  useEffect(() => {
    if (scopedDeptFaculty.length === 0) return;
    const activeTeacher = scopedDeptFaculty.find((f) => f.id === assignTeacherId);
    if (!activeTeacher) {
      const first = scopedDeptFaculty[0];
      setAssignTeacherId(first.id);
      setAssignCourseCodes(first.assignedCourses || []);
      setAssignSessions(first.assignedSessions || []);
    }
    if (!ecChairId || !scopedDeptFaculty.some((f) => f.id === ecChairId)) {
      setEcChairId(scopedDeptFaculty[0].id);
    }
  }, [scopedDeptFaculty, assignTeacherId, ecChairId]);

  function handleSelectTeacherForAssign(teacherId: string) {
    setAssignTeacherId(teacherId);
    const found = scopedDeptFaculty.find((f) => f.id === teacherId);
    setAssignCourseCodes(found?.assignedCourses || []);
    setAssignSessions(found?.assignedSessions || []);
  }

  const filteredCircularCourses = useMemo(
    () =>
      courses.filter(
        (c) =>
          c.departmentCode === circDept &&
          c.session === circSession &&
          c.semester === computedCircSemester
      ),
    [courses, circDept, circSession, computedCircSemester]
  );

  const deptAllCircularCourses = useMemo(
    () => courses.filter((c) => c.departmentCode === circDept),
    [courses, circDept]
  );

  const circularVisibleCourses = showAllDeptCourses
    ? deptAllCircularCourses
    : filteredCircularCourses;

  useEffect(() => {
    setCircCourseCodes(filteredCircularCourses.slice(0, 15).map((c) => c.code));
  }, [filteredCircularCourses]);

  const selectedCircularCredits = useMemo(
    () =>
      circCourseCodes.reduce((sum, code) => {
        const match = courses.find((c) => c.code === code);
        return sum + (match?.credits ?? 0);
      }, 0),
    [circCourseCodes, courses]
  );

  const activeCircular = circulars.find((c) => c.id === selectedCircularId) || circulars[0];

  const computedResSemester = (resYear - 1) * 2 + resTermSem;

  const fetchStudentContext = useCallback(
    async (academicIdInput: string, syncTermAndCourses: boolean) => {
      const trimmed = academicIdInput.trim();
      if (trimmed.length < 3) {
        setRetrievedStudent(null);
        setPreviousStudentResults([]);
        setStudentLookupError(null);
        setStudentLookupLoading(false);
        return;
      }

      setStudentLookupLoading(true);
      setStudentLookupError(null);
      try {
        const data = await pustApi.getExamStudentContext(trimmed);
        setRetrievedStudent(data.student);
        setPreviousStudentResults(data.previousResults);
        setStudentLookupError(null);

        if (syncTermAndCourses) {
          manualGradebookLockRef.current = null;
          const targetSem = Math.max(1, Math.min(10, data.student.currentSemester || 1));
          setResYear(Math.ceil(targetSem / 2));
          setResTermSem(targetSem % 2 === 1 ? 1 : 2);
        }
      } catch (err) {
        setRetrievedStudent(null);
        setPreviousStudentResults([]);
        setStudentLookupError(err instanceof Error ? err.message : 'Student lookup failed.');
      } finally {
        setStudentLookupLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const canLookup =
      ['teacher', 'chairman', 'admin'].includes(user.role) || myActiveCommittees.length > 0;
    if (!canLookup) return;
    const trimmed = resAcademicId.trim();
    if (trimmed.length < 3) {
      setRetrievedStudent(null);
      setPreviousStudentResults([]);
      setStudentLookupError(null);
      setStudentLookupLoading(false);
      return;
    }

    let cancelled = false;
    setStudentLookupLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await pustApi.getExamStudentContext(trimmed);
        if (cancelled) return;
        setRetrievedStudent(data.student);
        setPreviousStudentResults(data.previousResults);
        setStudentLookupError(null);

        if (manualGradebookLockRef.current?.academicId !== data.student.academicId) {
          const targetSem = Math.max(1, Math.min(10, data.student.currentSemester || 1));
          setResYear(Math.ceil(targetSem / 2));
          setResTermSem(targetSem % 2 === 1 ? 1 : 2);
        }
      } catch (err) {
        if (cancelled) return;
        setRetrievedStudent(null);
        setPreviousStudentResults([]);
        setStudentLookupError(err instanceof Error ? err.message : 'Student lookup failed.');
      } finally {
        if (!cancelled) setStudentLookupLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [resAcademicId, user.role, myActiveCommittees.length]);

  const deptCourses = useMemo(() => {
    if (retrievedStudent) {
      return courses.filter((c) => c.departmentCode === retrievedStudent.departmentCode);
    }
    if (user.role === 'teacher' || user.role === 'chairman' || user.role === 'student') {
      return courses.filter(
        (c) => c.departmentCode.toUpperCase() === user.departmentCode.toUpperCase()
      );
    }
    return courses.filter(
      (c) => c.departmentCode.toUpperCase() === courseDept.toUpperCase()
    );
  }, [courses, retrievedStudent, user.role, user.departmentCode, courseDept]);

  const filteredCatalogCourses = useMemo(() => {
    return deptCourses
      .filter((c) => {
        if (catalogSessionFilter !== 'ALL' && c.session !== catalogSessionFilter) return false;
        return true;
      })
      .sort((a, b) => a.semester - b.semester || a.code.localeCompare(b.code));
  }, [deptCourses, catalogSessionFilter]);

  const matchingGradebookCommittee = useMemo(() => {
    if (!retrievedStudent) return null;
    return (
      myActiveCommittees.find(
        (c) =>
          c.departmentCode.toUpperCase() === retrievedStudent.departmentCode.toUpperCase() &&
          c.session === retrievedStudent.session &&
          c.semester === computedResSemester
      ) ?? null
    );
  }, [retrievedStudent, myActiveCommittees, computedResSemester]);

  const matchingGradebookTermCourses = useMemo(() => {
    const deptCode = retrievedStudent?.departmentCode || (user.departmentCode !== 'ADMIN' ? user.departmentCode : '');
    if (!deptCode) return [];
    const exactSessionAndSem = courses.filter(
      (c) =>
        c.departmentCode === deptCode &&
        c.semester === computedResSemester &&
        (!retrievedStudent || c.session === retrievedStudent.session)
    );
    if (exactSessionAndSem.length > 0) return exactSessionAndSem;
    return courses.filter((c) => c.departmentCode === deptCode && c.semester === computedResSemester);
  }, [courses, retrievedStudent, user.departmentCode, computedResSemester]);

  const lastGradebookKeyRef = useRef<string>('');

  useEffect(() => {
    if (!retrievedStudent) {
      lastGradebookKeyRef.current = '';
      return;
    }
    const key = `${retrievedStudent.id}:${computedResSemester}`;
    if (
      manualGradebookLockRef.current &&
      manualGradebookLockRef.current.academicId === retrievedStudent.academicId &&
      manualGradebookLockRef.current.semester === computedResSemester
    ) {
      lastGradebookKeyRef.current = key;
      return;
    }
    if (lastGradebookKeyRef.current === key) return;
    if (matchingGradebookTermCourses.length > 0) {
      lastGradebookKeyRef.current = key;
      setCourseRows(
        matchingGradebookTermCourses.map((c, idx) => ({
          key: `row-${c.id}-${idx}`,
          code: c.code,
          title: c.title,
          credits: c.credits,
          marks: 75,
        }))
      );
    }
  }, [retrievedStudent, computedResSemester, matchingGradebookTermCourses]);

  const handleLoadRawGradesIntoGradebook = useCallback(
    (payload: {
      academicId: string;
      semester: number;
      rows: Array<{ code: string; title: string; credits: number; marks: number }>;
    }) => {
      const targetSem = Math.max(1, Math.min(10, payload.semester || 1));
      const trimmedId = payload.academicId.trim();
      manualGradebookLockRef.current = { academicId: trimmedId, semester: targetSem };
      setResAcademicId(trimmedId);
      setResYear(Math.ceil(targetSem / 2));
      setResTermSem(targetSem % 2 === 1 ? 1 : 2);
      setCourseRows(
        payload.rows.map((r, idx) => ({
          key: `raw-load-${r.code}-${idx}`,
          code: r.code,
          title: r.title,
          credits: r.credits,
          marks: r.marks,
        }))
      );
      setFeedback(
        `Loaded ${payload.rows.length} reviewed course grade(s) for Academic ID ${trimmedId} (Semester ${targetSem}) into the SGPA Gradebook.`
      );
      setExamTab('results');
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          document
            .getElementById('gradebook-builder-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    },
    []
  );

  const totalGradebookCredits = useMemo(
    () => courseRows.reduce((sum, r) => sum + (Number(r.credits) || 0), 0),
    [courseRows]
  );

  const currentWeightedPoints = useMemo(() => {
    let totalPts = 0;
    for (const row of courseRows) {
      const cr = Number(row.credits) || 0;
      const { gp } = computePustGrade(row.marks);
      totalPts += cr * gp;
    }
    return totalPts;
  }, [courseRows]);

  const estimatedSgpa = useMemo(
    () => (totalGradebookCredits > 0 ? currentWeightedPoints / totalGradebookCredits : 0),
    [currentWeightedPoints, totalGradebookCredits]
  );

  const priorResultsForCgpa = useMemo(
    () => previousStudentResults.filter((r) => r.semester !== computedResSemester),
    [previousStudentResults, computedResSemester]
  );

  const existingSameSemesterResult = useMemo(
    () => previousStudentResults.find((r) => r.semester === computedResSemester) ?? null,
    [previousStudentResults, computedResSemester]
  );

  const previousStandingStats = useMemo(() => {
    let credits = 0;
    let weighted = 0;
    for (const r of priorResultsForCgpa) {
      for (const c of r.courses) {
        credits += Number(c.credits) || 0;
        weighted += (Number(c.gradePoint) || 0) * (Number(c.credits) || 0);
      }
    }
    return {
      credits,
      weighted,
      cgpa: credits > 0 ? weighted / credits : null,
    };
  }, [priorResultsForCgpa]);

  const projectedCombinedCredits = previousStandingStats.credits + totalGradebookCredits;
  const projectedCumulativeCgpa = useMemo(() => {
    if (projectedCombinedCredits <= 0) return 0;
    return (previousStandingStats.weighted + currentWeightedPoints) / projectedCombinedCredits;
  }, [previousStandingStats.weighted, currentWeightedPoints, projectedCombinedCredits]);

  function handleSelectCircular(id: string) {
    setSelectedCircularId(id);
    const found = circulars.find((c) => c.id === id);
    if (found) setSelectedCourses(found.eligibleCourseCodes);
  }

  function toggleStudentCourse(code: string) {
    setSelectedCourses((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  function toggleCircularCourse(code: string) {
    setCircCourseCodes((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 15) return prev;
      return [...prev, code];
    });
  }

  function handleSelectAllVisibleCircularCourses() {
    setCircCourseCodes(circularVisibleCourses.slice(0, 15).map((c) => c.code));
  }

  function addCatalogCourseRow(course: CourseRecord) {
    setCourseRows((prev) => {
      if (prev.some((r) => r.code.toUpperCase() === course.code.toUpperCase())) return prev;
      return [
        ...prev,
        {
          key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          code: course.code,
          title: course.title,
          credits: course.credits,
          marks: 75,
        },
      ];
    });
  }

  function addBlankCourseRow() {
    setCourseRows((prev) => [
      ...prev,
      {
        key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code: '',
        title: '',
        credits: 3,
        marks: 75,
      },
    ]);
  }

  function updateCourseRow(key: string, patch: Partial<GradeRowInput>) {
    setCourseRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function removeCourseRow(key: string) {
    setCourseRows((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev));
  }

  async function handleCreateCourse(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const sanitizedSuffix = courseCodeSuffix
      .trim()
      .toUpperCase()
      .replace(new RegExp(`^${courseDeptPrefix}[-\\s]*`, 'i'), '')
      .replace(/^-+/, '');

    if (!sanitizedSuffix) {
      setError(`Enter the course code suffix after ${courseDeptPrefix}- (e.g. 4101).`);
      return;
    }

    const fullCourseCode = `${courseDeptPrefix}-${sanitizedSuffix}`;
    if (fullCourseCode.length < 3 || fullCourseCode.length > 20) {
      setError('Course code must be between 3 and 20 characters.');
      return;
    }

    setSavingCourse(true);
    try {
      const res = await pustApi.createCourse({
        code: fullCourseCode,
        title: courseTitle.trim(),
        credits: Number(courseCredits),
        departmentCode: courseDept,
        semester: computedCourseSemester,
        session: courseSession,
        ...(courseTeacherId ? { teacherUserId: courseTeacherId } : {}),
      });
      const yearLabel = ACADEMIC_YEARS.find((y) => y.value === courseYear)?.label ?? `${courseYear}`;
      const semLabel = YEAR_SEMESTERS.find((s) => s.value === courseTermSem)?.label ?? `${courseTermSem}`;
      setFeedback(
        `Added course ${res.course.code} — ${res.course.title} (${yearLabel} Year, ${semLabel} Semester · ${res.course.session})${
          res.course.teacherName ? ` · Assigned to ${res.course.teacherName}` : ''
        }.`
      );
      setCourseCodeSuffix('');
      setCourseTitle('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add course.');
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleQuickAssignCourseTeacher(course: CourseRecord, teacherUserId: string) {
    setError(null);
    setFeedback(null);
    setBusyCourseId(course.id);
    try {
      const res = await pustApi.updateCourse(course.id, {
        teacherUserId: teacherUserId || null,
      });
      setFeedback(
        res.course.teacherName
          ? `Assigned ${res.course.code} (${res.course.session}) to ${res.course.teacherName}.`
          : `Cleared faculty assignment for ${res.course.code}.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assign faculty to course.');
    } finally {
      setBusyCourseId(null);
    }
  }

  async function handleDeleteCourse(course: CourseRecord) {
    setError(null);
    setFeedback(null);
    setBusyCourseId(course.id);
    try {
      await pustApi.deleteCourse(course.id);
      setFeedback(`Removed course ${course.code} (${course.session} · Sem ${course.semester}).`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete course.');
    } finally {
      setBusyCourseId(null);
    }
  }

  function toggleAssignCourseCode(code: string) {
    const upper = code.toUpperCase();
    setAssignCourseCodes((prev) =>
      prev.includes(upper) ? prev.filter((c) => c !== upper) : [...prev, upper]
    );
  }

  function toggleAssignSession(sess: string) {
    setAssignSessions((prev) =>
      prev.includes(sess) ? prev.filter((s) => s !== sess) : [...prev, sess]
    );
  }

  async function handleSaveTeacherAssignments(e: FormEvent) {
    e.preventDefault();
    if (!assignTeacherId) return;
    setError(null);
    setFeedback(null);
    setSavingTeacherAssign(true);
    try {
      const res = await pustApi.assignTeacher(assignTeacherId, assignCourseCodes, assignSessions);
      setFeedback(
        `Assigned ${assignCourseCodes.length} course(s) to ${res.user.name}.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save faculty course assignments.');
    } finally {
      setSavingTeacherAssign(false);
    }
  }

  function toggleCommitteeMemberId(userId: string) {
    setEcMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  async function handleCreateExamCommittee(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const targetDept = user.role === 'chairman' ? user.departmentCode : courseDept;
    const memberPayload: Array<{ userId: string; committeeRole: 'chair' | 'member' }> = [];
    if (ecChairId) {
      memberPayload.push({ userId: ecChairId, committeeRole: 'chair' });
    }
    for (const mid of ecMemberIds) {
      if (mid !== ecChairId) {
        memberPayload.push({ userId: mid, committeeRole: 'member' });
      }
    }
    if (memberPayload.length === 0) {
      setError('Select at least one faculty member for the Exam Committee.');
      return;
    }

    setSavingCommittee(true);
    try {
      const res = await pustApi.createExamCommittee({
        departmentCode: targetDept,
        session: ecSession,
        semester: computedEcSemester,
        ...(ecTitle.trim() ? { title: ecTitle.trim() } : {}),
        members: memberPayload,
      });
      setFeedback(
        `Created ${res.committee.title} with ${res.committee.members.length} faculty member(s).`
      );
      setEcTitle('');
      setEcMemberIds([]);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create Exam Committee.');
    } finally {
      setSavingCommittee(false);
    }
  }

  async function handleToggleCommitteeStatus(c: ExamCommitteeRecord) {
    setError(null);
    setFeedback(null);
    setBusyCommitteeId(c.id);
    try {
      const nextStatus = c.status === 'active' ? 'dissolved' : 'active';
      await pustApi.updateExamCommittee(c.id, { status: nextStatus });
      setFeedback(`Updated committee "${c.title}" status to ${nextStatus}.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update Exam Committee.');
    } finally {
      setBusyCommitteeId(null);
    }
  }

  async function handleDeleteCommittee(c: ExamCommitteeRecord) {
    setError(null);
    setFeedback(null);
    setBusyCommitteeId(c.id);
    try {
      await pustApi.deleteExamCommittee(c.id);
      setFeedback(`Removed Exam Committee "${c.title}".`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove Exam Committee.');
    } finally {
      setBusyCommitteeId(null);
    }
  }

  async function handleCreateExamCircular(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (circCourseCodes.length === 0) {
      setError('Select at least one eligible course for this examination circular.');
      return;
    }

    setPublishingCircular(true);
    try {
      const res = await pustApi.createExamCircular({
        title: circTitle.trim(),
        departmentCode: circDept,
        semester: computedCircSemester,
        session: circSession,
        deadline: circDeadline,
        feeBdt: Math.round(Number(circFee)),
        eligibleCourseCodes: circCourseCodes,
        ...(circExamStartDate ? { examStartDate: circExamStartDate } : {}),
        ...(circExamVenue.trim() ? { examVenue: circExamVenue.trim() } : {}),
        ...(circScheduleNote.trim() ? { scheduleNote: circScheduleNote.trim() } : {}),
        ...(isCommitteeOperator && selectedArrangeCommittee
          ? { committeeId: selectedArrangeCommittee.id }
          : {}),
      });
      const yearLabel = ACADEMIC_YEARS.find((y) => y.value === circYear)?.label ?? `${circYear}`;
      const semLabel = YEAR_SEMESTERS.find((s) => s.value === circTermSem)?.label ?? `${circTermSem}`;
      setFeedback(
        `Arranged Examination & Published Circular "${res.circular.title}" (${yearLabel} Year, ${semLabel} Semester · ${res.circular.session}).`
      );
      setCircTitle('');
      setCircScheduleNote('');
      setCircCourseCodes([]);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish exam circular.');
    } finally {
      setPublishingCircular(false);
    }
  }

  async function handleApplyExam(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!activeCircular) return;
    try {
      const res = await pustApi.applyExam({
        circularId: activeCircular.id,
        selectedCourseCodes: selectedCourses,
      });
      setFeedback(
        `Exam form submitted (${res.application.formReference}). Complete digital fee checkout below to unlock Chairman Admit Card approval.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit exam form.');
    }
  }

  async function handleVerifyExam(
    app: ExamApplicationRecord,
    decision: 'Approved' | 'Rejected',
    physicalCollected?: boolean
  ) {
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.verifyExam(app.id, { decision, physicalCollected });
      setFeedback(
        decision === 'Approved'
          ? `Issued Admit Card ${res.application.admitCardNo ?? ''} for ${app.academicId}.`
          : `Rejected exam form ${app.formReference}.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify exam form.');
    }
  }

  async function handlePublishResult(
    e: FormEvent,
    explicitTarget?: 'publish' | 'chairman' | 'admin'
  ) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const sanitized = courseRows
      .map((r) => ({
        code: r.code.trim().toUpperCase(),
        title: r.title.trim(),
        credits: Number(r.credits),
        marks: Number(r.marks),
      }))
      .filter((r) => r.code && r.title && r.credits > 0);

    if (sanitized.length === 0) {
      setError('Add at least one valid course row with code, title, and credits.');
      return;
    }

    const effectiveTarget = explicitTarget || resSubmissionTarget;
    setPublishingResult(true);
    try {
      const res = await pustApi.publishExamResult({
        academicId: resAcademicId.trim(),
        semester: computedResSemester,
        promotionMode: resPromoMode,
        submissionTarget: effectiveTarget,
        ...(matchingGradebookCommittee ? { committeeId: matchingGradebookCommittee.id } : {}),
        courses: sanitized,
      });

      const yearLabel = ACADEMIC_YEARS.find((y) => y.value === resYear)?.label ?? `${resYear}`;
      const semLabel = YEAR_SEMESTERS.find((s) => s.value === resTermSem)?.label ?? `${resTermSem}`;

      if (res.pendingAdminReview) {
        setFeedback(
          `Calculated & forwarded ${yearLabel} Year, ${semLabel} Semester result for ${res.result.studentName} (${res.result.academicId}) to the Admin Office (SGPA ${res.result.sgpa.toFixed(
            2
          )}).`
        );
      } else if (res.pendingChairmanReview) {
        setFeedback(
          `Calculated & forwarded ${yearLabel} Year, ${semLabel} Semester result for ${res.result.studentName} (${res.result.academicId}) to the Department Chairman (SGPA ${res.result.sgpa.toFixed(
            2
          )}).`
        );
      } else {
        const cgpaText =
          typeof res.cumulativeCgpa === 'number'
            ? ` · Updated CGPA ${res.cumulativeCgpa.toFixed(2)}`
            : '';
        setFeedback(
          `Published ${yearLabel} Year, ${semLabel} Semester result for ${res.result.studentName} (${res.result.academicId}): SGPA ${res.result.sgpa.toFixed(
            2
          )}${cgpaText} (${res.result.promotionStatus}).`
        );
      }
      setResAcademicId('');
      setRetrievedStudent(null);
      setPreviousStudentResults([]);
      setStudentLookupError(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit exam result.');
    } finally {
      setPublishingResult(false);
    }
  }

  async function handleForwardResult(r: ExamResultRecord, target: 'chairman' | 'admin') {
    setError(null);
    setFeedback(null);
    try {
      await pustApi.forwardExamResult(r.id, target);
      setFeedback(
        target === 'admin'
          ? `Forwarded Semester ${r.semester} result for ${r.academicId} to the Admin Office.`
          : `Forwarded Semester ${r.semester} result for ${r.academicId} to the Department Chairman.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to forward exam result.');
    }
  }

  async function handleApprovePendingResult(r: ExamResultRecord) {
    setError(null);
    setFeedback(null);
    const promoMode = pendingPromoModes[r.id] || 'auto';
    try {
      const res = await pustApi.approvePendingExamResult(r.id, promoMode);
      setFeedback(
        `Verified & published Semester ${res.result.semester} marksheet for ${res.result.academicId} (SGPA ${res.result.sgpa.toFixed(
          2
        )} · ${res.result.promotionStatus}). Cumulative CGPA updated.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish pending marksheet.');
    }
  }

  function openAdmitCardDocument(app: ExamApplicationRecord) {
    if (!app.admitCardNo) return;
    setActiveDoc({
      kind: 'admit_card',
      serialCode: app.admitCardNo,
      title: 'Official Examination Admit Card',
      subtitle: app.examTitle,
      holderName: app.studentName,
      academicId: app.academicId,
      departmentCode: app.departmentCode,
      session: app.session,
      issuedAt: app.admitCardIssuedAt || app.createdAt.slice(0, 10),
      issuedBy: 'Controller of Examinations & Department Chairman',
      statusLabel: 'Verified & Active',
      rows: [
        { label: 'Form Reference', value: app.formReference },
        { label: 'Semester', value: `Semester ${app.semester}` },
        { label: 'Total Registered Credits', value: `${app.totalCredits} Credits` },
        {
          label: 'Fee Settlement',
          value: `BDT ${app.feeBdt.toLocaleString('en-US')} · ${app.paymentMethod || 'Digital'} (${
            app.receiptNo || app.transactionId || 'Verified'
          })`,
        },
        { label: 'Hall Financial Check', value: 'Cleared' },
      ],
      tableHeaders: ['Course Code', 'Course Title', 'Credits'],
      tableRows: app.selectedCourseCodes.map((code) => {
        const info = courses.find((c) => c.code === code);
        return [code, info?.title || 'Departmental Registered Course', `${info?.credits ?? 3}`];
      }),
      footerNote:
        'Verify authenticity anytime on the Public Registry using the Admit Card number above.',
    });
  }

  function openGradeSheetDocument(r: ExamResultRecord) {
    const serial = `PUST-GRD-${r.departmentCode}-${r.academicId}-S${r.semester}`;
    setActiveDoc({
      kind: 'transcript',
      serialCode: serial,
      title: `Official Semester ${r.semester} Grade Sheet`,
      subtitle: 'Controller of Examinations · PUST 4.00 Grading Scale',
      holderName: r.studentName,
      academicId: r.academicId,
      departmentCode: r.departmentCode,
      session: r.session,
      issuedAt: r.publishedAt.slice(0, 10),
      issuedBy: r.reviewedBy ? `${r.reviewedBy} (Verified)` : r.enteredBy,
      statusLabel: r.promotionStatus,
      rows: [
        { label: 'Semester SGPA', value: `${r.sgpa.toFixed(2)} / 4.00` },
        { label: 'Academic Standing', value: r.promotionStatus },
        { label: 'Prepared By', value: r.enteredBy },
        { label: 'Verified & Published By', value: r.reviewedBy || 'Department Chairman' },
      ],
      tableHeaders: ['Code', 'Course Title', 'Cr', 'Marks', 'Grade', 'GP'],
      tableRows: r.courses.map((c) => [
        c.code,
        c.title,
        String(c.credits),
        String(c.marks),
        c.letterGrade,
        c.gradePoint.toFixed(2),
      ]),
      footerNote:
        'Grades computed automatically under the PUST Ordinance (80+ A+ 4.00 down to 40 D 2.00).',
    });
  }

  const pendingVerifyCount = applications.filter(
    (a) => a.paymentStatus === 'Paid' && a.verificationStatus === 'Pending Chairman Verification'
  ).length;

  const pendingResults = results.filter(
    (r) => !r.published || r.status === 'pending_chairman' || r.status === 'pending_admin'
  );
  const publishedResults = results.filter(
    (r) => r.published && r.status !== 'pending_chairman' && r.status !== 'pending_admin'
  );
  // Stable unique keys for React lists (guards against any residual duplicate ids)
  const publishedResultKeys = publishedResults.map((r, idx) => `${r.id}::${r.academicId}::${r.semester}::${idx}`);
  const pendingResultKeys = pendingResults.map((r, idx) => `${r.id}::${r.academicId}::${r.semester}::${idx}`);

  const canEnterMarks =
    ['teacher', 'chairman', 'admin'].includes(user.role) || myActiveCommittees.length > 0;
  const canArrangeExams =
    user.role === 'chairman' || user.role === 'admin' || myActiveCommittees.length > 0;
  const myAssignedCourseSet = useMemo(
    () => new Set((user.assignedCourses || []).map((c) => c.toUpperCase())),
    [user.assignedCourses]
  );

  type ExamWorkspaceTab =
    | 'courses'
    | 'committees'
    | 'admits'
    | 'raw-grades'
    | 'results'
    | 'form-fillup';

  const prefersReducedMotion = useReducedMotion();

  const examTabs = useMemo(() => {
    const list: Array<{ id: ExamWorkspaceTab; label: string; count?: number }> = [];
    if (user.role === 'student') {
      list.push(
        { id: 'form-fillup', label: 'Form Fill-up & Courses', count: circulars.length },
        { id: 'admits', label: 'Registrations & Admits', count: applications.length },
        { id: 'results', label: 'My Results', count: publishedResults.length }
      );
    } else if (user.role === 'chairman' || user.role === 'admin') {
      list.push(
        { id: 'courses', label: 'Courses & Faculty', count: deptCourses.length },
        { id: 'committees', label: 'Committees & Circulars', count: committees.length },
        { id: 'admits', label: 'Registrations & Admits', count: pendingVerifyCount },
        { id: 'raw-grades', label: 'Raw Grades' },
        { id: 'results', label: 'Gradebook & Results', count: pendingResults.length }
      );
    } else if (canEnterMarks) {
      list.push({
        id: 'courses',
        label: myActiveCommittees.length > 0 ? 'Committees & Courses' : 'Courses & Circulars',
        count: deptCourses.length,
      });
      if (canArrangeExams) {
        list.push({
          id: 'committees',
          label: 'Arrange Exam & Admits',
          count: pendingVerifyCount > 0 ? pendingVerifyCount : applications.length,
        });
      }
      list.push(
        { id: 'raw-grades', label: 'Raw Grades' },
        { id: 'results', label: 'Gradebook & Results', count: pendingResults.length }
      );
    } else {
      list.push(
        { id: 'admits', label: 'Exam Registrations', count: applications.length },
        { id: 'results', label: 'Published Results', count: publishedResults.length }
      );
    }
    return list;
  }, [
    user.role,
    circulars.length,
    applications.length,
    publishedResults.length,
    deptCourses.length,
    committees.length,
    pendingVerifyCount,
    pendingResults.length,
    canEnterMarks,
    canArrangeExams,
    myActiveCommittees.length,
  ]);

  const [examTab, setExamTab] = useState<ExamWorkspaceTab>(() =>
    user.role === 'student'
      ? 'form-fillup'
      : user.role === 'chairman' || user.role === 'admin' || canEnterMarks
      ? 'courses'
      : 'admits'
  );
  const examTabBarRef = useRef<HTMLDivElement | null>(null);
  const examTabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (!examTabs.some((t) => t.id === examTab) && examTabs.length > 0) {
      setExamTab(examTabs[0].id);
    }
  }, [examTabs, examTab]);

  useEffect(() => {
    const container = examTabBarRef.current;
    const btn = examTabBtnRefs.current[examTab];
    if (!container || !btn) return;
    scrollFilterItemWithNeighbors(container, btn, {
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [examTab, prefersReducedMotion]);

  return (
    <div className="space-y-6">
      {/* Role-Specific Module Header & Segmented Workspace Navigation */}
      <div className={`${PORTAL_ROLE.card} rounded-xl shadow-2xs p-5 sm:p-6 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${PORTAL_ROLE.secondary}`}>
              {user.role === 'student'
                ? 'Controller of Examinations · Student Desk'
                : user.role === 'teacher'
                ? `Department of ${user.departmentCode} · Gradebook & Exam Desk`
                : 'Examinations, Hall Dues Clearance & Results'}
            </p>
            <h2 className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading} mt-1`}>
              {user.role === 'student'
                ? 'Exam Form Fill-up, Admit Cards & My SGPA Results'
                : user.role === 'teacher'
                ? `${user.departmentCode} Courses, Circulars & Marksheet Submission`
                : 'Exam Form Fill-up, Admit Cards & SGPA Publishing'}
            </h2>
          </div>
          {myActiveCommittees.length > 0 && (
            <span className={`font-mono text-[11px] font-semibold px-2.5 py-1 rounded-lg self-start sm:self-auto ${PORTAL_ROLE.badgeHonor} tabular-nums`}>
              {myActiveCommittees.length} Active Committee{myActiveCommittees.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <ScrollableFilterBar
          scrollRef={examTabBarRef}
          variant="tray"
          role="tablist"
          aria-label="Examination workspace sections"
          className={`p-1.5 rounded-xl border ${PORTAL_ROLE.divider} bg-[var(--app-surface-2)]`}
          trackClassName="gap-1.5"
        >
          {examTabs.map((tab) => {
            const active = examTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  examTabBtnRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setExamTab(tab.id)}
                className={`relative px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors min-h-[44px] sm:min-h-0 ${
                  active ? 'text-[var(--app-surface)]' : `${PORTAL_ROLE.body} hover:text-[var(--app-heading)]`
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="exam-workspace-tab-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 36 }
                    }
                    className={`absolute inset-0 rounded-lg ${PORTAL_ROLE.btnPrimary} shadow-xs`}
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5 tabular-nums">
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`font-mono text-[11px] ${
                        active ? 'opacity-85' : PORTAL_ROLE.secondary
                      }`}
                    >
                      ({tab.count})
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </ScrollableFilterBar>
      </div>

      {error && (
        <div className={`p-3.5 rounded-xl text-sm ${PORTAL_ROLE.calloutDanger}`}>
          {error}
        </div>
      )}
      {feedback && (
        <div className={`p-3.5 rounded-xl text-sm ${PORTAL_ROLE.calloutTint} ${PORTAL_ROLE.body}`}>
          {feedback}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={examTab}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
          className="space-y-6"
        >
      {/* Active Exam Committee Appointments (Visible for appointed faculty operators & teachers) */}
      {examTab === 'courses' && (user.role === 'teacher' || isCommitteeOperator) && (
        <div className="space-y-6">
          {myActiveCommittees.length > 0 && (
            <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
              <div className={`flex flex-wrap items-center justify-between gap-3 border-b ${PORTAL_ROLE.divider} pb-3`}>
                <div>
                  <p className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${PORTAL_ROLE.secondary} flex items-center gap-1.5`}>
                    <ShieldCheck className={`w-4 h-4 ${PORTAL_ROLE.iconHonor}`} />
                    Examination Committee Appointment ({myActiveCommittees.length})
                  </p>
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} mt-0.5`}>
                    Your Active Session &amp; Semester Exam Committees
                  </h3>
                </div>
                <span className={`font-mono text-xs ${PORTAL_ROLE.secondary}`}>
                  Arrange exam schedules &amp; scrutinize raw grades from your appointed term
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myActiveCommittees.map((cm) => {
                  const me = cm.members.find(
                    (m) => m.userId === user.id || m.email.toLowerCase() === user.email.toLowerCase()
                  );
                  const isSelected = selectedArrangeCommittee?.id === cm.id;
                  return (
                    <div
                      key={cm.id}
                      className={`p-4 rounded-xl transition-colors ${
                        isSelected
                          ? PORTAL_ROLE.calloutHonor
                          : PORTAL_ROLE.cardSubtle
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className={`font-mono text-[11px] font-semibold ${PORTAL_ROLE.secondary} uppercase`}>
                            {cm.departmentCode} · {cm.session} · Semester {cm.semester}
                          </p>
                          <p className={`font-medium ${PORTAL_ROLE.heading} text-sm mt-0.5`}>{cm.title}</p>
                        </div>
                        <span className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded capitalize shrink-0 ${
                          me?.committeeRole === 'chair' ? PORTAL_ROLE.badgeHonor : PORTAL_ROLE.badgeNeutral
                        }`}>
                          {me?.committeeRole === 'chair' ? 'Committee Chair' : 'Member'}
                        </span>
                      </div>
                      <p className={`text-xs ${PORTAL_ROLE.secondary} mt-2`}>
                        Members: {cm.members.map((m) => `${m.name} (${m.committeeRole === 'chair' ? 'Chair' : 'Member'})`).join(', ')}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCommitteeIdForArrange(cm.id);
                            setExamTab('committees');
                          }}
                          className={`px-3 py-2 text-xs rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors min-h-[44px] sm:min-h-0 ${
                            isSelected
                              ? PORTAL_ROLE.btnPrimary
                              : PORTAL_ROLE.btnNeutral
                          }`}
                        >
                          {isSelected ? 'Arrange Exam (Selected)' : 'Arrange Term Exam'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRawGradesTermKey(
                              `${cm.departmentCode.toUpperCase()}::${cm.session}::${cm.semester}`
                            );
                            setExamTab('raw-grades');
                          }}
                          className={`px-3 py-2 text-xs rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors min-h-[44px] sm:min-h-0 ${PORTAL_ROLE.btnNeutral}`}
                        >
                          Review Raw Grades
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className={`lg:col-span-6 ${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                  Department Course Catalog ({deptCourses.length})
                </h3>
                {(user.assignedCourses || []).length > 0 && (
                  <span className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded ${PORTAL_ROLE.badgeTint}`}>
                    Assigned to you: {(user.assignedCourses || []).join(', ')}
                  </span>
                )}
              </div>
              {deptCourses.length === 0 ? (
                <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No departmental courses registered yet.</p>
              ) : (
                <div className={`divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden text-sm max-h-80 overflow-y-auto`}>
                  {deptCourses.map((c) => {
                    const isMine =
                      myAssignedCourseSet.has(c.code.toUpperCase()) ||
                      c.teacherUserId === user.id ||
                      (c.teacherEmail && c.teacherEmail.toLowerCase() === user.email.toLowerCase());
                    return (
                      <div
                        key={c.id}
                        className={`p-3.5 flex items-center justify-between gap-2 transition-colors ${
                          isMine ? PORTAL_ROLE.rowSelected : PORTAL_ROLE.row
                        }`}
                      >
                        <div>
                          <p className={`font-mono text-xs font-semibold ${PORTAL_ROLE.secondary}`}>
                            {c.code} · Sem {c.semester} ({c.session})
                            {isMine && (
                              <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] ${PORTAL_ROLE.badgeTint}`}>
                                Assigned to You
                              </span>
                            )}
                          </p>
                          <p className={`font-medium ${PORTAL_ROLE.heading} mt-0.5`}>{c.title}</p>
                          {c.teacherName && (
                            <p className={`text-[11px] ${PORTAL_ROLE.secondary} mt-0.5`}>
                              Faculty: {c.teacherName}
                            </p>
                          )}
                        </div>
                        <span className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums shrink-0`}>
                          {c.credits} Cr
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={`lg:col-span-6 ${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
              <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                Active Examination Circulars &amp; Schedules
              </h3>
              {circulars.length === 0 ? (
                <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No active examination circulars.</p>
              ) : (
                <div className={`divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden text-sm max-h-80 overflow-y-auto`}>
                  {circulars.map((c) => (
                    <div key={c.id} className={`p-3.5 space-y-1 ${PORTAL_ROLE.row}`}>
                      <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
                        {c.departmentCode} · Sem {c.semester} ({c.session}) · Deadline {c.deadline}
                      </p>
                      <p className={`font-medium ${PORTAL_ROLE.heading}`}>{c.title}</p>
                      {(c.examStartDate || c.examVenue) && (
                        <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                          {c.examStartDate ? `Starts ${c.examStartDate}` : ''}
                          {c.examStartDate && c.examVenue ? ' · ' : ''}
                          {c.examVenue || ''}
                        </p>
                      )}
                      <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} break-words`}>
                        Courses: {c.eligibleCourseCodes.join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Student: Department Courses for Your Session & Semester + Exam Form Fill-up */}
      {examTab === 'form-fillup' && user.role === 'student' && (
        <div className="space-y-6">
          <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} flex items-center gap-2`}>
                  <BookOpen className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
                  Department Courses ({user.departmentCode} · {deptCourses.length})
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                  Curriculum courses added by your Department Chairman, with assigned faculty.
                </p>
              </div>
              <select
                value={catalogSessionFilter}
                onChange={(e) => setCatalogSessionFilter(e.target.value)}
                className={`px-3 py-1.5 text-xs ${PORTAL_ROLE.input}`}
              >
                <option value="ALL">All Sessions</option>
                {ACADEMIC_SESSIONS.map((sess) => (
                  <option key={sess} value={sess}>
                    Session {sess}
                  </option>
                ))}
              </select>
            </div>
            {filteredCatalogCourses.length === 0 ? (
              <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No departmental courses listed for this filter.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredCatalogCourses.map((c) => (
                  <div
                    key={c.id}
                    className={`p-3.5 rounded-xl ${PORTAL_ROLE.cardSubtle} flex items-start justify-between gap-3`}
                  >
                    <div>
                      <p className={`font-mono text-xs font-semibold ${PORTAL_ROLE.secondary}`}>
                        {c.code} · Sem {c.semester} ({c.session})
                      </p>
                      <p className={`text-sm font-medium ${PORTAL_ROLE.heading} mt-0.5`}>{c.title}</p>
                      <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                        {c.teacherName ? `Instructor: ${c.teacherName}` : 'Instructor: Departmental Faculty'}
                      </p>
                    </div>
                    <span className={`font-mono text-xs font-semibold ${PORTAL_ROLE.body} shrink-0 tabular-nums`}>
                      {c.credits} Cr
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-5 shadow-2xs`}>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Semester Examination Form Fill-up
            </h3>

            {hallBlocked ? (
              <div className={`p-4 rounded-xl text-sm ${PORTAL_ROLE.calloutWarning} space-y-1`}>
                <p className={`font-semibold ${PORTAL_ROLE.heading}`}>
                  Hall Financial Clearance Required Before Exam Form Fill-up
                </p>
                <p className={PORTAL_ROLE.body}>
                  Our system detected {unpaidHallDues.length} uncleared Hall due(s). Pay and clear
                  your Hall dues in the Hall Seat &amp; Dues module before filling out examination
                  forms.
                </p>
              </div>
            ) : (
              <div className={`p-3.5 rounded-xl text-xs ${PORTAL_ROLE.calloutTint} font-mono flex items-center gap-2 ${PORTAL_ROLE.body}`}>
                <CheckCircle2 className={`w-4 h-4 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                <span>
                  Hall Clearance Verified: No outstanding Hall dues blocking examination registration.
                </span>
              </div>
            )}

            {circulars.length > 0 && activeCircular && (
              <form onSubmit={handleApplyExam} className="space-y-4">
                <div>
                  <label className={`block font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1.5`}>
                    Select Examination Circular
                  </label>
                  <select
                    value={activeCircular.id}
                    onChange={(e) => handleSelectCircular(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm ${PORTAL_ROLE.input}`}
                  >
                    {circulars.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.departmentCode} · Sem {c.semester} ({c.session}) — {c.title} · Fee ৳
                        {c.feeBdt}
                      </option>
                    ))}
                  </select>
                  {(activeCircular.examStartDate || activeCircular.examVenue || activeCircular.scheduleNote) && (
                    <p className={`mt-2 text-xs ${PORTAL_ROLE.secondary} ${PORTAL_ROLE.cardSubtle} rounded-lg px-3 py-2`}>
                      {activeCircular.examStartDate ? `Exam Starts: ${activeCircular.examStartDate}` : ''}
                      {activeCircular.examStartDate && activeCircular.examVenue ? ' · ' : ''}
                      {activeCircular.examVenue ? `Venue: ${activeCircular.examVenue}` : ''}
                      {activeCircular.scheduleNote ? ` · ${activeCircular.scheduleNote}` : ''}
                    </p>
                  )}
                </div>

                <div>
                  <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-2`}>
                    Pre-Assigned Eligible Courses (Select Courses to Register)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeCircular.eligibleCourseCodes.map((code, codeIdx) => {
                      const courseInfo = courses.find((c) => c.code === code);
                      const checked = selectedCourses.includes(code);
                      return (
                        <label
                          key={`${code}-${codeIdx}`}
                          className={`flex items-start gap-2.5 p-3 rounded-xl text-sm cursor-pointer transition-colors ${
                            checked
                              ? `${PORTAL_ROLE.cardTint}`
                              : PORTAL_ROLE.cardSubtle
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStudentCourse(code)}
                            className="mt-1 rounded border-[var(--app-border-strong)] accent-[var(--app-accent)] focus:ring-[var(--app-accent)]"
                          />
                          <div>
                            <p className={`font-mono text-xs font-semibold ${PORTAL_ROLE.secondary}`}>
                              {code} · {courseInfo?.credits ?? 3} Credits
                            </p>
                            <p className={PORTAL_ROLE.heading}>
                              {courseInfo?.title ?? 'Departmental Core Course'}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={hallBlocked || selectedCourses.length === 0}
                  className={`px-5 py-2.5 text-sm rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[40px] ${PORTAL_ROLE.btnPrimary}`}
                >
                  Submit Exam Registration Form
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Chairman / Admin: 1) Add Course & Assign Courses to Faculty Members */}
      {examTab === 'courses' && (user.role === 'chairman' || user.role === 'admin') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateCourse}
              className={`lg:col-span-5 ${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}
            >
              <div className={`border-b ${PORTAL_ROLE.divider} pb-3`}>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                  Add Course for Department Students
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                  Register a curriculum course by session, year, and semester, with optional instructor assignment.
                </p>
              </div>

              <div>
                <label
                  htmlFor="course-dept"
                  className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                >
                  Department Name
                </label>
                <select
                  id="course-dept"
                  value={courseDept}
                  disabled={user.role === 'chairman'}
                  onChange={(e) => setCourseDept(e.target.value)}
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input} disabled:opacity-75`}
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.code}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="course-session"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Session
                  </label>
                  <select
                    id="course-session"
                    value={courseSession}
                    onChange={(e) => setCourseSession(e.target.value)}
                    className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input} tabular-nums`}
                  >
                    {ACADEMIC_SESSIONS.map((sess) => (
                      <option key={sess} value={sess}>
                        {sess}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="course-year"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Year
                  </label>
                  <select
                    id="course-year"
                    value={courseYear}
                    onChange={(e) => setCourseYear(Number(e.target.value))}
                    className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
                  >
                    {ACADEMIC_YEARS.map((yr) => (
                      <option key={yr.value} value={yr.value}>
                        {yr.label} Year
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="course-term-semester"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Semester
                  </label>
                  <select
                    id="course-term-semester"
                    value={courseTermSem}
                    onChange={(e) => setCourseTermSem(Number(e.target.value))}
                    className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
                  >
                    {YEAR_SEMESTERS.map((sem) => (
                      <option key={sem.value} value={sem.value}>
                        {sem.label} Semester
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="course-code-suffix"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Course Code
                  </label>
                  <div className="flex items-stretch gap-2">
                    <span
                      className={`inline-flex items-center px-3 py-2 font-mono text-xs font-semibold rounded-lg ${PORTAL_ROLE.badgeTint} select-none shrink-0`}
                      title="First 3 letters of selected department"
                    >
                      {courseDeptPrefix}-
                    </span>
                    <input
                      id="course-code-suffix"
                      type="text"
                      required
                      maxLength={14}
                      value={courseCodeSuffix}
                      onChange={(e) => setCourseCodeSuffix(e.target.value.toUpperCase())}
                      placeholder="4101"
                      className={`w-full min-w-0 px-3 py-2 font-mono text-xs uppercase ${PORTAL_ROLE.input} tabular-nums`}
                    />
                  </div>
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="course-credits"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Credits
                  </label>
                  <input
                    id="course-credits"
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={6}
                    required
                    value={courseCredits}
                    onChange={(e) => setCourseCredits(Number(e.target.value))}
                    className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="course-title"
                  className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                >
                  Course Title
                </label>
                <input
                  id="course-title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="e.g. Artificial Intelligence & Neural Networks"
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                />
              </div>

              <div>
                <label
                  htmlFor="course-teacher"
                  className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                >
                  Assign Course Teacher (Optional)
                </label>
                <select
                  id="course-teacher"
                  value={courseTeacherId}
                  onChange={(e) => setCourseTeacherId(e.target.value)}
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                >
                  <option value="">Assign later from catalog or faculty desk</option>
                  {scopedDeptFaculty.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.designation || f.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                  {courseDeptPrefix}-
                  {courseCodeSuffix.trim().toUpperCase() || '____'} · Semester {computedCourseSemester}/10
                </span>
                <button
                  type="submit"
                  disabled={savingCourse}
                  className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 text-xs font-medium rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px] sm:min-h-0`}
                >
                  {savingCourse ? 'Adding Course...' : 'Add Course'}
                </button>
              </div>
            </form>

            {/* Assign Courses to Teacher / Faculty Member */}
            <form
              onSubmit={handleSaveTeacherAssignments}
              className={`lg:col-span-7 ${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}
            >
              <div className={`border-b ${PORTAL_ROLE.divider} pb-3 flex flex-wrap items-start justify-between gap-2`}>
                <div>
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} flex items-center gap-2`}>
                    <UserCheck className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
                    Assign Courses to Faculty Member
                  </h3>
                  <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                    Select a department teacher/faculty member and assign courses and academic sessions.
                  </p>
                </div>
              </div>

              {scopedDeptFaculty.length === 0 ? (
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  No approved faculty accounts found for {user.role === 'chairman' ? user.departmentCode : courseDept}. Approve or create teacher accounts in People management first.
                </p>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="assign-faculty-select"
                      className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                    >
                      Faculty Member ({scopedDeptFaculty.length} available)
                    </label>
                    <select
                      id="assign-faculty-select"
                      value={assignTeacherId}
                      onChange={(e) => handleSelectTeacherForAssign(e.target.value)}
                      className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                    >
                      {scopedDeptFaculty.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} — {f.designation || f.role} ({f.academicId})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Select Courses ({assignCourseCodes.length} selected)
                      </span>
                      {assignCourseCodes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setAssignCourseCodes([])}
                          className={`text-[11px] ${PORTAL_ROLE.link} cursor-pointer`}
                        >
                          Clear selection
                        </button>
                      )}
                    </div>
                    {deptCourses.length === 0 ? (
                      <p className={`text-xs ${PORTAL_ROLE.secondary}`}>Add departmental courses on the left first.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                        {deptCourses.map((c) => {
                          const checked = assignCourseCodes.includes(c.code.toUpperCase());
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => toggleAssignCourseCode(c.code)}
                              aria-pressed={checked}
                              className={`px-3 py-2 text-left rounded-lg text-xs transition-colors cursor-pointer ${
                                checked ? PORTAL_ROLE.btnPrimary : PORTAL_ROLE.btnNeutral
                              }`}
                            >
                              <span className="block font-mono font-semibold">
                                {checked ? '✓ ' : ''}
                                {c.code} · Sem {c.semester} ({c.session})
                              </span>
                              <span
                                className={`block text-[11px] truncate ${
                                  checked ? 'opacity-80' : PORTAL_ROLE.secondary
                                }`}
                              >
                                {c.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <span className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1.5`}>
                      Assigned Academic Sessions
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {ACADEMIC_SESSIONS.map((sess) => {
                        const active = assignSessions.includes(sess);
                        return (
                          <button
                            key={sess}
                            type="button"
                            onClick={() => toggleAssignSession(sess)}
                            aria-pressed={active}
                            className={`px-2.5 py-1 text-xs font-mono rounded-lg cursor-pointer transition-colors ${
                              active ? PORTAL_ROLE.btnPrimary : PORTAL_ROLE.btnNeutral
                            }`}
                          >
                            {sess}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`flex flex-wrap items-center justify-between gap-3 pt-2 border-t ${PORTAL_ROLE.divider}`}>
                    <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                      Syncs teacher profile &amp; department course catalog
                    </span>
                    <button
                      type="submit"
                      disabled={savingTeacherAssign || !assignTeacherId}
                      className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 text-xs font-medium rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[38px]`}
                    >
                      {savingTeacherAssign ? 'Saving Assignment...' : 'Assign Courses to Faculty'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>

          {/* Department Course Catalog Management Table */}
          <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                  Department Course Catalog ({filteredCatalogCourses.length})
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                  Visible to department students and teachers. Assign or reassign instructors inline.
                </p>
              </div>
              <select
                value={catalogSessionFilter}
                onChange={(e) => setCatalogSessionFilter(e.target.value)}
                className={`px-3 py-1.5 text-xs ${PORTAL_ROLE.input}`}
              >
                <option value="ALL">All Sessions</option>
                {ACADEMIC_SESSIONS.map((sess) => (
                  <option key={sess} value={sess}>
                    Session {sess}
                  </option>
                ))}
              </select>
            </div>

            {filteredCatalogCourses.length === 0 ? (
              <p className={`text-xs ${PORTAL_ROLE.secondary}`}>No courses match the selected filter.</p>
            ) : (
              <>
                <div className={`hidden md:block overflow-x-auto rounded-xl border ${PORTAL_ROLE.divider}`}>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`${PORTAL_ROLE.tableHead} font-mono text-[11px] uppercase tracking-wider`}>
                        <th className="px-3 py-2.5">Code</th>
                        <th className="px-3 py-2.5">Title</th>
                        <th className="px-3 py-2.5">Session · Sem</th>
                        <th className="px-3 py-2.5">Credits</th>
                        <th className="px-3 py-2.5">Assigned Faculty</th>
                        <th className="px-3 py-2.5 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                      {filteredCatalogCourses.map((c) => (
                        <tr key={c.id} className={PORTAL_ROLE.row}>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <span className={`font-mono font-semibold px-2 py-0.5 rounded ${PORTAL_ROLE.badgeTint}`}>
                              {c.code}
                            </span>
                          </td>
                          <td className={`px-3 py-2.5 ${PORTAL_ROLE.heading} font-medium`}>{c.title}</td>
                          <td className={`px-3 py-2.5 font-mono ${PORTAL_ROLE.secondary} whitespace-nowrap tabular-nums`}>
                            {c.session} · Sem {c.semester}
                          </td>
                          <td className={`px-3 py-2.5 font-mono ${PORTAL_ROLE.body} tabular-nums`}>
                            {c.credits}
                          </td>
                          <td className="px-3 py-2.5">
                            <select
                              value={c.teacherUserId || ''}
                              disabled={busyCourseId === c.id}
                              onChange={(e) => handleQuickAssignCourseTeacher(c, e.target.value)}
                              className={`w-full min-w-[180px] px-2.5 py-1.5 text-xs ${PORTAL_ROLE.input}`}
                            >
                              <option value="">Unassigned</option>
                              {scopedDeptFaculty.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              disabled={busyCourseId === c.id}
                              onClick={() => handleDeleteCourse(c)}
                              aria-label={`Remove ${c.code}`}
                              className={`p-1.5 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-40 cursor-pointer`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={`md:hidden divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
                  {filteredCatalogCourses.map((c) => (
                    <div key={c.id} className={`p-3.5 space-y-2.5 ${PORTAL_ROLE.row}`}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`font-mono font-semibold px-2 py-0.5 rounded shrink-0 ${PORTAL_ROLE.badgeTint}`}>
                            {c.code}
                          </span>
                          <span className={`font-mono ${PORTAL_ROLE.secondary} truncate tabular-nums`}>
                            {c.session} · Sem {c.semester}
                          </span>
                        </div>
                        <span className={`font-mono font-semibold ${PORTAL_ROLE.body} shrink-0 tabular-nums`}>
                          {c.credits} Cr
                        </span>
                      </div>
                      <p className={`text-sm font-medium ${PORTAL_ROLE.heading} leading-snug`}>{c.title}</p>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Assign faculty for ${c.code}`}
                          value={c.teacherUserId || ''}
                          disabled={busyCourseId === c.id}
                          onChange={(e) => handleQuickAssignCourseTeacher(c, e.target.value)}
                          className={`flex-1 min-w-0 px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
                        >
                          <option value="">Unassigned Faculty</option>
                          {scopedDeptFaculty.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busyCourseId === c.id}
                          onClick={() => handleDeleteCourse(c)}
                          aria-label={`Remove ${c.code}`}
                          className={`p-2 rounded-lg ${PORTAL_ROLE.btnDanger} disabled:opacity-40 cursor-pointer shrink-0`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 2) Chairman / Admin: Exam Committee Formation (Session + Semester) */}
      {examTab === 'committees' && (user.role === 'chairman' || user.role === 'admin') && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateExamCommittee}
              className={`lg:col-span-5 ${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}
            >
              <div className={`border-b ${PORTAL_ROLE.divider} pb-3`}>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} flex items-center gap-2`}>
                  <Users className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
                  Create Exam Committee
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                  Appoint department faculty for a specific session and semester to arrange exams, calculate results, and forward them for publication.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="ec-session"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Session
                  </label>
                  <select
                    id="ec-session"
                    value={ecSession}
                    onChange={(e) => setEcSession(e.target.value)}
                    className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
                  >
                    {ACADEMIC_SESSIONS.map((sess) => (
                      <option key={sess} value={sess}>
                        {sess}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ec-year"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Year
                  </label>
                  <select
                    id="ec-year"
                    value={ecYear}
                    onChange={(e) => setEcYear(Number(e.target.value))}
                    className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
                  >
                    {ACADEMIC_YEARS.map((yr) => (
                      <option key={yr.value} value={yr.value}>
                        {yr.label} Year
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ec-term"
                    className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                  >
                    Semester
                  </label>
                  <select
                    id="ec-term"
                    value={ecTermSem}
                    onChange={(e) => setEcTermSem(Number(e.target.value))}
                    className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
                  >
                    {YEAR_SEMESTERS.map((sem) => (
                      <option key={sem.value} value={sem.value}>
                        {sem.label} Semester
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="ec-title"
                  className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                >
                  Committee Name (Optional)
                </label>
                <input
                  id="ec-title"
                  type="text"
                  maxLength={180}
                  value={ecTitle}
                  onChange={(e) => setEcTitle(e.target.value)}
                  placeholder={`${user.role === 'chairman' ? user.departmentCode : courseDept} Exam Committee · ${ecSession} · Sem ${computedEcSemester}`}
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                />
              </div>

              <div>
                <label
                  htmlFor="ec-chair"
                  className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}
                >
                  Committee Chair / Convener
                </label>
                <select
                  id="ec-chair"
                  value={ecChairId}
                  onChange={(e) => setEcChairId(e.target.value)}
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                >
                  {scopedDeptFaculty.length === 0 ? (
                    <option value="">No approved department faculty found</option>
                  ) : (
                    scopedDeptFaculty.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.designation || f.role})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <span className={`block font-mono text-[10px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1.5`}>
                  Additional Committee Members
                </span>
                <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {scopedDeptFaculty
                    .filter((f) => f.id !== ecChairId)
                    .map((f) => {
                      const active = ecMemberIds.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleCommitteeMemberId(f.id)}
                          aria-pressed={active}
                          className={`px-3 py-2 text-left rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between ${
                            active ? PORTAL_ROLE.btnPrimary : PORTAL_ROLE.btnNeutral
                          }`}
                        >
                          <span>
                            {active ? '✓ ' : ''}
                            {f.name}
                          </span>
                          <span className={`text-[11px] ${active ? 'opacity-80' : PORTAL_ROLE.secondary}`}>
                            {f.designation || f.role}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                  {ecSession} · Semester {computedEcSemester}/10
                </span>
                <button
                  type="submit"
                  disabled={savingCommittee || !ecChairId}
                  className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 text-xs font-medium rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[38px]`}
                >
                  {savingCommittee ? 'Creating Committee...' : 'Create Exam Committee'}
                </button>
              </div>
            </form>

            <div className={`lg:col-span-7 ${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}>
              <div className={`border-b ${PORTAL_ROLE.divider} pb-3 flex items-center justify-between`}>
                <div>
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                    Examination Committees ({committees.length})
                  </h3>
                  <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                    Appointed committees can arrange examinations and calculate/forward results for their term.
                  </p>
                </div>
              </div>

              {committees.length === 0 ? (
                <p className={`text-sm ${PORTAL_ROLE.secondary}`}>
                  No Exam Committees formed yet. Select a session, semester, and faculty members on the left.
                </p>
              ) : (
                <div className={`divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
                  {committees.map((c) => (
                    <div key={c.id} className={`p-4 space-y-2 ${PORTAL_ROLE.cardSubtle} rounded-none border-0 text-xs`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                            <span className={`font-semibold ${PORTAL_ROLE.heading}`}>
                              {c.departmentCode} · {c.session} · Semester {c.semester}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-semibold ${
                                c.status === 'active' ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeNeutral
                              }`}
                            >
                              {c.status === 'active' ? 'Active' : 'Dissolved'}
                            </span>
                          </div>
                          <p className={`font-medium text-sm ${PORTAL_ROLE.heading} mt-0.5`}>{c.title}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyCommitteeId === c.id}
                            onClick={() => handleToggleCommitteeStatus(c)}
                            className={`px-3 py-1.5 rounded-lg text-xs ${PORTAL_ROLE.btnNeutral} cursor-pointer min-h-[44px] sm:min-h-0`}
                          >
                            {c.status === 'active' ? 'Dissolve' : 'Reactivate'}
                          </button>
                          <button
                            type="button"
                            disabled={busyCommitteeId === c.id}
                            onClick={() => handleDeleteCommittee(c)}
                            aria-label={`Remove ${c.title}`}
                            className={`p-2 rounded-lg ${PORTAL_ROLE.btnDanger} cursor-pointer min-h-[44px] sm:min-h-0 inline-flex items-center justify-center`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {c.members.map((m) => (
                          <span
                            key={m.userId}
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md ${PORTAL_ROLE.card} ${PORTAL_ROLE.body}`}
                          >
                            <span>{m.name}</span>
                            <span
                              className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                                m.committeeRole === 'chair' ? PORTAL_ROLE.badgeWarning : PORTAL_ROLE.badgeNeutral
                              }`}
                            >
                              {m.committeeRole === 'chair' ? 'Chair' : 'Member'}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Chairman / Admin / Exam Committee: Arrange Examination & Publish Exam Circular */}
      {examTab === 'committees' && canArrangeExams && (
        <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}>
          <form onSubmit={handleCreateExamCircular} className="space-y-4">
            <div className={`border-b ${PORTAL_ROLE.divider} pb-3 flex flex-wrap items-start justify-between gap-2`}>
              <div>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} flex items-center gap-2`}>
                  <Calendar className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
                  {user.role === 'teacher'
                    ? 'Exam Committee: Arrange Examination & Publish Circular'
                    : 'Arrange Examination & Publish Exam Circular'}
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
                  Configure examination date, venue, registration fee, deadline, and eligible courses.
                </p>
              </div>
              {user.role === 'teacher' && selectedArrangeCommittee && (
                <span className={`${PORTAL_ROLE.badgeHonor} font-mono text-[11px] font-semibold px-2.5 py-1 rounded-lg`}>
                  {selectedArrangeCommittee.title}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7">
                <label
                  htmlFor="circ-title"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Examination / Circular Title
                </label>
                <input
                  id="circ-title"
                  type="text"
                  required
                  minLength={5}
                  maxLength={180}
                  value={circTitle}
                  onChange={(e) => setCircTitle(e.target.value)}
                  placeholder="e.g. B.Sc. Engineering 3rd Year 1st Semester Final Exam 2026"
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="circ-dept"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Department Name
                </label>
                <select
                  id="circ-dept"
                  value={circDept}
                  disabled={user.role === 'chairman' || isCommitteeOperator}
                  onChange={(e) => {
                    setCircDept(e.target.value);
                    setShowAllDeptCourses(false);
                  }}
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input} disabled:opacity-75`}
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.code}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="circ-session"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Session
                </label>
                <select
                  id="circ-session"
                  value={circSession}
                  disabled={isCommitteeOperator}
                  onChange={(e) => setCircSession(e.target.value)}
                  className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input} tabular-nums disabled:opacity-75`}
                >
                  {ACADEMIC_SESSIONS.map((sess) => (
                    <option key={sess} value={sess}>
                      {sess}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="circ-year"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Year
                </label>
                <select
                  id="circ-year"
                  value={circYear}
                  disabled={isCommitteeOperator}
                  onChange={(e) => setCircYear(Number(e.target.value))}
                  className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input} disabled:opacity-75`}
                >
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr.value} value={yr.value}>
                      {yr.label} Year
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="circ-term-semester"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Semester
                </label>
                <select
                  id="circ-term-semester"
                  value={circTermSem}
                  disabled={isCommitteeOperator}
                  onChange={(e) => setCircTermSem(Number(e.target.value))}
                  className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input} disabled:opacity-75`}
                >
                  {YEAR_SEMESTERS.map((sem) => (
                    <option key={sem.value} value={sem.value}>
                      {sem.label} Semester
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="circ-fee"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Exam Registration Fee (BDT)
                </label>
                <div className="flex items-stretch gap-2">
                  <span className={`inline-flex items-center px-3 py-2 font-mono text-xs font-semibold rounded-lg ${PORTAL_ROLE.badgeTint} select-none shrink-0`}>
                    ৳
                  </span>
                  <input
                    id="circ-fee"
                    type="number"
                    min={100}
                    max={25000}
                    step={50}
                    required
                    value={circFee}
                    onChange={(e) => setCircFee(Number(e.target.value))}
                    className={`w-full min-w-0 px-3 py-2 font-mono text-xs ${PORTAL_ROLE.input} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="circ-deadline"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Form Submission Deadline
                </label>
                <input
                  id="circ-deadline"
                  type="date"
                  required
                  value={circDeadline}
                  onChange={(e) => setCircDeadline(e.target.value)}
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input} tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="circ-start-date"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Exam Commencement Date
                </label>
                <input
                  id="circ-start-date"
                  type="date"
                  value={circExamStartDate}
                  onChange={(e) => setCircExamStartDate(e.target.value)}
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input} tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="circ-venue"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Examination Venue / Hall Room
                </label>
                <input
                  id="circ-venue"
                  type="text"
                  maxLength={140}
                  value={circExamVenue}
                  onChange={(e) => setCircExamVenue(e.target.value)}
                  placeholder="e.g. Academic Building Room 302 & Lab 2"
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                />
              </div>
              <div>
                <label
                  htmlFor="circ-schedule-note"
                  className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
                >
                  Routine / Invigilation Schedule Note
                </label>
                <input
                  id="circ-schedule-note"
                  type="text"
                  maxLength={400}
                  value={circScheduleNote}
                  onChange={(e) => setCircScheduleNote(e.target.value)}
                  placeholder="e.g. Morning shift 10:00 AM - 1:00 PM; admit card mandatory"
                  className={`w-full px-3 py-2 text-xs ${PORTAL_ROLE.input}`}
                />
              </div>
            </div>

            <div className={`pt-2 border-t ${PORTAL_ROLE.divider}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className={`text-xs font-medium ${PORTAL_ROLE.body}`}>
                  Eligible Courses ({circCourseCodes.length}/{Math.min(15, circularVisibleCourses.length)} selected)
                </span>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {circularVisibleCourses.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllVisibleCircularCourses}
                      className={`font-medium ${PORTAL_ROLE.link} cursor-pointer whitespace-nowrap shrink-0`}
                    >
                      Select all
                    </button>
                  )}
                  {circCourseCodes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCircCourseCodes([])}
                      className={`${PORTAL_ROLE.secondary} hover:underline cursor-pointer whitespace-nowrap shrink-0`}
                    >
                      Deselect all
                    </button>
                  )}
                  {deptAllCircularCourses.length > filteredCircularCourses.length && (
                    <button
                      type="button"
                      onClick={() => setShowAllDeptCourses((prev) => !prev)}
                      className={`${PORTAL_ROLE.link} cursor-pointer whitespace-nowrap shrink-0`}
                    >
                      {showAllDeptCourses
                        ? 'Filter by term'
                        : `All ${circDept} (${deptAllCircularCourses.length})`}
                    </button>
                  )}
                </div>
              </div>

              {circularVisibleCourses.length === 0 ? (
                <p className={`text-xs ${PORTAL_ROLE.secondary} py-2`}>
                  No courses matched {circDept} · {circSession} ·{' '}
                  {ACADEMIC_YEARS.find((y) => y.value === circYear)?.label} Year,{' '}
                  {YEAR_SEMESTERS.find((s) => s.value === circTermSem)?.label} Semester. Add courses
                  on the left or view all {circDept} courses.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto overscroll-contain pr-1">
                  {circularVisibleCourses.map((c) => {
                    const active = circCourseCodes.includes(c.code);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCircularCourse(c.code)}
                        aria-pressed={active}
                        className={`flex items-center justify-between gap-2.5 px-3 py-2 text-left rounded-lg transition-colors cursor-pointer ${
                          active ? PORTAL_ROLE.btnPrimary : PORTAL_ROLE.btnNeutral
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] font-bold shrink-0 ${
                              active
                                ? 'bg-[var(--app-accent-ink)] text-[var(--app-accent)] border-[var(--app-accent-ink)]'
                                : 'bg-[var(--app-surface)] border-[var(--app-border-strong)] text-transparent'
                            }`}
                          >
                            ✓
                          </span>
                          <div className="min-w-0">
                            <span className="block font-mono text-xs font-semibold truncate">
                              {c.code}
                            </span>
                            <span
                              className={`block text-[11px] truncate ${
                                active ? 'opacity-80' : PORTAL_ROLE.secondary
                              }`}
                            >
                              {c.title}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`font-mono text-[11px] tabular-nums shrink-0 ${
                            active ? 'opacity-90' : PORTAL_ROLE.secondary
                          }`}
                        >
                          {c.credits} Cr
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className={`flex flex-wrap items-center gap-2 font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                <span>Semester {computedCircSemester}/10</span>
                <span aria-hidden="true">·</span>
                <span>{circCourseCodes.length} course(s)</span>
                <span aria-hidden="true">·</span>
                <span>{selectedCircularCredits} Cr</span>
              </div>
              <button
                type="submit"
                disabled={publishingCircular || circCourseCodes.length === 0}
                className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 text-xs font-medium rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[38px]`}
              >
                {publishingCircular
                  ? 'Arranging Exam...'
                  : user.role === 'teacher'
                  ? 'Arrange Exam & Publish Circular'
                  : 'Publish Exam Circular'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Active Circulars Overview inside Committees Tab */}
      {examTab === 'committees' && canArrangeExams && circulars.length > 0 && (
        <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}>
          <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
            Published Examination Circulars ({circulars.length})
          </h3>
          <div className={`divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden text-sm`}>
            {circulars.map((c) => (
              <div key={c.id} className={`p-3.5 space-y-1 ${PORTAL_ROLE.row}`}>
                <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
                  {c.departmentCode} · Sem {c.semester} ({c.session}) · Deadline {c.deadline} · Fee ৳
                  {c.feeBdt.toLocaleString('en-US')}
                </p>
                <p className={`font-medium ${PORTAL_ROLE.heading}`}>{c.title}</p>
                {(c.examStartDate || c.examVenue) && (
                  <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                    {c.examStartDate ? `Starts ${c.examStartDate}` : ''}
                    {c.examStartDate && c.examVenue ? ' · ' : ''}
                    {c.examVenue || ''}
                  </p>
                )}
                <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} break-words`}>
                  Courses: {c.eligibleCourseCodes.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exam Form Applications, Payment, Admit Card Issuance (Student, Chairman, Admin & Exam Committee) */}
      {((examTab === 'admits' &&
        user.role !== 'teacher') ||
        (examTab === 'committees' && isCommitteeOperator)) &&
        (user.role === 'student' ||
          user.role === 'chairman' ||
          user.role === 'admin' ||
          user.role === 'registrar' ||
          user.role === 'vc' ||
          user.role === 'dean' ||
          myActiveCommittees.length > 0) && (
        <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}>
          <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
            Examination Registrations, Digital Payments &amp; Admit Cards
          </h3>
          {loading ? (
            <PortalRecordsSkeleton rows={3} />
          ) : applications.length === 0 ? (
            <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No examination applications submitted yet.</p>
          ) : (
            <div className={`divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
              {applications.map((app) => (
                <div
                  key={app.id}
                  className={`p-4 space-y-3 ${PORTAL_ROLE.cardSubtle} rounded-none border-0 ${PORTAL_ROLE.row}`}
                >
                  <div className="flex flex-wrap justify-between items-start gap-3 text-sm">
                    <div>
                      <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                        {app.examTitle} ·{' '}
                        <span className={`font-mono text-xs ${PORTAL_ROLE.secondary}`}>{app.formReference}</span>
                      </p>
                      <div className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5`}>
                        <span>
                          {app.studentName} ({app.academicId}) · {app.departmentCode} · Credits{' '}
                          {app.totalCredits} · Fee ৳{app.feeBdt.toLocaleString('en-US')} ·
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            app.paymentStatus === 'Paid' ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                          }`}
                        >
                          {app.paymentStatus}
                        </span>
                        {app.receiptNo ? <span>({app.receiptNo})</span> : null}
                        <span>· Verification:</span>
                        <span className={`font-semibold ${PORTAL_ROLE.heading}`}>
                          {app.verificationStatus}
                        </span>
                      </div>
                      <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} mt-1 break-words`}>
                        Courses: {app.selectedCourseCodes.join(', ')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {user.role === 'student' && app.paymentStatus === 'Pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutTarget({
                              targetType: 'exam_application',
                              targetId: app.id,
                              title: app.examTitle,
                              subtitle: `Form ${app.formReference} · ${app.selectedCourseCodes.length} Course(s) · ${app.totalCredits} Credits`,
                              amountBdt: app.feeBdt,
                            })
                          }
                          className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[38px] tabular-nums`}
                        >
                          <CreditCard className="w-3.5 h-3.5 shrink-0" />
                          Pay Online (৳{app.feeBdt.toLocaleString('en-US')})
                        </button>
                      )}

                      {app.admitCardNo && (
                        <button
                          type="button"
                          onClick={() => openAdmitCardDocument(app)}
                          className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[38px] tabular-nums`}
                        >
                          <Printer className="w-3.5 h-3.5 shrink-0" />
                          View Digital Admit Card ({app.admitCardNo})
                        </button>
                      )}
                    </div>
                  </div>

                  {(user.role === 'chairman' ||
                    user.role === 'admin' ||
                    myActiveCommittees.some(
                      (c) =>
                        c.departmentCode.toUpperCase() === app.departmentCode.toUpperCase() &&
                        c.session === app.session &&
                        c.semester === app.semester
                    )) &&
                    app.paymentStatus === 'Paid' &&
                    app.verificationStatus === 'Pending Chairman Verification' && (
                      <div className={`flex flex-wrap gap-2 pt-2 border-t ${PORTAL_ROLE.divider}`}>
                        <button
                          type="button"
                          onClick={() => handleVerifyExam(app, 'Approved', true)}
                          className={`${PORTAL_ROLE.btnPrimary} px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[38px]`}
                        >
                          Verify Payment &amp; Issue Digital Admit Card
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyExam(app, 'Rejected', false)}
                          className={`${PORTAL_ROLE.btnDanger} px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 min-h-[38px]`}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dedicated Exam Committee Raw Course Grades Scrutiny & Pre-Finalization Dashboard */}
      {examTab === 'raw-grades' && canEnterMarks && (
        <ExamCommitteeGradesDashboard
          user={user}
          departments={departments}
          courses={courses}
          activeCommittees={myActiveCommittees}
          preselectedTermKey={rawGradesTermKey}
          onRefreshExamOverview={refresh}
          onLoadStudentGradesToGradebook={handleLoadRawGradesIntoGradebook}
        />
      )}

      {/* Teacher / Chairman / Admin Interactive Multi-Course Gradebook Builder */}
      {examTab === 'results' && canEnterMarks && (
        <form
          id="gradebook-builder-section"
          onSubmit={handlePublishResult}
          className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-5`}
        >
          <div className={`border-b ${PORTAL_ROLE.divider} pb-4`}>
            <p className="mb-1">
              <span className={`inline-block px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                {user.role === 'teacher'
                  ? 'Step 1 · Teacher Marksheet Preparation'
                  : 'Direct Result Entry & Publication'}
              </span>
            </p>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} mt-0.5`}>
              Interactive Multi-Course Gradebook &amp; SGPA Calculator
            </h3>
            <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
              {user.role === 'teacher'
                ? 'Retrieve a student by Academic ID, choose Year & Semester, and submit marks for Chairman review.'
                : 'Retrieve a student by Academic ID, enter semester marks, and calculate live SGPA & cumulative CGPA.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label
                htmlFor="gradebook-academic-id"
                className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
              >
                Student Academic ID
              </label>
              <div className="flex items-stretch gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <input
                    id="gradebook-academic-id"
                    type="search"
                    enterKeyHint="search"
                    required
                    value={resAcademicId}
                    onChange={(e) => {
                      manualGradebookLockRef.current = null;
                      setResAcademicId(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && resAcademicId.trim().length >= 3) {
                        e.preventDefault();
                        fetchStudentContext(resAcademicId, true);
                      }
                    }}
                    placeholder="e.g. 220101"
                    className={`w-full min-w-0 px-3 pr-8 py-2 text-xs font-mono ${PORTAL_ROLE.input} tabular-nums min-h-[44px] sm:min-h-0`}
                  />
                  {resAcademicId && (
                    <button
                      type="button"
                      onClick={() => {
                        manualGradebookLockRef.current = null;
                        setResAcademicId('');
                      }}
                      aria-label="Clear student academic ID"
                      className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded ${PORTAL_ROLE.secondary} hover:text-[var(--app-heading)] cursor-pointer`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fetchStudentContext(resAcademicId, true)}
                  disabled={studentLookupLoading || resAcademicId.trim().length < 3}
                  className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg ${PORTAL_ROLE.btnOutline} disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px] sm:min-h-0`}
                >
                  <Search className="w-3.5 h-3.5" />
                  {studentLookupLoading ? 'Loading' : 'Retrieve'}
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="gradebook-year"
                className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
              >
                Year
              </label>
              <select
                id="gradebook-year"
                value={resYear}
                onChange={(e) => {
                  manualGradebookLockRef.current = null;
                  setResYear(Number(e.target.value));
                }}
                className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr.value} value={yr.value}>
                    {yr.label} Year
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="gradebook-term-semester"
                className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
              >
                Semester
              </label>
              <select
                id="gradebook-term-semester"
                value={resTermSem}
                onChange={(e) => {
                  manualGradebookLockRef.current = null;
                  setResTermSem(Number(e.target.value));
                }}
                className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
              >
                {YEAR_SEMESTERS.map((sem) => (
                  <option key={sem.value} value={sem.value}>
                    {sem.label} Semester
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="gradebook-promo"
                className={`block text-xs font-medium ${PORTAL_ROLE.body} mb-1`}
              >
                Promotion Policy
              </label>
              <select
                id="gradebook-promo"
                value={resPromoMode}
                onChange={(e) => setResPromoMode(e.target.value as typeof resPromoMode)}
                className={`w-full px-2.5 py-2 text-xs ${PORTAL_ROLE.input}`}
              >
                <option value="auto">Auto Promotion Check (SGPA &gt;= 2.00)</option>
                <option value="manual_promoted">Manual Override — Promoted</option>
                <option value="manual_repeat">Manual Override — Repeat / Probation</option>
              </select>
            </div>
          </div>

          {/* Retrieved Student Basic Information & Previous Semester Record */}
          {studentLookupLoading && (
            <div className={`${PORTAL_ROLE.cardSubtle} px-4 py-3 text-xs font-mono ${PORTAL_ROLE.secondary}`}>
              Retrieving student record for Academic ID {resAcademicId.trim()}...
            </div>
          )}

          {!studentLookupLoading && studentLookupError && (
            <div className={`${PORTAL_ROLE.calloutDanger} px-4 py-3 text-xs`}>
              {studentLookupError}
            </div>
          )}

          {!studentLookupLoading && retrievedStudent && (
            <div className={`${PORTAL_ROLE.cardSubtle} px-4 py-3.5 space-y-2`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-2 text-sm">
                  <span className={`font-semibold ${PORTAL_ROLE.heading}`}>{retrievedStudent.name}</span>
                  <span className={PORTAL_ROLE.secondary} aria-hidden="true">·</span>
                  <span className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${PORTAL_ROLE.badgeTint} tabular-nums`}>
                    ID {retrievedStudent.academicId}
                  </span>
                  <span className={PORTAL_ROLE.secondary} aria-hidden="true">·</span>
                  <span className={`text-xs ${PORTAL_ROLE.body}`}>
                    {departments.find((d) => d.code === retrievedStudent.departmentCode)?.name ??
                      retrievedStudent.departmentCode}{' '}
                    ({retrievedStudent.departmentCode})
                  </span>
                  <span className={PORTAL_ROLE.secondary} aria-hidden="true">·</span>
                  <span className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
                    Session {retrievedStudent.session}
                  </span>
                </div>
                <span className={`font-mono text-xs font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                  Recorded CGPA: {retrievedStudent.cgpa.toFixed(2)}
                </span>
              </div>

              <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
                <span>Current Semester: {retrievedStudent.currentSemester}</span>
                <span aria-hidden="true">·</span>
                <span>Completed Semesters: {retrievedStudent.completedSemesters}</span>
                <span aria-hidden="true">·</span>
                <span>Hall: {retrievedStudent.hallName}</span>
                <span aria-hidden="true">·</span>
                <span>Disciplinary Standing: {retrievedStudent.disciplinaryStatus}</span>
                <span aria-hidden="true">·</span>
                <span className="break-all">Email: {retrievedStudent.email}</span>
              </div>

              <div className={`pt-2 border-t ${PORTAL_ROLE.divider} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                {priorResultsForCgpa.length > 0 ? (
                  <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] ${PORTAL_ROLE.body} tabular-nums`}>
                    <span className={`font-semibold ${PORTAL_ROLE.heading}`}>Previous Semesters:</span>
                    {priorResultsForCgpa.map((r, i) => {
                      const cr = r.courses.reduce((s, c) => s + (Number(c.credits) || 0), 0);
                      return (
                        <span key={r.id}>
                          {i > 0 && <span className={`mr-2 ${PORTAL_ROLE.secondary}`}>·</span>}
                          Sem {r.semester}: {r.sgpa.toFixed(2)} ({cr} Cr)
                        </span>
                      );
                    })}
                    <span className={PORTAL_ROLE.secondary} aria-hidden="true">·</span>
                    <span className={`px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeTint}`}>
                      Prev CGPA {previousStandingStats.cgpa?.toFixed(2)} ({previousStandingStats.credits} Cr)
                    </span>
                  </div>
                ) : (
                  <span className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                    No prior published semester marksheets in gradebook yet (this semester establishes cumulative CGPA).
                  </span>
                )}

                {existingSameSemesterResult && (
                  <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${PORTAL_ROLE.badgeWarning} tabular-nums`}>
                    Note: Semester {computedResSemester} already has a published result (SGPA{' '}
                    {existingSameSemesterResult.sgpa.toFixed(2)}).
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Quick Pick Courses from Catalog */}
          {(deptCourses.length > 0 || matchingGradebookTermCourses.length > 0) && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={`text-xs font-medium ${PORTAL_ROLE.body}`}>
                  Quick-Add From Course Catalog
                  {retrievedStudent ? ` (${retrievedStudent.departmentCode})` : ''}
                </p>
                {matchingGradebookTermCourses.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCourseRows(
                        matchingGradebookTermCourses.map((c, idx) => ({
                          key: `row-${c.id}-${Date.now()}-${idx}`,
                          code: c.code,
                          title: c.title,
                          credits: c.credits,
                          marks: 75,
                        }))
                      )
                    }
                    className={`text-xs font-medium ${PORTAL_ROLE.link} cursor-pointer whitespace-nowrap shrink-0`}
                  >
                    Load Semester {computedResSemester} Courses ({matchingGradebookTermCourses.length})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {deptCourses.map((c) => {
                  const already = courseRows.some(
                    (r) => r.code.toUpperCase() === c.code.toUpperCase()
                  );
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={already}
                      onClick={() => addCatalogCourseRow(c)}
                      className={`px-2.5 py-1 text-xs font-mono rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                        already
                          ? `${PORTAL_ROLE.badgeTint} cursor-default`
                          : PORTAL_ROLE.btnNeutral
                      }`}
                    >
                      {already ? '✓ ' : '+ '}
                      {c.code}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dynamic Multi-Course Table (Desktop) + Stacked Cards (Mobile) */}
          <div className={`hidden md:block rounded-xl border ${PORTAL_ROLE.divider} overflow-x-auto`}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`${PORTAL_ROLE.tableHead} border-b ${PORTAL_ROLE.divider} font-mono text-[11px] uppercase tracking-wider`}>
                  <th className="px-3 py-2.5">Course Code</th>
                  <th className="px-3 py-2.5">Course Title</th>
                  <th className="px-3 py-2.5 w-24">Credits</th>
                  <th className="px-3 py-2.5 w-28">Marks (0–100)</th>
                  <th className="px-3 py-2.5 w-28">Grade · GP</th>
                  <th className="px-3 py-2.5 w-12 text-right">Act</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${PORTAL_ROLE.divider}`}>
                {courseRows.map((row) => {
                  const { letter, gp } = computePustGrade(row.marks);
                  return (
                    <tr key={row.key} className={PORTAL_ROLE.row}>
                      <td className="p-2">
                        <input
                          type="text"
                          required
                          value={row.code}
                          onChange={(e) => updateCourseRow(row.key, { code: e.target.value })}
                          placeholder="CSE-3201"
                          className={`w-full px-2.5 py-1.5 font-mono ${PORTAL_ROLE.input}`}
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          required
                          value={row.title}
                          onChange={(e) => updateCourseRow(row.key, { title: e.target.value })}
                          placeholder="Course Title"
                          className={`w-full px-2.5 py-1.5 ${PORTAL_ROLE.input}`}
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="0.5"
                          min={0.5}
                          max={6}
                          required
                          value={row.credits}
                          onChange={(e) =>
                            updateCourseRow(row.key, { credits: Number(e.target.value) })
                          }
                          className={`w-full px-2.5 py-1.5 font-mono ${PORTAL_ROLE.input} tabular-nums`}
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          required
                          value={row.marks}
                          onChange={(e) =>
                            updateCourseRow(row.key, { marks: Number(e.target.value) })
                          }
                          className={`w-full px-2.5 py-1.5 font-mono ${PORTAL_ROLE.input} tabular-nums`}
                        />
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded ${
                            letter === 'F' ? PORTAL_ROLE.badgeDanger : PORTAL_ROLE.badgeTint
                          }`}
                        >
                          {letter} · {gp.toFixed(2)}
                        </span>
                      </td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => removeCourseRow(row.key)}
                          disabled={courseRows.length <= 1}
                          aria-label="Remove course row"
                          className={`p-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-30 cursor-pointer`}
                        >
                          <Trash2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconDanger}`} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={`md:hidden divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
            {courseRows.map((row) => {
              const { letter, gp } = computePustGrade(row.marks);
              return (
                <div key={row.key} className={`p-3.5 space-y-2.5 ${PORTAL_ROLE.row} text-xs`}>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={row.code}
                      onChange={(e) => updateCourseRow(row.key, { code: e.target.value })}
                      placeholder="CSE-3201"
                      aria-label="Course Code"
                      className={`flex-1 min-w-0 px-2.5 py-2 font-mono ${PORTAL_ROLE.input}`}
                    />
                    <span
                      className={`px-2 py-1 rounded font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        letter === 'F' ? PORTAL_ROLE.badgeDanger : PORTAL_ROLE.badgeTint
                      }`}
                    >
                      {letter} · {gp.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCourseRow(row.key)}
                      disabled={courseRows.length <= 1}
                      aria-label="Remove course row"
                      className={`p-2 rounded-lg ${PORTAL_ROLE.btnNeutral} disabled:opacity-30 cursor-pointer shrink-0`}
                    >
                      <Trash2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconDanger}`} />
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={row.title}
                    onChange={(e) => updateCourseRow(row.key, { title: e.target.value })}
                    placeholder="Course Title"
                    aria-label="Course Title"
                    className={`w-full px-2.5 py-2 ${PORTAL_ROLE.input}`}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className={`block font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Credits
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={0.5}
                        max={6}
                        required
                        value={row.credits}
                        onChange={(e) =>
                          updateCourseRow(row.key, { credits: Number(e.target.value) })
                        }
                        className={`w-full px-2.5 py-2 font-mono ${PORTAL_ROLE.input} tabular-nums`}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className={`block font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Marks (0–100)
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        required
                        value={row.marks}
                        onChange={(e) =>
                          updateCourseRow(row.key, { marks: Number(e.target.value) })
                        }
                        className={`w-full px-2.5 py-2 font-mono ${PORTAL_ROLE.input} tabular-nums`}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Term GPA & Combined CGPA Breakdown */}
          <div className={`${PORTAL_ROLE.cardSubtle} grid grid-cols-1 sm:grid-cols-3 gap-3 px-4 py-3 font-mono tabular-nums`}>
            <div>
              <span className={`block text-[11px] ${PORTAL_ROLE.secondary}`}>
                {ACADEMIC_YEARS.find((y) => y.value === resYear)?.label} Year ·{' '}
                {YEAR_SEMESTERS.find((s) => s.value === resTermSem)?.label} Sem (Sem{' '}
                {computedResSemester})
              </span>
              <span className={`text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                This Semester GPA: {estimatedSgpa.toFixed(2)}{' '}
                <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}>
                  ({totalGradebookCredits} Cr)
                </span>
              </span>
            </div>
            <div>
              <span className={`block text-[11px] ${PORTAL_ROLE.secondary}`}>
                Previous Semesters ({priorResultsForCgpa.length} sem)
              </span>
              <span className={`text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                {previousStandingStats.cgpa !== null
                  ? `${previousStandingStats.cgpa.toFixed(2)} (${previousStandingStats.credits} Cr)`
                  : 'No prior record'}
              </span>
            </div>
            <div>
              <span className={`block text-[11px] ${PORTAL_ROLE.secondary}`}>
                CGPA (With Previous Semesters)
              </span>
              <span className={`text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                {projectedCumulativeCgpa.toFixed(2)}{' '}
                <span className={`text-xs font-normal ${PORTAL_ROLE.secondary}`}>
                  ({projectedCombinedCredits} Total Cr)
                </span>
              </span>
            </div>
          </div>

          {matchingGradebookCommittee && (
            <div className={`${PORTAL_ROLE.calloutTint} px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2`}>
              <span className={`font-medium ${PORTAL_ROLE.heading}`}>
                Active Exam Committee Match: <strong>{matchingGradebookCommittee.title}</strong>
              </span>
              <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                Forward calculated results to Department Chairman or Admin Office below
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={addBlankCourseRow}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg ${PORTAL_ROLE.btnOutline} cursor-pointer whitespace-nowrap shrink-0 min-h-[44px] sm:min-h-0`}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Course Row
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {(user.role === 'teacher' || myActiveCommittees.length > 0) && (
                <>
                  <button
                    type="button"
                    disabled={publishingResult}
                    onClick={(e) => handlePublishResult(e, 'chairman')}
                    className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[40px]`}
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    {publishingResult
                      ? 'Submitting...'
                      : 'Calculate & Forward to Chairman'}
                  </button>
                  {matchingGradebookCommittee && (
                    <button
                      type="button"
                      disabled={publishingResult}
                      onClick={(e) => handlePublishResult(e, 'admin')}
                      className={`${PORTAL_ROLE.btnOutline} inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[40px]`}
                    >
                      <Send className="w-3.5 h-3.5 shrink-0" />
                      Forward to Admin Office
                    </button>
                  )}
                </>
              )}
              {(user.role === 'chairman' || user.role === 'admin') && (
                <>
                  {user.role === 'chairman' && (
                    <button
                      type="button"
                      disabled={publishingResult}
                      onClick={(e) => handlePublishResult(e, 'admin')}
                      className={`${PORTAL_ROLE.btnOutline} inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[40px]`}
                    >
                      <Send className="w-3.5 h-3.5 shrink-0" />
                      Forward to Admin Office
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={publishingResult}
                    className={`${PORTAL_ROLE.btnPrimary} px-5 py-2.5 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[40px]`}
                  >
                    {publishingResult ? 'Saving Result...' : 'Calculate SGPA & Publish Result'}
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Pending Verification & Forwarding Queue */}
      {examTab === 'results' &&
        pendingResults.length > 0 &&
        (user.role === 'teacher' ||
          user.role === 'chairman' ||
          user.role === 'admin' ||
          myActiveCommittees.length > 0) && (
          <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}>
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b ${PORTAL_ROLE.divider} pb-3`}>
              <div>
                <p className="mb-1">
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-semibold uppercase tracking-wider ${PORTAL_ROLE.badgeWarning}`}>
                    <Clock className="w-3.5 h-3.5" />
                    Calculated Results Awaiting Publish / Forwarding ({pendingResults.length})
                  </span>
                </p>
                <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} mt-0.5`}>
                  Result Approval &amp; Forwarding Queue (Chairman &amp; Admin Office)
                </h3>
              </div>
            </div>

            <div className={`divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
              {pendingResults.map((r, idx) => {
                const isAdminPending = r.status === 'pending_admin';
                const isMemberForResult = myActiveCommittees.some(
                  (c) =>
                    c.departmentCode.toUpperCase() === r.departmentCode.toUpperCase() &&
                    c.session === r.session &&
                    c.semester === r.semester
                );
                const canChairmanPublish = user.role === 'chairman' && !isAdminPending;
                const canAdminPublish = user.role === 'admin';
                const canForwardToAdmin =
                  !isAdminPending &&
                  (user.role === 'chairman' || user.role === 'admin' || isMemberForResult);
                const canForwardToChairman =
                  isAdminPending && (user.role === 'admin' || isMemberForResult);

                return (
                  <div
                    key={pendingResultKeys[idx] || `${r.id}-${r.academicId}-${r.semester}-${idx}`}
                    className={`p-4 space-y-3 text-sm rounded-none border-y-0 border-r-0 ${
                      isAdminPending ? PORTAL_ROLE.calloutHonor : PORTAL_ROLE.calloutWarning
                    }`}
                  >
                    <div className="flex flex-wrap justify-between items-start gap-2">
                      <div>
                        <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                          {r.studentName} ({r.academicId}) · Semester {r.semester} ({r.session})
                        </p>
                        <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} mt-1 flex flex-wrap items-center gap-1.5`}>
                          <span>Prepared by {r.enteredBy} · Provisional SGPA</span>
                          <span className={`px-1.5 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeTint} tabular-nums`}>
                            {r.sgpa.toFixed(2)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${
                              isAdminPending ? PORTAL_ROLE.badgeHonor : PORTAL_ROLE.badgeWarning
                            }`}
                          >
                            {isAdminPending
                              ? 'Forwarded to Admin Office'
                              : 'Pending Chairman Publish / Forward'}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(canChairmanPublish || canAdminPublish) && (
                          <>
                            <select
                              value={pendingPromoModes[r.id] || 'auto'}
                              onChange={(e) =>
                                setPendingPromoModes((prev) => ({
                                  ...prev,
                                  [r.id]: e.target.value as 'auto' | 'manual_promoted' | 'manual_repeat',
                                }))
                              }
                              className={`px-2.5 py-1.5 text-xs ${PORTAL_ROLE.input}`}
                            >
                              <option value="auto">Auto Promotion</option>
                              <option value="manual_promoted">Override: Promoted</option>
                              <option value="manual_repeat">Override: Repeat</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleApprovePendingResult(r)}
                              className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[38px]`}
                            >
                              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                              Verify &amp; Publish Result
                            </button>
                          </>
                        )}

                        {canForwardToAdmin && (
                          <button
                            type="button"
                            onClick={() => handleForwardResult(r, 'admin')}
                            className={`${PORTAL_ROLE.btnOutline} inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[38px]`}
                          >
                            <Send className="w-3.5 h-3.5 shrink-0" />
                            Forward to Admin Office
                          </button>
                        )}

                        {canForwardToChairman && (
                          <button
                            type="button"
                            onClick={() => handleForwardResult(r, 'chairman')}
                            className={`${PORTAL_ROLE.btnOutline} inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[38px]`}
                          >
                            <Send className="w-3.5 h-3.5 shrink-0" />
                            Forward to Chairman
                          </button>
                        )}
                      </div>
                    </div>
                    <div className={`flex flex-wrap gap-2 font-mono text-xs ${PORTAL_ROLE.body}`}>
                      {r.courses.map((c, cIdx) => (
                        <span
                          key={`${c.code}-${cIdx}`}
                          className={`${PORTAL_ROLE.cardSubtle} px-2 py-1 rounded-md tabular-nums`}
                        >
                          {c.code}: {c.marks} ({c.letterGrade}, {c.gradePoint.toFixed(2)})
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      {/* Published Results Ledger */}
      {examTab === 'results' && (
      <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-4`}>
        <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
          Published Semester Results &amp; Promotion Standing
        </h3>
        {loading ? (
          <PortalRecordsSkeleton rows={2} />
        ) : publishedResults.length === 0 ? (
          <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No semester results published yet.</p>
        ) : (
          <div className={`divide-y ${PORTAL_ROLE.divider} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
            {publishedResults.map((r, idx) => (
              <div
                key={publishedResultKeys[idx] || `${r.id}-${r.academicId}-${r.semester}-${idx}`}
                className={`${PORTAL_ROLE.cardSubtle} rounded-none border-0 ${PORTAL_ROLE.row} p-4 space-y-2.5 text-sm`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                      {r.studentName} ({r.academicId}) · Semester {r.semester} ({r.session})
                    </p>
                    <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} mt-0.5 tabular-nums`}>
                      Prepared by {r.enteredBy}
                      {r.reviewedBy ? ` · Verified by ${r.reviewedBy}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${PORTAL_ROLE.badgeTint} tabular-nums`}>
                      SGPA {r.sgpa.toFixed(2)} · {r.promotionStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => openGradeSheetDocument(r)}
                      className={`${PORTAL_ROLE.btnOutline} inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[38px]`}
                    >
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                      View Official Grade Sheet
                    </button>
                  </div>
                </div>
                <div className={`flex flex-wrap gap-2.5 font-mono text-xs ${PORTAL_ROLE.secondary}`}>
                  {r.courses.map((c, cIdx) => (
                    <span
                      key={`${c.code}-${cIdx}`}
                      className={`${PORTAL_ROLE.card} px-2 py-1 rounded-md tabular-nums`}
                    >
                      {c.code}: {c.marks} ({c.letterGrade}, {c.gradePoint.toFixed(2)})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
        </motion.div>
      </AnimatePresence>

      {/* Unified Digital Payment Checkout Modal */}
      <DigitalCheckoutModal
        target={checkoutTarget}
        gateways={gateways}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={async (receipt, updatedTarget, meta) => {
          const updatedApp = updatedTarget as ExamApplicationRecord | undefined;
          if (meta?.autoIssued || updatedApp?.verificationStatus === 'Approved') {
            setFeedback(
              `Exam fee settled (${receipt.receiptNo} via ${receipt.gatewayName}). Admit Card ${
                updatedApp?.admitCardNo || ''
              } auto-issued.`
            );
          } else if (meta?.holdReason) {
            setFeedback(
              `Exam fee settled (${receipt.receiptNo} via ${receipt.gatewayName}). Auto-admit held: ${meta.holdReason}`
            );
          } else {
            setFeedback(
              `Exam fee settled cleanly (${receipt.receiptNo} via ${receipt.gatewayName}). Awaiting Chairman Admit Card verification.`
            );
          }
          await refresh();
        }}
      />

      {/* Unified Verified Digital Document Viewer (Admit Card / Official Grade Sheet) */}
      <DigitalDocumentModal
        doc={activeDoc}
        onClose={() => setActiveDoc(null)}
        onOpenVerify={(code) => navigateTo(`/verify?code=${encodeURIComponent(code)}`)}
      />
    </div>
  );
}
