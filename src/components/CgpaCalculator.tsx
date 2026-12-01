'use client';

import { useMemo, useState } from 'react';
import { Calculator, Plus, RotateCcw, Trash2 } from 'lucide-react';

interface CourseEntry {
  id: string;
  code: string;
  credits: string;
  mode: 'grade' | 'marks';
  gradePoint: string;
  marks: string;
}

const PUST_GRADES: Array<{ letter: string; gp: string; minMarks: number }> = [
  { letter: 'A+', gp: '4.00', minMarks: 80 },
  { letter: 'A', gp: '3.75', minMarks: 75 },
  { letter: 'A-', gp: '3.50', minMarks: 70 },
  { letter: 'B+', gp: '3.25', minMarks: 65 },
  { letter: 'B', gp: '3.00', minMarks: 60 },
  { letter: 'B-', gp: '2.75', minMarks: 55 },
  { letter: 'C+', gp: '2.50', minMarks: 50 },
  { letter: 'C', gp: '2.25', minMarks: 45 },
  { letter: 'D', gp: '2.00', minMarks: 40 },
  { letter: 'F', gp: '0.00', minMarks: 0 },
];

function marksToGrade(rawMarks: string): { letter: string; gp: number } {
  const num = Number(rawMarks);
  if (!Number.isFinite(num) || rawMarks.trim() === '') return { letter: '—', gp: 0 };
  const clamped = Math.max(0, Math.min(100, num));
  for (const g of PUST_GRADES) {
    if (clamped >= g.minMarks) {
      return { letter: g.letter, gp: Number(g.gp) };
    }
  }
  return { letter: 'F', gp: 0 };
}

const INITIAL_COURSES: CourseEntry[] = [
  { id: 'c1', code: 'CSE 3101', credits: '3.0', mode: 'grade', gradePoint: '3.75', marks: '78' },
  { id: 'c2', code: 'CSE 3102', credits: '1.5', mode: 'grade', gradePoint: '4.00', marks: '86' },
  { id: 'c3', code: 'CSE 3103', credits: '3.0', mode: 'grade', gradePoint: '3.50', marks: '72' },
  { id: 'c4', code: 'MATH 3105', credits: '3.0', mode: 'grade', gradePoint: '3.25', marks: '68' },
];

export function CgpaCalculator() {
  const [courses, setCourses] = useState<CourseEntry[]>(INITIAL_COURSES);
  const [priorCredits, setPriorCredits] = useState<string>('');
  const [priorCgpa, setPriorCgpa] = useState<string>('');

  function addCourse() {
    setCourses((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}-${prev.length + 1}`,
        code: `COURSE ${prev.length + 1}`,
        credits: '3.0',
        mode: 'grade',
        gradePoint: '3.50',
        marks: '72',
      },
    ]);
  }

  function removeCourse(id: string) {
    setCourses((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev));
  }

  function updateCourse(id: string, patch: Partial<CourseEntry>) {
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function handleReset() {
    setCourses(INITIAL_COURSES);
    setPriorCredits('');
    setPriorCgpa('');
  }

  const summary = useMemo(() => {
    let termAttemptedCredits = 0;
    let termEarnedCredits = 0;
    let termWeightedPoints = 0;

    for (const c of courses) {
      const cr = Number(c.credits);
      if (!Number.isFinite(cr) || cr <= 0) continue;
      const gp =
        c.mode === 'marks' ? marksToGrade(c.marks).gp : Number(c.gradePoint);
      if (!Number.isFinite(gp)) continue;

      termAttemptedCredits += cr;
      if (gp >= 2.0) {
        termEarnedCredits += cr;
      }
      termWeightedPoints += cr * gp;
    }

    const sgpa =
      termAttemptedCredits > 0 ? termWeightedPoints / termAttemptedCredits : 0;

    const prevCr = Math.max(0, Number(priorCredits) || 0);
    const prevGpa = Math.max(0, Math.min(4, Number(priorCgpa) || 0));
    const hasPrior = prevCr > 0 && priorCgpa.trim() !== '';

    const cumulativeCredits = termAttemptedCredits + (hasPrior ? prevCr : 0);
    const cumulativePoints = termWeightedPoints + (hasPrior ? prevCr * prevGpa : 0);
    const cgpa = cumulativeCredits > 0 ? cumulativePoints / cumulativeCredits : 0;

    const standing =
      sgpa >= 3.75
        ? "Dean's List Standing"
        : sgpa >= 3.0
        ? 'First Class Standing'
        : sgpa >= 2.0
        ? 'Satisfactory Pass'
        : termAttemptedCredits > 0
        ? 'Below 2.00 Minimum Pass'
        : 'Enter Course Credits';

    return {
      termAttemptedCredits,
      termEarnedCredits,
      termWeightedPoints,
      sgpa,
      hasPrior,
      cumulativeCredits,
      cgpa,
      standing,
    };
  }, [courses, priorCredits, priorCgpa]);

  return (
    <div
      id="cgpa-calculator"
      className="rounded-2xl border border-[var(--app-border)] card-surface-gradient shadow-xs overflow-hidden scroll-mt-28"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--app-border)] bg-[var(--app-surface-2)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Calculator className="w-5 h-5 text-[var(--app-accent-text)] shrink-0" />
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)]">
              Interactive Academic Tool · 4.00 Scale
            </p>
            <h3 className="font-serif text-xl font-medium text-[var(--app-text)]">
              PUST SGPA &amp; Cumulative CGPA Calculator
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium rounded-xl sm:rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] active:scale-95 transition-transform whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={addCourse}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-semibold rounded-xl sm:rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] active:scale-95 transition-transform whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Course
          </button>
        </div>
      </div>

      {/* Mobile Live Term Summary Strip */}
      <div className="lg:hidden px-4 py-3 border-b border-[var(--app-border)] bg-[var(--app-surface)]/80 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--app-accent-text)] font-semibold">
            Live Term SGPA
          </p>
          <p className="text-xs font-medium text-[var(--app-text-secondary)] truncate">
            {summary.standing} · {summary.termAttemptedCredits.toFixed(1)} cr
          </p>
        </div>
        <div className="flex items-baseline gap-3 shrink-0">
          {summary.hasPrior && (
            <div className="text-right">
              <span className="block font-mono text-[9.5px] uppercase tracking-wider text-[var(--app-text-faint)]">
                CGPA
              </span>
              <span className="font-mono text-base font-semibold text-[var(--app-text)] tabular-nums">
                {summary.cgpa.toFixed(2)}
              </span>
            </div>
          )}
          <span className="font-mono text-2xl font-semibold text-[var(--app-accent-text)] tabular-nums">
            {summary.sgpa.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="space-y-2.5">
            {courses.map((course, idx) => {
              const resolvedFromMarks = marksToGrade(course.marks);
              const codeId = `${course.id}-code`;
              const creditsId = `${course.id}-credits`;
              const modeId = `${course.id}-mode`;
              const valueId = `${course.id}-${course.mode === 'marks' ? 'marks' : 'grade'}`;
              return (
                <div
                  key={course.id}
                  className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl border border-[var(--app-border)] card-surface-gradient-alt"
                >
                  <div className="col-span-2 sm:col-span-3">
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor={codeId}
                        className="block text-[10px] font-mono uppercase tracking-wider text-[var(--app-text-faint)]"
                      >
                        Course {idx + 1}
                      </label>
                      <button
                        type="button"
                        onClick={() => removeCourse(course.id)}
                        disabled={courses.length <= 1}
                        aria-label={`Remove ${course.code}`}
                        className="sm:hidden min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-lg text-[var(--app-text-faint)] hover:text-[var(--app-danger-text)] hover:bg-[var(--app-danger-bg)] disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      id={codeId}
                      type="text"
                      value={course.code}
                      onChange={(e) => updateCourse(course.id, { code: e.target.value })}
                      placeholder="e.g. CSE 3101"
                      className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                    />
                  </div>

                  <div className="col-span-1 sm:col-span-2">
                    <label
                      htmlFor={creditsId}
                      className="block text-[10px] font-mono uppercase tracking-wider text-[var(--app-text-faint)] mb-1"
                    >
                      Credits
                    </label>
                    <input
                      id={creditsId}
                      type="number"
                      inputMode="decimal"
                      min="0.5"
                      max="6"
                      step="0.25"
                      value={course.credits}
                      onChange={(e) => updateCourse(course.id, { credits: e.target.value })}
                      className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                    />
                  </div>

                  <div className="col-span-1 sm:col-span-3">
                    <label
                      htmlFor={modeId}
                      className="block text-[10px] font-mono uppercase tracking-wider text-[var(--app-text-faint)] mb-1"
                    >
                      Input Mode
                    </label>
                    <select
                      id={modeId}
                      value={course.mode}
                      onChange={(e) =>
                        updateCourse(course.id, {
                          mode: e.target.value as 'grade' | 'marks',
                        })
                      }
                      className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                    >
                      <option value="grade">Letter Grade</option>
                      <option value="marks">Numerical Marks (%)</option>
                    </select>
                  </div>

                  <div className="col-span-2 sm:col-span-3">
                    <label
                      htmlFor={valueId}
                      className="block text-[10px] font-mono uppercase tracking-wider text-[var(--app-text-faint)] mb-1"
                    >
                      {course.mode === 'marks' ? `Marks (${resolvedFromMarks.letter})` : 'Grade'}
                    </label>
                    {course.mode === 'grade' ? (
                      <select
                        id={valueId}
                        value={course.gradePoint}
                        onChange={(e) =>
                          updateCourse(course.id, { gradePoint: e.target.value })
                        }
                        className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                      >
                        {PUST_GRADES.map((g) => (
                          <option key={g.letter} value={g.gp}>
                            {g.letter} ({g.gp})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={valueId}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="100"
                        step="1"
                        value={course.marks}
                        onChange={(e) => updateCourse(course.id, { marks: e.target.value })}
                        className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                      />
                    )}
                  </div>

                  <div className="hidden sm:flex sm:col-span-1 justify-end pt-4">
                    <button
                      type="button"
                      onClick={() => removeCourse(course.id)}
                      disabled={courses.length <= 1}
                      aria-label={`Remove ${course.code}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center p-1.5 rounded-lg text-[var(--app-text-faint)] hover:text-[var(--app-danger-text)] hover:bg-[var(--app-danger-bg)] disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl border border-[var(--app-border)] card-surface-gradient-alt grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cgpa-prior-credits"
                className="block text-[11px] font-mono uppercase tracking-wider text-[var(--app-text-muted)] mb-1"
              >
                Prior Completed Credits (Optional)
              </label>
              <input
                id="cgpa-prior-credits"
                type="number"
                inputMode="decimal"
                min="0"
                max="200"
                step="0.5"
                value={priorCredits}
                onChange={(e) => setPriorCredits(e.target.value)}
                placeholder="e.g. 60.0"
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:outline-none focus:border-[var(--app-accent)]"
              />
            </div>
            <div>
              <label
                htmlFor="cgpa-prior-cgpa"
                className="block text-[11px] font-mono uppercase tracking-wider text-[var(--app-text-muted)] mb-1"
              >
                Prior Cumulative CGPA (Optional)
              </label>
              <input
                id="cgpa-prior-cgpa"
                type="number"
                inputMode="decimal"
                min="0"
                max="4"
                step="0.01"
                value={priorCgpa}
                onChange={(e) => setPriorCgpa(e.target.value)}
                placeholder="e.g. 3.45"
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text)] placeholder:text-[var(--app-text-faint)] focus:outline-none focus:border-[var(--app-accent)]"
              />
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-[var(--app-border)] card-surface-gradient-alt p-5 space-y-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)] text-left">
              Calculated Term Result
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-sm text-[var(--app-text-muted)]">Semester GPA (SGPA)</span>
              <span className="font-mono text-3xl font-semibold text-[var(--app-accent-text)] tabular-nums">
                {summary.sgpa.toFixed(2)}
              </span>
            </div>
            <p className="text-xs font-medium text-[var(--app-text-secondary)] mt-1 text-left">{summary.standing}</p>
          </div>

          <dl className="border-t border-[var(--app-border)] pt-4 space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--app-text-muted)]">Attempted Credits (Term)</dt>
              <dd className="font-mono font-medium text-[var(--app-text)] tabular-nums">
                {summary.termAttemptedCredits.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--app-text-muted)]">Earned Credits (≥ D / 2.00)</dt>
              <dd className="font-mono font-medium text-[var(--app-text)] tabular-nums">
                {summary.termEarnedCredits.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--app-text-muted)]">Total Grade Points</dt>
              <dd className="font-mono font-medium text-[var(--app-text)] tabular-nums">
                {summary.termWeightedPoints.toFixed(2)}
              </dd>
            </div>
            {summary.hasPrior && (
              <>
                <div className="pt-2 border-t border-[var(--app-border)] flex justify-between gap-2">
                  <dt className="text-[var(--app-text-secondary)] font-medium">Total Cumulative Credits</dt>
                  <dd className="font-mono font-semibold text-[var(--app-text)] tabular-nums">
                    {summary.cumulativeCredits.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 items-baseline">
                  <dt className="text-[var(--app-text)] font-semibold">Projected CGPA</dt>
                  <dd className="font-mono text-lg font-semibold text-[var(--app-accent-text)] tabular-nums">
                    {summary.cgpa.toFixed(2)}
                  </dd>
                </div>
              </>
            )}
          </dl>

          <p className="text-[11px] text-[var(--app-text-muted)] leading-relaxed border-t border-[var(--app-border)] pt-3">
            Computes weighted averages using PUST’s statutory 4.00 scale (A+ = 4.00, D = 2.00
            minimum pass, F = 0.00). Official transcripts are issued by the Controller of
            Examinations.
          </p>
        </aside>
      </div>
    </div>
  );
}
