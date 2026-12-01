'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Bookmark, Check, Pencil, X } from 'lucide-react';
import type { AuthUser, DepartmentRecord } from '../types/pust';

interface DepartmentModalProps {
  department: DepartmentRecord | null;
  onClose: () => void;
  user: AuthUser | null;
  isBookmarked: boolean;
  onToggleBookmark: (dept: DepartmentRecord) => void;
  onOpenPortal: () => void;
  editMode?: boolean;
  onEditDepartment?: (dept: DepartmentRecord) => void;
}

export function DepartmentModal({
  department,
  onClose,
  user,
  isBookmarked,
  onToggleBookmark,
  onOpenPortal,
  editMode = false,
  onEditDepartment,
}: DepartmentModalProps) {
  useEffect(() => {
    if (!department) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [department, onClose]);

  if (!department) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dept-modal-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-2xl rounded-t-3xl sm:rounded-2xl modal-surface-gradient border border-[var(--app-border-strong)] shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[var(--app-surface-2)]">
          <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[var(--app-border-strong)]" />
        </div>
        <div className="flex items-start justify-between gap-4 px-4 sm:px-6 pt-2.5 pb-4 sm:py-5 border-b border-[var(--app-border)] bg-[var(--app-surface-2)]">
          <div>
            <p className="font-mono text-xs tracking-wider uppercase text-[var(--app-accent-text)] font-semibold">
              {department.code} · {department.faculty}
            </p>
            <h3
              id="dept-modal-title"
              className="font-serif text-xl sm:text-2xl font-medium text-[var(--app-text)] mt-1"
            >
              Department of {department.name}
            </h3>
            <p className="text-xs text-[var(--app-text-muted)] mt-1">
              Chairman: <span className="font-medium text-[var(--app-text)]">{department.chairmanName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close department details"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-3)] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-6">
          <p className="text-[15px] leading-relaxed text-[var(--app-text-secondary)]">{department.summary}</p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[var(--app-surface-2)] border border-[var(--app-border)] p-4 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--app-text-faint)]">Established &amp; Dept Code</dt>
              <dd className="font-mono tabular-nums text-[var(--app-text)] mt-0.5 font-medium">
                {department.established}
                {department.officialCode ? ` · Code ${department.officialCode}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--app-text-faint)]">Teachers &amp; Annual Intake</dt>
              <dd className="font-mono tabular-nums text-[var(--app-text)] mt-0.5 font-medium">
                {department.facultyCount ? `${department.facultyCount} Teachers · ` : ''}
                {department.intakeSeats} Undergraduate Seats
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--app-text-faint)]">Degree Programs</dt>
              <dd className="text-[var(--app-text)] mt-0.5 font-medium">{department.degrees.join(' · ')}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--app-text-faint)]">
                {department.researchTotal !== undefined ? 'Campus Wing & Research Index' : 'Location'}
              </dt>
              <dd className="text-[var(--app-text)] mt-0.5 font-medium">
                {department.building}, Rajapur Campus
                {department.researchTotal !== undefined && (
                  <span className="block font-mono text-xs text-[var(--app-accent-text)] mt-0.5 tabular-nums">
                    {department.researchTotal.toLocaleString('en-US')} Indexed Works
                  </span>
                )}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4">
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--app-accent-text)] mb-2.5">
                Research Priorities
              </h4>
              <ul className="space-y-2 text-sm text-[var(--app-text-secondary)] prose-justify">
                {department.researchFocus.map((topic, idx) => (
                  <li key={`${topic}-${idx}`} className="pb-2 border-b border-[var(--app-border)] last:border-b-0 leading-relaxed">
                    {topic}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)] p-4">
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--app-accent-text)] mb-2.5">
                Academic Laboratories
              </h4>
              <ul className="space-y-2 text-sm text-[var(--app-text-secondary)] prose-justify">
                {department.laboratories.map((lab, idx) => (
                  <li key={`${lab}-${idx}`} className="pb-2 border-b border-[var(--app-border)] last:border-b-0 leading-relaxed">
                    {lab}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--app-border)]">
            {user ? (
              <button
                type="button"
                onClick={() => onToggleBookmark(department)}
                className={`min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isBookmarked
                    ? 'bg-[var(--app-accent-dim)] border-[var(--app-accent-border)] text-[var(--app-accent-text)]'
                    : 'bg-[var(--app-surface-2)] border-[var(--app-border-strong)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)]'
                }`}
              >
                {isBookmarked ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                {isBookmarked ? 'Saved in Dashboard' : 'Bookmark Department'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPortal();
                }}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] text-[var(--app-text)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bookmark className="w-4 h-4" />
                Sign in to Bookmark
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {user?.role === 'admin' && editMode && onEditDepartment && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditDepartment(department);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold border border-[var(--app-warning-border)] bg-[var(--app-warning-bg)] text-[var(--app-warning-text)] hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Edit Department
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-5 py-2.5 sm:py-2 rounded-xl sm:rounded-lg text-sm font-semibold bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-ink)] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Close Prospectus
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
