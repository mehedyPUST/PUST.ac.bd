'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  GraduationCap,
  Lock,
  Receipt,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import {
  PUST_WEEK_DAYS,
  REFERENCE_GPA_PROGRESSION,
  buildHistoricalGpaSeries,
  buildStudentClassSchedules,
  buildStudentCourseHistory,
  buildStudentFeeSummary,
  summarizeStudentResults,
} from '../../lib/studentDashboard';
import type {
  ClassScheduleDay,
  PaymentReceiptRecord,
} from '../../types/pust';
import { usePust } from '../PustContext';
import { PortalRecordsSkeleton } from '../PustSkeletons';
import { ScrollableFilterBar } from '../ScrollableFilterBar';
import { StudentGpaChart } from './StudentGpaChart';
import type { PortalTab } from './portalMeta';
import { PORTAL_ROLE } from './portalTheme';

interface StudentDashboardSectionProps {
  onSelectTab?: (tab: PortalTab) => void;
  onOpenReceipt?: (receipt: PaymentReceiptRecord) => void;
  onFocusSignIn?: () => void;
}

type DayFilter = 'ALL' | ClassScheduleDay;
type FeeFilter = 'all' | 'due' | 'settled';
type CourseHistoryFilter = 'all' | 'enrolled' | 'completed';

export function StudentDashboardSection({
  onSelectTab,
  onOpenReceipt,
  onFocusSignIn,
}: StudentDashboardSectionProps) {
  const {
    user,
    profile,
    departments,
    studentProfile,
    studentExamResults,
    studentCourses,
    studentClassSchedules,
    studentExamApplications,
    studentHallDues,
    studentCertificateApps,
    studentPaymentReceipts,
    studentFeeConfig,
    studentHallClearanceBlocked,
    loadingStudentDashboard,
    studentDashboardError,
    loadStudentDashboard,
  } = usePust();

  const isStudent = user?.role === 'student';

  // Interactive Filters
  const [selectedSemester, setSelectedSemester] = useState<'all' | number>('all');
  const [dayFilter, setDayFilter] = useState<DayFilter>('ALL');
  const [feeFilter, setFeeFilter] = useState<FeeFilter>('all');
  const [courseHistoryFilter, setCourseHistoryFilter] = useState<CourseHistoryFilter>('all');
  const [previewDeptCode, setPreviewDeptCode] = useState<string>(
    () => departments[0]?.code || 'CSE'
  );

  const activePreviewDeptCode = useMemo(() => {
    if (isStudent && user?.departmentCode) return user.departmentCode;
    if (departments.some((d) => d.code === previewDeptCode)) return previewDeptCode;
    return departments[0]?.code || 'CSE';
  }, [isStudent, user?.departmentCode, departments, previewDeptCode]);

  const effectiveSchedules = useMemo(() => {
    if (isStudent) return studentClassSchedules;
    return buildStudentClassSchedules({
      courses: studentCourses,
      departments,
      departmentCode: activePreviewDeptCode,
    });
  }, [isStudent, studentClassSchedules, studentCourses, departments, activePreviewDeptCode]);

  const filteredSchedules = useMemo(() => {
    if (dayFilter === 'ALL') return effectiveSchedules;
    return effectiveSchedules.filter((slot) => slot.day === dayFilter);
  }, [effectiveSchedules, dayFilter]);

  const resultsSummary = useMemo(
    () => summarizeStudentResults(studentExamResults, studentProfile),
    [studentExamResults, studentProfile]
  );

  const historicalGpaSeries = useMemo(
    () => buildHistoricalGpaSeries(studentExamResults),
    [studentExamResults]
  );

  const visibleResults = useMemo(() => {
    if (selectedSemester === 'all') return resultsSummary.sortedResults;
    return resultsSummary.sortedResults.filter((r) => r.semester === selectedSemester);
  }, [resultsSummary.sortedResults, selectedSemester]);

  const feeSummary = useMemo(
    () =>
      buildStudentFeeSummary({
        hallDues: studentHallDues,
        examApplications: studentExamApplications,
        certificateApps: studentCertificateApps,
        paymentReceipts: studentPaymentReceipts,
        hallClearanceBlocked: studentHallClearanceBlocked,
      }),
    [
      studentHallDues,
      studentExamApplications,
      studentCertificateApps,
      studentPaymentReceipts,
      studentHallClearanceBlocked,
    ]
  );

  const filteredFeeItems = useMemo(() => {
    if (feeFilter === 'all') return feeSummary.items;
    if (feeFilter === 'due') {
      return feeSummary.items.filter(
        (item) => item.status === 'due' || item.status === 'submitted'
      );
    }
    return feeSummary.items.filter((item) => item.status === 'settled');
  }, [feeSummary.items, feeFilter]);

  const upcomingAcademicEvents = useMemo(
    () => (profile?.academicExtras?.academicCalendar ?? []).slice(0, 4),
    [profile?.academicExtras?.academicCalendar]
  );

  const gradingScale = useMemo(
    () => profile?.governanceContent?.gradingScale ?? [],
    [profile?.governanceContent?.gradingScale]
  );

  const uniqueScheduleCourses = useMemo(
    () => new Set(effectiveSchedules.map((s) => s.courseCode)).size,
    [effectiveSchedules]
  );

  const isReferenceTimetable =
    effectiveSchedules.length > 0 && Boolean(effectiveSchedules[0]?.isReferenceSlot);

  const courseHistory = useMemo(
    () =>
      buildStudentCourseHistory({
        results: studentExamResults,
        courses: studentCourses,
        examApplications: studentExamApplications,
        departments,
        studentProfile,
        departmentCode: activePreviewDeptCode,
      }),
    [
      studentExamResults,
      studentCourses,
      studentExamApplications,
      departments,
      studentProfile,
      activePreviewDeptCode,
    ]
  );

  const previewCurriculumCourses = useMemo(() => {
    const seen = new Set<string>();
    return effectiveSchedules
      .filter((slot) => {
        if (seen.has(slot.courseCode)) return false;
        seen.add(slot.courseCode);
        return true;
      })
      .map((slot) => ({
        code: slot.courseCode,
        title: slot.courseTitle,
        credits: slot.credits,
        semester: slot.semester,
        sessionType: slot.sessionType,
        instructor: slot.instructor,
      }));
  }, [effectiveSchedules]);

  const defaultExamFeeBdt = studentFeeConfig?.defaultExamFeeBdt ?? 650;
  const certificateFeeBdt = studentFeeConfig?.certificateFeeBdt ?? 500;

  if (
    isStudent &&
    loadingStudentDashboard &&
    !studentProfile &&
    studentExamResults.length === 0 &&
    studentHallDues.length === 0
  ) {
    return (
      <section aria-label="Student Dashboard" className="space-y-4">
        <PortalRecordsSkeleton rows={4} />
      </section>
    );
  }

  return (
    <section
      id="student-dashboard-section"
      aria-labelledby="student-dashboard-heading"
      className="space-y-3"
    >
      {/* Top Overview Bar */}
      <div className={`${PORTAL_ROLE.card} rounded-xl p-4 sm:p-6 space-y-5`}>
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b ${PORTAL_ROLE.dividerSubtle} pb-4`}
        >
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-semibold text-[var(--app-accent-text)]">
              {isStudent
                ? 'Student Academic & Fee Workspace'
                : 'Student Dashboard Preview · Academic & Fee Overview'}
            </p>
            <h2
              id="student-dashboard-heading"
              className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading} leading-tight text-left`}
            >
              Student Dashboard
            </h2>
            {isStudent && user ? (
              <p className={`text-xs ${PORTAL_ROLE.secondary} font-mono tabular-nums text-left break-words`}>
                {user.name} · ID {user.academicId} · {user.departmentCode}
                {studentProfile?.currentSemester
                  ? ` · Semester ${studentProfile.currentSemester}`
                  : ''}
                {user.session ? ` · Session ${user.session}` : ''}
              </p>
            ) : (
              <p className={`text-xs sm:text-sm ${PORTAL_ROLE.body}`}>
                Explore Academic Progress, weekly Sun–Thu Schedules, and university Finance details. Sign in above to load your personal GPA history, course grades, and fee ledger.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isStudent ? (
              <button
                type="button"
                onClick={() => void loadStudentDashboard()}
                disabled={loadingStudentDashboard}
                className={`min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg ${PORTAL_ROLE.btnOutline} text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    loadingStudentDashboard ? 'animate-spin' : ''
                  }`}
                />
                <span>{loadingStudentDashboard ? 'Syncing...' : 'Refresh Records'}</span>
              </button>
            ) : (
              onFocusSignIn && (
                <button
                  type="button"
                  onClick={onFocusSignIn}
                  className={`min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg ${PORTAL_ROLE.btnPrimary} text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Sign In to Personal Records</span>
                </button>
              )
            )}
          </div>
        </div>

        {studentDashboardError && (
          <div
            role="alert"
            className={`rounded-lg ${PORTAL_ROLE.calloutDanger} px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs`}
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{studentDashboardError}</span>
            </span>
            <button
              type="button"
              onClick={() => void loadStudentDashboard()}
              className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
            >
              Retry
            </button>
          </div>
        )}

        {/* 4-Column Summary Strip (2x2 Bento Grid on Mobile) */}
        {isStudent ? (
          <div
            className={`grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--color-border-default)] rounded-lg border border-[var(--color-border-default)] overflow-hidden`}
          >
            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Cumulative CGPA
              </p>
              <p className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                {resultsSummary.cumulativeCgpa > 0
                  ? resultsSummary.cumulativeCgpa.toFixed(2)
                  : 'N/A'}
                <span className={`text-xs font-mono ${PORTAL_ROLE.secondary} font-normal`}> / 4.00</span>
              </p>
              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                {resultsSummary.completedSemesters} sem completed ·{' '}
                {resultsSummary.latestResult
                  ? `Latest SGPA ${resultsSummary.latestResult.sgpa.toFixed(2)}`
                  : 'Awaiting published term'}
              </p>
            </div>

            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Weekly Schedule
              </p>
              <p className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                {effectiveSchedules.length}{' '}
                <span className={`text-xs font-sans font-normal ${PORTAL_ROLE.secondary}`}>sessions / wk</span>
              </p>
              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                {uniqueScheduleCourses} courses · Sun–Thu
              </p>
            </div>

            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Fee Balance Due
              </p>
              <p className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                BDT {feeSummary.totalOutstandingBdt.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] flex items-center gap-1.5 font-medium">
                {feeSummary.totalOutstandingBdt > 0 ? (
                  <>
                    <AlertCircle className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning} shrink-0`} />
                    <span className={`${PORTAL_ROLE.body} tabular-nums`}>
                      {feeSummary.pendingCount} pending item(s)
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                    <span className={PORTAL_ROLE.body}>All university dues cleared</span>
                  </>
                )}
              </p>
            </div>

            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Settled Fees
              </p>
              <p className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                BDT {feeSummary.totalSettledBdt.toLocaleString('en-US')}
              </p>
              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                {studentPaymentReceipts.length} verified receipt(s) ·{' '}
                {studentProfile?.hallName || user?.hallAffiliation || 'Hall'}
              </p>
            </div>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--color-border-default)] rounded-lg border border-[var(--color-border-default)] overflow-hidden"
          >
            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Grading Standard
              </p>
              <p className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                4.00 <span className={`text-xs font-sans font-normal ${PORTAL_ROLE.secondary}`}>CGPA scale</span>
              </p>
              <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                PUST Academic Ordinance · OBE
              </p>
            </div>

            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Academic Week
              </p>
              <p className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading}`}>Sun – Thu</p>
              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                09:00 – 17:00 · {departments.length} departments
              </p>
            </div>

            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Exam &amp; Cert Fees
              </p>
              <p className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading} tabular-nums`}>
                BDT {defaultExamFeeBdt} / {certificateFeeBdt}
              </p>
              <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                Exam form · Provisional certificate
              </p>
            </div>

            <div className="bg-[var(--color-surface-subtle)] p-3 sm:p-4 space-y-1">
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                Personal Records
              </p>
              <p className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} flex items-center gap-1.5 pt-1`}>
                <Lock className={`w-4 h-4 ${PORTAL_ROLE.iconWarning} shrink-0`} />
                <span>Sign In Required</span>
              </p>
              <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                Protects grades, admit &amp; fee receipts
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Responsive Grid Layout: Academic Progress + Finance (Row 1), Schedule (Row 2) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        {/* Card 1: Academic Progress */}
        <article
          aria-labelledby="card-academic-progress"
          className={`xl:col-span-7 ${PORTAL_ROLE.card} rounded-xl overflow-hidden`}
        >
          <div
            className={`px-4 sm:px-6 py-3.5 sm:py-4 ${PORTAL_ROLE.cardSubtle} border-x-0 border-t-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-accent-text)] flex items-center justify-center shrink-0">
                <GraduationCap className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="card-academic-progress"
                  className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} leading-snug`}
                >
                  Academic Progress
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  {isStudent
                    ? 'Historical semester GPA chart, course marks, and promotion standing'
                    : 'Sample GPA trajectory and official PUST Outcome-Based grading scale'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
              {isStudent && resultsSummary.sortedResults.length > 1 && (
                <ScrollableFilterBar
                  variant="tray"
                  role="group"
                  aria-label="Filter GPA chart by semester"
                  className={`p-1 rounded-lg ${PORTAL_ROLE.tabBar} max-w-full`}
                  trackClassName="gap-1"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSemester('all')}
                    className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedSemester === 'all' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                    }`}
                  >
                    All Terms
                  </button>
                  {historicalGpaSeries.map((point, idx) => (
                    <button
                      key={`${point.semester}-${idx}`}
                      type="button"
                      onClick={() => setSelectedSemester(point.semester)}
                      className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-md font-mono text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        selectedSemester === point.semester ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                      }`}
                    >
                      {point.label}
                    </button>
                  ))}
                </ScrollableFilterBar>
              )}

              {isStudent && onSelectTab && (
                <button
                  type="button"
                  onClick={() => onSelectTab('exams')}
                  className={`min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg ${PORTAL_ROLE.btnOutline} text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  <FileCheck2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconHonor}`} />
                  <span>Transcript</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {isStudent ? (
              <>
                {historicalGpaSeries.length > 0 && (
                  <StudentGpaChart
                    data={historicalGpaSeries}
                    cumulativeCgpa={resultsSummary.cumulativeCgpa}
                    selectedSemester={selectedSemester}
                    onSelectSemester={setSelectedSemester}
                  />
                )}

                {visibleResults.length > 0 ? (
                  <div className="space-y-4">
                    {visibleResults.map((result) => {
                      const termCredits = result.courses.reduce((sum, c) => sum + c.credits, 0);
                      const isProbation = result.promotionStatus
                        .toLowerCase()
                        .includes('probation');
                      return (
                        <div
                          key={result.id}
                          className={`rounded-lg ${PORTAL_ROLE.card} overflow-hidden`}
                        >
                          <div
                            className={`px-4 py-3 ${PORTAL_ROLE.cardSubtle} border-x-0 border-t-0 flex flex-wrap items-center justify-between gap-3`}
                          >
                            <div className="space-y-0.5">
                              <p className={`text-sm font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                                Semester {result.semester} · {result.departmentCode} ({result.session})
                              </p>
                              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                {result.courses.length} courses · {termCredits.toFixed(1)} credits ·
                                Published {result.publishedAt}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-4 text-xs">
                              <div className="text-right">
                                <span
                                  className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary} block`}
                                >
                                  Term SGPA
                                </span>
                                <span className={`font-mono text-base font-bold ${PORTAL_ROLE.heading} tabular-nums`}>
                                  {result.sgpa.toFixed(2)}
                                </span>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold ${
                                  isProbation ? PORTAL_ROLE.badgeWarning : PORTAL_ROLE.badgeTint
                                }`}
                              >
                                {isProbation ? (
                                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                                )}
                                <span>{result.promotionStatus}</span>
                              </span>
                            </div>
                          </div>

                          <div className={`md:hidden divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                            {result.courses.map((course, cIdx) => (
                              <div key={`m-${result.id}-${course.code}-${cIdx}`} className="p-3.5 space-y-1 text-xs">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <span className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                                      {course.code}
                                    </span>
                                    <p className={`${PORTAL_ROLE.body} font-medium leading-snug`}>{course.title}</p>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className={`font-mono font-bold ${PORTAL_ROLE.heading}`}>
                                      {course.letterGrade}
                                    </span>
                                    <span className={`block font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                      GP {course.gradePoint.toFixed(2)}
                                    </span>
                                  </div>
                                </div>
                                <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                  {course.credits.toFixed(1)} cr · Marks {course.marks}
                                </p>
                              </div>
                            ))}
                          </div>

                          <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.tableHead}`}>
                                  <th className="py-2.5 px-4 font-semibold">Code</th>
                                  <th className="py-2.5 px-4 font-semibold">Course Title</th>
                                  <th className="py-2.5 px-4 font-semibold text-right">Cr</th>
                                  <th className="py-2.5 px-4 font-semibold text-right">Marks</th>
                                  <th className="py-2.5 px-4 font-semibold text-right">Grade</th>
                                  <th className="py-2.5 px-4 font-semibold text-right">GP</th>
                                </tr>
                              </thead>
                              <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                                {result.courses.map((course, cIdx) => (
                                  <tr key={`${result.id}-${course.code}-${cIdx}`} className={PORTAL_ROLE.row}>
                                    <td
                                      className={`py-2.5 px-4 font-mono font-semibold ${PORTAL_ROLE.heading} whitespace-nowrap tabular-nums`}
                                    >
                                      {course.code}
                                    </td>
                                    <td className={`py-2.5 px-4 ${PORTAL_ROLE.body}`}>{course.title}</td>
                                    <td
                                      className={`py-2.5 px-4 font-mono text-right ${PORTAL_ROLE.body} tabular-nums`}
                                    >
                                      {course.credits.toFixed(1)}
                                    </td>
                                    <td
                                      className={`py-2.5 px-4 font-mono text-right ${PORTAL_ROLE.body} tabular-nums`}
                                    >
                                      {course.marks}
                                    </td>
                                    <td
                                      className={`py-2.5 px-4 font-mono text-right font-semibold ${PORTAL_ROLE.heading}`}
                                    >
                                      {course.letterGrade}
                                    </td>
                                    <td
                                      className={`py-2.5 px-4 font-mono text-right font-semibold ${PORTAL_ROLE.heading} tabular-nums`}
                                    >
                                      {course.gradePoint.toFixed(2)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    className={`rounded-lg ${PORTAL_ROLE.cardSubtle} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
                  >
                    <div className="space-y-1">
                      <p className={`text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                        No published semester results yet
                      </p>
                      <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                        Published course grades for student ID {user?.academicId} will appear here once finalized by the Exam Committee.
                      </p>
                    </div>
                    {onSelectTab && (
                      <button
                        type="button"
                        onClick={() => onSelectTab('exams')}
                        className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg ${PORTAL_ROLE.btnPrimary} text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
                      >
                        <span>Open Exams &amp; Results</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <StudentGpaChart
                  data={REFERENCE_GPA_PROGRESSION}
                  cumulativeCgpa={3.75}
                  isPreview
                />

                {gradingScale.length > 0 && (
                  <div className={`rounded-lg ${PORTAL_ROLE.card} overflow-hidden`}>
                    <div className={`md:hidden divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                      {gradingScale.slice(0, 6).map((row, idx) => (
                        <div key={`m-${row.letter}-${idx}`} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className={`font-mono ${PORTAL_ROLE.body} tabular-nums`}>{row.range}</p>
                            <p className={`${PORTAL_ROLE.secondary} truncate`}>{row.remarks}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className={`font-mono font-semibold ${PORTAL_ROLE.heading}`}>{row.letter}</span>
                            <span className={`block font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                              GP {row.gp}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.tableHead}`}>
                            <th className="py-2.5 px-4 font-semibold">Numerical Range</th>
                            <th className="py-2.5 px-4 font-semibold">Letter Grade</th>
                            <th className="py-2.5 px-4 font-semibold">Grade Point</th>
                            <th className="py-2.5 px-4 font-semibold">Standing</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                          {gradingScale.slice(0, 6).map((row, idx) => (
                            <tr key={`${row.letter}-${idx}`} className={PORTAL_ROLE.row}>
                              <td className={`py-2 px-4 font-mono ${PORTAL_ROLE.body} tabular-nums`}>
                                {row.range}
                              </td>
                              <td className={`py-2 px-4 font-mono font-semibold ${PORTAL_ROLE.heading}`}>
                                {row.letter}
                              </td>
                              <td
                                className={`py-2 px-4 font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums`}
                              >
                                {row.gp}
                              </td>
                              <td className={`py-2 px-4 ${PORTAL_ROLE.secondary}`}>{row.remarks}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div
                  className={`rounded-lg ${PORTAL_ROLE.cardSubtle} px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs`}
                >
                  <span className={`${PORTAL_ROLE.body} flex items-center gap-2`}>
                    <Lock className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning} shrink-0`} />
                    <span>
                      Sign in with a student account to plot your semester GPA chart and course marks.
                    </span>
                  </span>
                  {onFocusSignIn && (
                    <button
                      type="button"
                      onClick={onFocusSignIn}
                      className={`min-h-[44px] sm:min-h-0 inline-flex items-center font-semibold ${PORTAL_ROLE.link} whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      Sign In Above →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Card 2: Finance */}
        <article
          aria-labelledby="card-student-finance"
          className={`xl:col-span-5 ${PORTAL_ROLE.card} rounded-xl overflow-hidden`}
        >
          <div
            className={`px-4 sm:px-6 py-3.5 sm:py-4 ${PORTAL_ROLE.cardSubtle} border-x-0 border-t-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-accent-text)] flex items-center justify-center shrink-0">
                <Wallet className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="card-student-finance"
                  className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} leading-snug`}
                >
                  Finance
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  {isStudent
                    ? 'Hall dues, exam form fees, certificates & verified receipts'
                    : 'Examination, certificate & payment gateway schedule'}
                </p>
              </div>
            </div>

            {isStudent && (
              <div className={`flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar} shrink-0 self-start sm:self-auto max-w-full`}>
                {(
                  [
                    { id: 'all', label: `All (${feeSummary.items.length})` },
                    { id: 'due', label: `Due (${feeSummary.pendingCount})` },
                    { id: 'settled', label: `Paid (${feeSummary.settledCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFeeFilter(tab.id)}
                    className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      feeFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            {isStudent ? (
              <>
                {/* Compact Balance Breakdown */}
                <div
                  className={`grid grid-cols-1 min-[360px]:grid-cols-2 divide-y min-[360px]:divide-y-0 min-[360px]:divide-x ${PORTAL_ROLE.dividerSubtle} rounded-lg ${PORTAL_ROLE.cardSubtle}`}
                >
                  <div className="p-3.5 space-y-0.5">
                    <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                      Outstanding Due
                    </p>
                    <p className={`font-mono text-base font-bold ${PORTAL_ROLE.heading} tabular-nums`}>
                      BDT {feeSummary.totalOutstandingBdt.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                      Settled Total
                    </p>
                    <p className={`font-mono text-base font-bold ${PORTAL_ROLE.heading} tabular-nums`}>
                      BDT {feeSummary.totalSettledBdt.toLocaleString('en-US')}
                    </p>
                  </div>
                </div>

                {feeSummary.hallClearanceBlocked && (
                  <div
                    role="status"
                    className={`rounded-lg ${PORTAL_ROLE.calloutWarning} p-3.5 space-y-2.5 text-xs`}
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className={`w-4 h-4 ${PORTAL_ROLE.iconWarning} shrink-0 mt-0.5`} />
                      <span>
                        Unpaid hall dues temporarily block new semester exam form submissions.
                      </span>
                    </div>
                    {onSelectTab && (
                      <button
                        type="button"
                        onClick={() => onSelectTab('halls')}
                        className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Open Hall Desk</span>
                      </button>
                    )}
                  </div>
                )}

                {filteredFeeItems.length > 0 ? (
                  <div className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-lg ${PORTAL_ROLE.card} overflow-hidden`}>
                    {filteredFeeItems.map((item) => {
                      const isDue = item.status === 'due';
                      const isSubmitted = item.status === 'submitted';

                      return (
                        <div key={item.id} className={`p-4 space-y-3 ${PORTAL_ROLE.row}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5">
                              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums truncate`}>
                                {item.category}
                                {item.referenceNo ? ` · ${item.referenceNo}` : ''}
                              </p>
                              <p className={`text-sm font-semibold ${PORTAL_ROLE.heading} leading-snug`}>
                                {item.title}
                              </p>
                              <p className={`text-xs ${PORTAL_ROLE.secondary}`}>{item.subtitle}</p>
                            </div>
                            <p className={`font-mono text-sm font-bold ${PORTAL_ROLE.heading} tabular-nums whitespace-nowrap shrink-0`}>
                              BDT {item.amountBdt.toLocaleString('en-US')}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold ${
                                isDue
                                  ? PORTAL_ROLE.badgeUrgent
                                  : isSubmitted
                                    ? PORTAL_ROLE.badgeWarning
                                    : PORTAL_ROLE.badgeTint
                              }`}
                            >
                              {isDue ? (
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              ) : isSubmitted ? (
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                              )}
                              <span>{item.statusLabel}</span>
                            </span>

                            <div className="flex items-center gap-2 shrink-0">
                              {item.receipt && onOpenReceipt && (
                                <button
                                  type="button"
                                  onClick={() => onOpenReceipt(item.receipt!)}
                                  className={`min-h-[44px] sm:min-h-0 sm:h-7 inline-flex items-center gap-1 px-3 sm:px-2.5 rounded-lg ${PORTAL_ROLE.btnNeutral} text-xs sm:text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer`}
                                >
                                  <Receipt className={`w-3 h-3 ${PORTAL_ROLE.iconWarning}`} />
                                  <span>Receipt</span>
                                </button>
                              )}
                              {onSelectTab && (
                                <button
                                  type="button"
                                  onClick={() => onSelectTab(item.actionTab)}
                                  className={`min-h-[44px] sm:min-h-0 sm:h-7 inline-flex items-center gap-1 px-3 sm:px-2.5 rounded-lg text-xs sm:text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                                    isDue ? PORTAL_ROLE.btnPrimary : PORTAL_ROLE.btnOutline
                                  }`}
                                >
                                  <CreditCard className="w-3 h-3" />
                                  <span>{item.actionLabel}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className={`rounded-lg ${PORTAL_ROLE.cardSubtle} p-4 text-xs ${PORTAL_ROLE.secondary} space-y-2`}>
                    <p>
                      {feeFilter === 'due'
                        ? 'No pending or unpaid fees found on your ledger.'
                        : 'No fee records match the selected filter.'}
                    </p>
                    {onSelectTab && (
                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => onSelectTab('halls')}
                          className={`font-semibold ${PORTAL_ROLE.link} whitespace-nowrap cursor-pointer`}
                        >
                          Hall Dues →
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectTab('exams')}
                          className={`font-semibold ${PORTAL_ROLE.link} whitespace-nowrap cursor-pointer`}
                        >
                          Exam Forms →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <div
                  className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-lg ${PORTAL_ROLE.cardSubtle} overflow-hidden`}
                >
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Semester Exam Form Fee
                      </p>
                      <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                        Required per semester exam registration with hall clearance check.
                      </p>
                    </div>
                    <p className={`font-mono text-sm font-bold ${PORTAL_ROLE.heading} tabular-nums whitespace-nowrap shrink-0`}>
                      BDT {defaultExamFeeBdt.toLocaleString('en-US')}
                    </p>
                  </div>

                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Certificate &amp; Transcript
                      </p>
                      <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                        Includes 4-office digital clearance &amp; QR-verified temporary issuance.
                      </p>
                    </div>
                    <p className={`font-mono text-sm font-bold ${PORTAL_ROLE.heading} tabular-nums whitespace-nowrap shrink-0`}>
                      BDT {certificateFeeBdt.toLocaleString('en-US')}
                    </p>
                  </div>

                  <div className="p-4 space-y-0.5">
                    <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                      Authorized Payment Gateways
                    </p>
                    <p className={`text-sm font-semibold ${PORTAL_ROLE.heading}`}>
                      Sonali eSheba · bKash · Nagad
                    </p>
                    <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                      Instant verified digital payment receipts issued to your ledger.
                    </p>
                  </div>
                </div>

                <div
                  className={`rounded-lg ${PORTAL_ROLE.cardSubtle} px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs`}
                >
                  <span className={`${PORTAL_ROLE.body} flex items-center gap-2`}>
                    <Lock className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning} shrink-0`} />
                    <span>Sign in to settle dues and download receipts.</span>
                  </span>
                  {onFocusSignIn && (
                    <button
                      type="button"
                      onClick={onFocusSignIn}
                      className={`min-h-[44px] sm:min-h-0 inline-flex items-center font-semibold ${PORTAL_ROLE.link} whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      Sign In Above →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Card 3: Course History */}
        <article
          aria-labelledby="card-course-history"
          className={`xl:col-span-12 ${PORTAL_ROLE.card} rounded-xl overflow-hidden`}
        >
          <div
            className={`px-4 sm:px-6 py-3.5 sm:py-4 ${PORTAL_ROLE.cardSubtle} border-x-0 border-t-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3`}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-accent-text)] flex items-center justify-center shrink-0">
                <BookOpen className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="card-course-history"
                  className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} leading-snug`}
                >
                  Course History
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  {isStudent
                    ? 'Current semester enrollments and previously completed courses from your university transcript'
                    : `Sample ${activePreviewDeptCode} departmental courses · Sign in to load completed grades and active enrollments`}
                </p>
              </div>
            </div>

            {isStudent && (
              <div className={`flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar} shrink-0 self-start lg:self-auto max-w-full`}>
                {(
                  [
                    {
                      id: 'all',
                      label: `All (${courseHistory.enrolledCourses.length + courseHistory.completedCourses.length})`,
                    },
                    {
                      id: 'enrolled',
                      label: `Current (${courseHistory.enrolledCourses.length})`,
                    },
                    {
                      id: 'completed',
                      label: `Completed (${courseHistory.completedCourses.length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCourseHistoryFilter(tab.id)}
                    className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      courseHistoryFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {isStudent ? (
              <>
                {/* Credit & Course Count Strip */}
                <div
                  className={`grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x ${PORTAL_ROLE.dividerSubtle} rounded-lg ${PORTAL_ROLE.cardSubtle}`}
                >
                  <div className="p-3.5 space-y-0.5">
                    <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                      Current Enrollments
                    </p>
                    <p className={`font-mono text-sm font-bold ${PORTAL_ROLE.heading} tabular-nums`}>
                      {courseHistory.enrolledCourses.length} courses ·{' '}
                      {courseHistory.enrolledCredits.toFixed(1)} cr
                    </p>
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                      Previously Completed
                    </p>
                    <p className={`font-mono text-sm font-bold ${PORTAL_ROLE.heading} tabular-nums`}>
                      {courseHistory.completedCourses.length} courses ·{' '}
                      {courseHistory.completedCredits.toFixed(1)} cr
                    </p>
                  </div>
                  <div className="p-3.5 space-y-0.5">
                    <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                      Total Tracked Credits
                    </p>
                    <p className={`font-mono text-sm font-bold ${PORTAL_ROLE.heading} tabular-nums`}>
                      {courseHistory.totalCredits.toFixed(1)} credits
                    </p>
                  </div>
                </div>

                {/* Current Enrollments Table */}
                {(courseHistoryFilter === 'all' || courseHistoryFilter === 'enrolled') && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} font-semibold`}>
                        Current Semester Enrollments
                      </p>
                      {onSelectTab && (
                        <button
                          type="button"
                          onClick={() => onSelectTab('exams')}
                          className={`min-h-[44px] sm:min-h-0 inline-flex items-center text-xs font-semibold ${PORTAL_ROLE.link} whitespace-nowrap shrink-0 cursor-pointer`}
                        >
                          Exam Registration →
                        </button>
                      )}
                    </div>

                    {courseHistory.enrolledCourses.length > 0 ? (
                      <div className={`rounded-lg ${PORTAL_ROLE.card} overflow-hidden`}>
                        <div className={`md:hidden divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                          {courseHistory.enrolledCourses.map((course) => (
                            <div key={`m-${course.id}`} className={`p-3.5 space-y-2 text-xs ${PORTAL_ROLE.row}`}>
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <span className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                                    {course.code}
                                  </span>
                                  <p className={`font-medium ${PORTAL_ROLE.heading} leading-snug`}>{course.title}</p>
                                </div>
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium shrink-0 ${
                                    course.isExamRegistered ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                                  }`}
                                >
                                  {course.isExamRegistered ? (
                                    <CheckCircle2 className={`w-3 h-3 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                                  ) : (
                                    <Clock className="w-3 h-3 shrink-0" />
                                  )}
                                  <span>{course.enrollmentStatus}</span>
                                </span>
                              </div>
                              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                Sem {course.semester} · {course.session} · {course.credits.toFixed(1)} cr · {course.sessionType}
                              </p>
                              <p className={`text-[11px] ${PORTAL_ROLE.body}`}>{course.instructor}</p>
                            </div>
                          ))}
                        </div>
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.tableHead}`}>
                                <th className="py-2.5 px-4 font-semibold">Course</th>
                                <th className="py-2.5 px-4 font-semibold">Title</th>
                                <th className="py-2.5 px-4 font-semibold">Term</th>
                                <th className="py-2.5 px-4 font-semibold text-right">Credits</th>
                                <th className="py-2.5 px-4 font-semibold">Instructor</th>
                                <th className="py-2.5 px-4 font-semibold">Status</th>
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                              {courseHistory.enrolledCourses.map((course) => (
                                <tr key={course.id} className={PORTAL_ROLE.row}>
                                  <td
                                    className={`py-2.5 px-4 font-mono font-semibold ${PORTAL_ROLE.heading} whitespace-nowrap tabular-nums`}
                                  >
                                    {course.code}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <p className={`font-medium ${PORTAL_ROLE.heading}`}>{course.title}</p>
                                    <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>{course.sessionType}</p>
                                  </td>
                                  <td className={`py-2.5 px-4 font-mono ${PORTAL_ROLE.body} whitespace-nowrap tabular-nums`}>
                                    Sem {course.semester} · {course.session}
                                  </td>
                                  <td className={`py-2.5 px-4 font-mono text-right ${PORTAL_ROLE.body} tabular-nums`}>
                                    {course.credits.toFixed(1)}
                                  </td>
                                  <td className={`py-2.5 px-4 ${PORTAL_ROLE.body}`}>{course.instructor}</td>
                                  <td className="py-2.5 px-4 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-medium ${
                                        course.isExamRegistered ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                                      }`}
                                    >
                                      {course.isExamRegistered ? (
                                        <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                                      ) : (
                                        <Clock className="w-3.5 h-3.5 shrink-0" />
                                      )}
                                      <span>{course.enrollmentStatus}</span>
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className={`rounded-lg ${PORTAL_ROLE.cardSubtle} p-4 text-xs ${PORTAL_ROLE.secondary}`}>
                        No active course enrollments found for your current department and semester.
                      </div>
                    )}
                  </div>
                )}

                {/* Previously Completed Courses Table */}
                {(courseHistoryFilter === 'all' || courseHistoryFilter === 'completed') && (
                  <div className="space-y-2.5">
                    <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} font-semibold`}>
                      Previously Completed Courses
                    </p>

                    {courseHistory.completedCourses.length > 0 ? (
                      <div className={`rounded-lg ${PORTAL_ROLE.card} overflow-hidden`}>
                        <div className={`md:hidden divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                          {courseHistory.completedCourses.map((course) => (
                            <div key={`m-${course.id}`} className={`p-3.5 space-y-1.5 text-xs ${PORTAL_ROLE.row}`}>
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <span className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                                    {course.code}
                                  </span>
                                  <p className={`font-medium ${PORTAL_ROLE.heading} leading-snug`}>{course.title}</p>
                                </div>
                                <span className={`font-mono font-bold ${PORTAL_ROLE.heading} tabular-nums shrink-0`}>
                                  {course.letterGrade} ({course.gradePoint.toFixed(2)})
                                </span>
                              </div>
                              <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                                Sem {course.semester} · {course.session} · {course.credits.toFixed(1)} cr · Marks {course.marks}
                              </p>
                            </div>
                          ))}
                        </div>
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.tableHead}`}>
                                <th className="py-2.5 px-4 font-semibold">Course</th>
                                <th className="py-2.5 px-4 font-semibold">Title</th>
                                <th className="py-2.5 px-4 font-semibold">Term</th>
                                <th className="py-2.5 px-4 font-semibold text-right">Credits</th>
                                <th className="py-2.5 px-4 font-semibold text-right">Marks</th>
                                <th className="py-2.5 px-4 font-semibold text-right">Grade</th>
                                <th className="py-2.5 px-4 font-semibold">Status</th>
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                              {courseHistory.completedCourses.map((course) => (
                                <tr key={course.id} className={PORTAL_ROLE.row}>
                                  <td
                                    className={`py-2.5 px-4 font-mono font-semibold ${PORTAL_ROLE.heading} whitespace-nowrap tabular-nums`}
                                  >
                                    {course.code}
                                  </td>
                                  <td className={`py-2.5 px-4 font-medium ${PORTAL_ROLE.heading}`}>
                                    {course.title}
                                  </td>
                                  <td className={`py-2.5 px-4 font-mono ${PORTAL_ROLE.body} whitespace-nowrap tabular-nums`}>
                                    Sem {course.semester} · {course.session}
                                  </td>
                                  <td className={`py-2.5 px-4 font-mono text-right ${PORTAL_ROLE.body} tabular-nums`}>
                                    {course.credits.toFixed(1)}
                                  </td>
                                  <td className={`py-2.5 px-4 font-mono text-right ${PORTAL_ROLE.body} tabular-nums`}>
                                    {course.marks}
                                  </td>
                                  <td
                                    className={`py-2.5 px-4 font-mono text-right font-semibold ${PORTAL_ROLE.heading} whitespace-nowrap tabular-nums`}
                                  >
                                    {course.letterGrade} ({course.gradePoint.toFixed(2)})
                                  </td>
                                  <td className="py-2.5 px-4 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-medium ${PORTAL_ROLE.badgeTint}`}
                                    >
                                      <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand} shrink-0`} />
                                      <span>Completed</span>
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className={`rounded-lg ${PORTAL_ROLE.cardSubtle} p-4 text-xs ${PORTAL_ROLE.secondary}`}>
                        No previously completed courses published on your transcript yet.
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                {previewCurriculumCourses.length > 0 && (
                  <div className={`rounded-lg ${PORTAL_ROLE.card} overflow-hidden`}>
                    <div className={`md:hidden divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                      {previewCurriculumCourses.map((course, idx) => (
                        <div key={`m-${course.code}-${idx}`} className={`p-3.5 space-y-1 text-xs ${PORTAL_ROLE.row}`}>
                          <div className="flex items-start justify-between gap-2">
                            <span className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                              {course.code}
                            </span>
                            <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                              {course.credits.toFixed(1)} cr · Sem {course.semester}
                            </span>
                          </div>
                          <p className={`font-medium ${PORTAL_ROLE.heading} leading-snug`}>{course.title}</p>
                          <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                            {course.sessionType} · {course.instructor}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.tableHead}`}>
                            <th className="py-2.5 px-4 font-semibold">Course</th>
                            <th className="py-2.5 px-4 font-semibold">Title</th>
                            <th className="py-2.5 px-4 font-semibold">Format</th>
                            <th className="py-2.5 px-4 font-semibold text-right">Credits</th>
                            <th className="py-2.5 px-4 font-semibold">Faculty Lead</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                          {previewCurriculumCourses.map((course, idx) => (
                            <tr key={`${course.code}-${idx}`} className={PORTAL_ROLE.row}>
                              <td
                                className={`py-2.5 px-4 font-mono font-semibold ${PORTAL_ROLE.heading} whitespace-nowrap tabular-nums`}
                              >
                                {course.code}
                              </td>
                              <td className={`py-2.5 px-4 font-medium ${PORTAL_ROLE.heading}`}>
                                {course.title}
                              </td>
                              <td className={`py-2.5 px-4 ${PORTAL_ROLE.body} whitespace-nowrap`}>
                                {course.sessionType} · Sem {course.semester}
                              </td>
                              <td className={`py-2.5 px-4 font-mono text-right ${PORTAL_ROLE.body} tabular-nums`}>
                                {course.credits.toFixed(1)}
                              </td>
                              <td className={`py-2.5 px-4 ${PORTAL_ROLE.body}`}>{course.instructor}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div
                  className={`rounded-lg ${PORTAL_ROLE.cardSubtle} px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs`}
                >
                  <span className={`${PORTAL_ROLE.body} flex items-center gap-2`}>
                    <Lock className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconWarning} shrink-0`} />
                    <span>
                      Sign in with a student account to view your previously completed courses and active semester enrollments.
                    </span>
                  </span>
                  {onFocusSignIn && (
                    <button
                      type="button"
                      onClick={onFocusSignIn}
                      className={`min-h-[44px] sm:min-h-0 inline-flex items-center font-semibold ${PORTAL_ROLE.link} whitespace-nowrap shrink-0 cursor-pointer`}
                    >
                      Sign In Above →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Card 4: Schedule */}
        <article
          aria-labelledby="card-student-schedule"
          className={`xl:col-span-12 ${PORTAL_ROLE.card} rounded-xl overflow-hidden`}
        >
          <div
            className={`px-4 sm:px-6 py-3.5 sm:py-4 ${PORTAL_ROLE.cardSubtle} border-x-0 border-t-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3`}
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-accent-text)] flex items-center justify-center shrink-0">
                <Calendar className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="card-student-schedule"
                  className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} leading-snug`}
                >
                  Schedule
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  {activePreviewDeptCode} weekly Sun–Thu routine ·{' '}
                  {isReferenceTimetable
                    ? 'Department reference timetable'
                    : 'Derived from enrolled semester courses'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {!isStudent && departments.length > 0 && (
                <select
                  aria-label="Select department timetable"
                  value={activePreviewDeptCode}
                  onChange={(e) => setPreviewDeptCode(e.target.value)}
                  className={`min-h-[44px] sm:min-h-[36px] max-w-full px-2.5 rounded-lg ${PORTAL_ROLE.input} text-xs font-medium`}
                >
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.code}>
                      {dept.code} — {dept.name}
                    </option>
                  ))}
                </select>
              )}

              <ScrollableFilterBar
                variant="tray"
                role="group"
                aria-label="Filter class routine by day of week"
                className={`p-1 rounded-lg ${PORTAL_ROLE.tabBar} max-w-full`}
                trackClassName="gap-1"
              >
                <button
                  type="button"
                  onClick={() => setDayFilter('ALL')}
                  className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    dayFilter === 'ALL' ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  All Days ({effectiveSchedules.length})
                </button>
                {PUST_WEEK_DAYS.map((day) => {
                  const count = effectiveSchedules.filter((s) => s.day === day.key).length;
                  return (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => setDayFilter(day.key)}
                      className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded-md font-mono text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        dayFilter === day.key ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                      }`}
                    >
                      {day.key} ({count})
                    </button>
                  );
                })}
              </ScrollableFilterBar>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {filteredSchedules.length > 0 ? (
              <div className={`rounded-lg ${PORTAL_ROLE.card} overflow-hidden`}>
                <div className={`md:hidden divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                  {filteredSchedules.map((slot) => (
                    <div key={`m-${slot.id}`} className={`p-3.5 space-y-1.5 text-xs ${PORTAL_ROLE.row}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                            {slot.courseCode} · {slot.credits.toFixed(1)} cr
                          </span>
                          <p className={`${PORTAL_ROLE.body} font-medium leading-snug`}>{slot.courseTitle}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`font-semibold ${PORTAL_ROLE.heading}`}>{slot.dayLabel}</span>
                          <span className={`block font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                            {slot.startTime} – {slot.endTime}
                          </span>
                        </div>
                      </div>
                      <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                        {slot.room} ({slot.building}) · {slot.sessionType} · Sem {slot.semester}
                      </p>
                      <p className={`text-[11px] ${PORTAL_ROLE.body}`}>{slot.instructor}</p>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.tableHead}`}>
                        <th className="py-2.5 px-4 font-semibold">Day &amp; Time</th>
                        <th className="py-2.5 px-4 font-semibold">Course</th>
                        <th className="py-2.5 px-4 font-semibold">Session</th>
                        <th className="py-2.5 px-4 font-semibold">Room &amp; Building</th>
                        <th className="py-2.5 px-4 font-semibold">Instructor</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                      {filteredSchedules.map((slot) => (
                        <tr key={slot.id} className={PORTAL_ROLE.row}>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p className={`font-semibold ${PORTAL_ROLE.heading}`}>{slot.dayLabel}</p>
                            <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                              {slot.startTime} – {slot.endTime}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                              {slot.courseCode} · {slot.credits.toFixed(1)} cr
                            </p>
                            <p className={`${PORTAL_ROLE.body} font-medium`}>{slot.courseTitle}</p>
                          </td>
                          <td className={`py-3 px-4 whitespace-nowrap ${PORTAL_ROLE.body}`}>
                            {slot.sessionType} · Sem {slot.semester}
                          </td>
                          <td className="py-3 px-4">
                            <p className={`font-medium ${PORTAL_ROLE.heading}`}>{slot.room}</p>
                            <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>{slot.building}</p>
                          </td>
                          <td className={`py-3 px-4 ${PORTAL_ROLE.body}`}>{slot.instructor}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className={`rounded-lg ${PORTAL_ROLE.cardSubtle} p-4 text-xs ${PORTAL_ROLE.secondary} flex flex-wrap items-center justify-between gap-3`}>
                <span>
                  No classes scheduled for {dayFilter}. Select &ldquo;All Days&rdquo; to inspect the full Sunday–Thursday week.
                </span>
                <button
                  type="button"
                  onClick={() => setDayFilter('ALL')}
                  className={`min-h-[44px] sm:min-h-0 inline-flex items-center font-semibold ${PORTAL_ROLE.link} whitespace-nowrap shrink-0 cursor-pointer`}
                >
                  Show All Days
                </button>
              </div>
            )}

            {upcomingAcademicEvents.length > 0 && (
              <div className="space-y-2.5">
                <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} font-semibold`}>
                  Academic Calendar Milestones
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {upcomingAcademicEvents.map((ev, idx) => (
                    <div
                      key={`${ev.term}-${ev.event}-${idx}`}
                      className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-2)]/55 p-3.5 space-y-1"
                    >
                      <p className="font-mono text-[11px] text-[var(--app-accent-text)] font-semibold tabular-nums">
                        {ev.date}
                        {ev.endDate ? ` → ${ev.endDate}` : ''}
                      </p>
                      <p className={`text-xs font-semibold ${PORTAL_ROLE.heading} leading-snug`}>{ev.event}</p>
                      <p className={`text-[11px] ${PORTAL_ROLE.secondary} truncate`}>
                        {ev.term}
                        {ev.venue ? ` · ${ev.venue}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
