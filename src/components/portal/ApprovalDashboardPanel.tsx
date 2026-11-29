'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { pustApi } from '../../lib/api';
import type {
  AuthUser,
  DepartmentApprovalOverviewResponse,
  DepartmentRecord,
  DepartmentRequestCategory,
  DepartmentRequestPriority,
} from '../../types/pust';

interface ApprovalDashboardPanelProps {
  user: AuthUser;
  departments: DepartmentRecord[];
  onOpenTab: (tab: string) => void;
}

export function ApprovalDashboardPanel({
  user,
  onOpenTab,
}: ApprovalDashboardPanelProps) {
  const [overview, setOverview] = useState<DepartmentApprovalOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DepartmentRequestCategory>('Leave & NOC');
  const [priority, setPriority] = useState<DepartmentRequestPriority>('Standard');
  const [summary, setSummary] = useState('');
  const [justification, setJustification] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await pustApi.getDepartmentApprovals(
        user.role === 'chairman' ? user.departmentCode : undefined
      );
      setOverview(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load departmental approvals.');
    } finally {
      setLoading(false);
    }
  }, [user.role, user.departmentCode]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleSubmitRequest(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await pustApi.submitDepartmentRequest({
        title: title.trim(),
        category,
        priority,
        summary: summary.trim(),
        justification: justification.trim(),
      });
      setTitle('');
      setSummary('');
      setJustification('');
      setFeedback('Departmental requisition submitted for Chairman review.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReview(id: string, decision: 'approve' | 'decline') {
    setError(null);
    setFeedback(null);
    const reviewerLabel = user.role === 'admin' ? 'Admin' : 'Chairman';
    try {
      await pustApi.reviewDepartmentRequest(id, {
        decision,
        note: decision === 'approve' ? `Approved by ${reviewerLabel}.` : `Declined by ${reviewerLabel}.`,
      });
      setFeedback(decision === 'approve' ? 'Request approved.' : 'Request declined.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to review request.');
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="grad-surface-emerald p-3 rounded-lg border text-xs text-emerald-900 dark:text-emerald-200">
          {feedback}
        </div>
      )}
      {error && (
        <div className="grad-surface-rose p-3 rounded-lg border text-xs text-rose-900 dark:text-rose-200">
          {error}
        </div>
      )}

      {overview && (
        <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 p-6 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-zinc-800 pb-3">
            <div>
              <h2 className="font-serif text-xl font-medium text-slate-950 dark:text-zinc-100">
                {user.departmentCode} Approval &amp; Cross-Check Summary
              </h2>
              <p className="text-xs text-slate-600 dark:text-zinc-400">
                Live departmental queue across accounts, library seals, exam forms, results, and clearances.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              className="card-surface-gradient-alt inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-zinc-700 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:border-amber-500 dark:hover:border-amber-400 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <button
              type="button"
              onClick={() =>
                onOpenTab(user.role === 'chairman' || user.role === 'admin' ? 'users' : 'governance')
              }
              className="grad-surface-amber text-left p-3 rounded-lg border hover:opacity-95 transition-opacity cursor-pointer"
            >
              <p className="text-amber-800 dark:text-amber-300">Pending Accounts</p>
              <p className="font-mono text-xl font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
                {overview.crossChecks.pendingAccounts}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('library')}
              className="grad-surface-violet text-left p-3 rounded-lg border hover:opacity-95 transition-opacity cursor-pointer"
            >
              <p className="text-violet-800 dark:text-violet-300">Library Seals</p>
              <p className="font-mono text-xl font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
                {overview.crossChecks.pendingLibrarySeals}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('exams')}
              className="grad-surface-orange text-left p-3 rounded-lg border hover:opacity-95 transition-opacity cursor-pointer"
            >
              <p className="text-orange-800 dark:text-orange-300">Exam Forms</p>
              <p className="font-mono text-xl font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
                {overview.crossChecks.pendingExamAdmits}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('exams')}
              className="grad-surface-blue text-left p-3 rounded-lg border hover:opacity-95 transition-opacity cursor-pointer"
            >
              <p className="text-blue-800 dark:text-blue-300">Draft Results</p>
              <p className="font-mono text-xl font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
                {overview.crossChecks.pendingDraftResults}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('certificates')}
              className="grad-surface-emerald text-left p-3 rounded-lg border hover:opacity-95 transition-opacity cursor-pointer"
            >
              <p className="text-emerald-800 dark:text-emerald-300">Cert Clearances</p>
              <p className="font-mono text-xl font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
                {overview.crossChecks.pendingCertClearances}
              </p>
            </button>
          </div>
        </div>
      )}

      {user.role === 'teacher' && (
        <form
          onSubmit={handleSubmitRequest}
          className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 p-6 space-y-3 text-xs shadow-2xs"
        >
          <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
            Submit Departmental Request to Chairman
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Request Title"
              className="px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DepartmentRequestCategory)}
              className="px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none"
            >
              <option value="Leave & NOC">Leave &amp; NOC</option>
              <option value="Procurement & Lab">Procurement &amp; Lab</option>
              <option value="Curriculum & Course">Curriculum &amp; Course</option>
              <option value="Event & Seminar">Event &amp; Seminar</option>
              <option value="Student Exemption">Student Exemption</option>
              <option value="Grade & Exam">Grade &amp; Exam</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as DepartmentRequestPriority)}
              className="px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none"
            >
              <option value="Standard">Standard</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <input
            type="text"
            required
            minLength={5}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Concise summary"
            className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none"
          />
          <textarea
            rows={3}
            required
            minLength={8}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Supporting justification..."
            className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-zinc-700 bg-[var(--app-surface-2)] dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary-sheen px-4 py-2 rounded-lg text-white font-semibold disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Departmental Request'}
          </button>
        </form>
      )}

      <div className="portal-surface-gradient rounded-lg border border-stone-200 dark:border-zinc-800 p-6 space-y-3 text-xs shadow-2xs">
        <h3 className="font-serif text-lg font-medium text-slate-950 dark:text-zinc-100">
          Departmental Requisitions ({overview?.requests.length ?? 0})
        </h3>
        {!overview || overview.requests.length === 0 ? (
          <p className="text-slate-600 dark:text-zinc-400">No departmental requisitions recorded.</p>
        ) : (
          <div className="divide-y divide-stone-200 dark:divide-zinc-800 rounded-lg border border-stone-200 dark:border-zinc-800 overflow-hidden">
            {overview.requests.map((req) => (
              <div
                key={req.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-amber-50/40 dark:hover:bg-zinc-800/50 transition-colors"
              >
                <div className="space-y-0.5">
                  <p className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                    {req.referenceCode} · {req.category} · {req.priority} · {req.status.toUpperCase()}
                  </p>
                  <p className="font-semibold text-sm text-slate-900 dark:text-zinc-100">{req.title}</p>
                  <p className="text-slate-600 dark:text-zinc-300">
                    {req.requesterName} ({req.requesterAcademicId}) — {req.summary}
                  </p>
                </div>
                {(user.role === 'chairman' || user.role === 'admin') &&
                  (req.status === 'pending' || req.status === 'revision_requested') && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleReview(req.id, 'approve')}
                      className="btn-primary-sheen inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-white font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReview(req.id, 'decline')}
                      className="grad-surface-rose inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-rose-800 dark:text-rose-200 font-medium cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
