'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { pustApi } from '../../lib/api';
import { PORTAL_ROLE } from './portalTheme';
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
        <div className={`${PORTAL_ROLE.calloutTint} p-3 rounded-lg text-xs`}>
          {feedback}
        </div>
      )}
      {error && (
        <div className={`${PORTAL_ROLE.calloutDanger} p-3 rounded-lg text-xs`}>
          {error}
        </div>
      )}

      {overview && (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
            <div>
              <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
                {user.departmentCode} Approval &amp; Cross-Check Summary
              </h2>
              <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                Live departmental queue across accounts, library seals, exam forms, results, and clearances.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              className={`${PORTAL_ROLE.btnOutline} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer min-h-[36px]`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <button
              type="button"
              onClick={() =>
                onOpenTab(user.role === 'chairman' || user.role === 'admin' ? 'users' : 'governance')
              }
              className={`${PORTAL_ROLE.calloutWarning} text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
            >
              <p className={PORTAL_ROLE.secondary}>Pending Accounts</p>
              <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                {overview.crossChecks.pendingAccounts}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('library')}
              className={`${PORTAL_ROLE.calloutHonor} text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
            >
              <p className={PORTAL_ROLE.secondary}>Library Seals</p>
              <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                {overview.crossChecks.pendingLibrarySeals}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('exams')}
              className={`${PORTAL_ROLE.calloutUrgent} text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
            >
              <p className={PORTAL_ROLE.secondary}>Exam Forms</p>
              <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                {overview.crossChecks.pendingExamAdmits}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('exams')}
              className={`${PORTAL_ROLE.calloutMetric} text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
            >
              <p className={PORTAL_ROLE.secondary}>Draft Results</p>
              <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                {overview.crossChecks.pendingDraftResults}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('certificates')}
              className={`${PORTAL_ROLE.calloutTint} text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
            >
              <p className={PORTAL_ROLE.secondary}>Cert Clearances</p>
              <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                {overview.crossChecks.pendingCertClearances}
              </p>
            </button>
          </div>
        </div>
      )}

      {user.role === 'teacher' && (
        <form
          onSubmit={handleSubmitRequest}
          className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-3 text-xs shadow-2xs`}
        >
          <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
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
              className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DepartmentRequestCategory)}
              className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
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
              className={`px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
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
            className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
          />
          <textarea
            rows={3}
            required
            minLength={8}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Supporting justification..."
            className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
          />
          <button
            type="submit"
            disabled={submitting}
            className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 rounded-lg font-semibold cursor-pointer`}
          >
            {submitting ? 'Submitting...' : 'Submit Departmental Request'}
          </button>
        </form>
      )}

      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-3 text-xs shadow-2xs`}>
        <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
          Departmental Requisitions ({overview?.requests.length ?? 0})
        </h3>
        {!overview || overview.requests.length === 0 ? (
          <p className={PORTAL_ROLE.secondary}>No departmental requisitions recorded.</p>
        ) : (
          <div className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-lg border ${PORTAL_ROLE.divider} overflow-hidden`}>
            {overview.requests.map((req) => (
              <div
                key={req.id}
                className={`${PORTAL_ROLE.row} p-4 flex flex-wrap items-center justify-between gap-3 transition-colors`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className={`px-2 py-0.5 rounded font-semibold ${
                      req.status === 'approved'
                        ? PORTAL_ROLE.badgeTint
                        : req.status === 'declined'
                        ? PORTAL_ROLE.badgeDanger
                        : req.priority === 'Urgent'
                        ? PORTAL_ROLE.badgeUrgent
                        : PORTAL_ROLE.badgeWarning
                    }`}>
                      {req.status.toUpperCase()}
                    </span>
                    <span className={PORTAL_ROLE.secondary}>
                      {req.referenceCode} · {req.category} · {req.priority}
                    </span>
                  </div>
                  <p className={`font-semibold text-sm ${PORTAL_ROLE.heading}`}>{req.title}</p>
                  <p className={PORTAL_ROLE.body}>
                    {req.requesterName} ({req.requesterAcademicId}) — {req.summary}
                  </p>
                </div>
                {(user.role === 'chairman' || user.role === 'admin') &&
                  (req.status === 'pending' || req.status === 'revision_requested') && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleReview(req.id, 'approve')}
                      className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium cursor-pointer`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleReview(req.id, 'decline')}
                      className={`${PORTAL_ROLE.btnDanger} inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium cursor-pointer`}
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
