'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  MessageSquareWarning,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AuthUser,
  DepartmentApprovalOverviewResponse,
  DepartmentRecord,
  DepartmentRequestCategory,
  DepartmentRequestPriority,
  DepartmentRequestRecord,
  DepartmentRequestStatus,
} from '../../types/pust';

interface ApprovalDashboardPanelProps {
  user: AuthUser;
  departments: DepartmentRecord[];
  onOpenTab: (tab: string) => void;
}

type StatusFilter = 'all' | DepartmentRequestStatus;

export function ApprovalDashboardPanel({
  user,
  departments,
  onOpenTab,
}: ApprovalDashboardPanelProps) {
  const [overview, setOverview] = useState<DepartmentApprovalOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Submission form state (matches backend min lengths: title>=5, summary>=10, justification>=15)
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DepartmentRequestCategory>('Leave & NOC');
  const [priority, setPriority] = useState<DepartmentRequestPriority>('Standard');
  const [targetDeptCode, setTargetDeptCode] = useState(() =>
    user.departmentCode && user.departmentCode !== 'ADMIN'
      ? user.departmentCode
      : departments[0]?.code || 'CSE'
  );
  const [summary, setSummary] = useState('');
  const [justification, setJustification] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Reviewer notes & busy id
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  // Resubmission inline draft
  const [resubmitOpenId, setResubmitOpenId] = useState<string | null>(null);
  const [resubmitDrafts, setResubmitDrafts] = useState<
    Record<string, { summary: string; justification: string; responseNote: string }>
  >({});

  const canReview = user.role === 'chairman' || user.role === 'admin';
  const needsDeptSelector = !user.departmentCode || user.departmentCode === 'ADMIN' || user.role === 'admin';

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
    const trimmedTitle = title.trim();
    const trimmedSummary = summary.trim();
    const trimmedJustification = justification.trim();
    if (trimmedTitle.length < 5) {
      setError('Request title must be at least 5 characters.');
      return;
    }
    if (trimmedSummary.length < 10) {
      setError('Concise summary must be at least 10 characters.');
      return;
    }
    if (trimmedJustification.length < 15) {
      setError('Supporting justification must be at least 15 characters.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await pustApi.submitDepartmentRequest({
        title: trimmedTitle,
        category,
        priority,
        ...(needsDeptSelector ? { departmentCode: targetDeptCode } : {}),
        summary: trimmedSummary,
        justification: trimmedJustification,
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

  async function handleReview(
    id: string,
    decision: 'approve' | 'request_revision' | 'decline'
  ) {
    const reviewerLabel = user.role === 'admin' ? 'Admin' : 'Chairman';
    const rawNote = (reviewNotes[id] ?? '').trim();
    if ((decision === 'request_revision' || decision === 'decline') && rawNote.length < 5) {
      setError(
        `Please enter a written note (at least 5 characters) before ${
          decision === 'request_revision' ? 'requesting revision' : 'declining'
        }.`
      );
      return;
    }

    setBusyRequestId(id);
    setError(null);
    setFeedback(null);
    try {
      await pustApi.reviewDepartmentRequest(id, {
        decision,
        note:
          rawNote ||
          (decision === 'approve' ? `Approved by ${reviewerLabel}.` : undefined),
      });
      setFeedback(
        decision === 'approve'
          ? 'Request approved.'
          : decision === 'request_revision'
          ? 'Revision instructions sent to requester.'
          : 'Request declined.'
      );
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to review request.');
    } finally {
      setBusyRequestId(null);
    }
  }

  function openResubmitForm(req: DepartmentRequestRecord) {
    setResubmitOpenId(req.id);
    setResubmitDrafts((prev) => ({
      ...prev,
      [req.id]: prev[req.id] || {
        summary: req.summary,
        justification: req.justification,
        responseNote: '',
      },
    }));
    setError(null);
  }

  async function handleResubmit(req: DepartmentRequestRecord) {
    const draft = resubmitDrafts[req.id];
    if (!draft) return;
    if (draft.summary.trim().length < 10) {
      setError('Updated summary must be at least 10 characters.');
      return;
    }
    if (draft.justification.trim().length < 15) {
      setError('Updated justification must be at least 15 characters.');
      return;
    }
    if (draft.responseNote.trim().length < 5) {
      setError('Revision response note must be at least 5 characters.');
      return;
    }

    setBusyRequestId(req.id);
    setError(null);
    setFeedback(null);
    try {
      await pustApi.resubmitDepartmentRequest(req.id, {
        summary: draft.summary.trim(),
        justification: draft.justification.trim(),
        responseNote: draft.responseNote.trim(),
      });
      setResubmitOpenId(null);
      setFeedback(`Resubmitted ${req.referenceCode} for review.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resubmit request.');
    } finally {
      setBusyRequestId(null);
    }
  }

  const allRequests = overview?.requests ?? [];
  const statusCounts = useMemo(
    () => ({
      all: allRequests.length,
      pending: allRequests.filter((r) => r.status === 'pending').length,
      revision_requested: allRequests.filter((r) => r.status === 'revision_requested').length,
      approved: allRequests.filter((r) => r.status === 'approved').length,
      declined: allRequests.filter((r) => r.status === 'declined').length,
    }),
    [allRequests]
  );

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRequests.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (!q) return true;
      return (
        req.title.toLowerCase().includes(q) ||
        req.referenceCode.toLowerCase().includes(q) ||
        req.requesterName.toLowerCase().includes(q) ||
        req.requesterAcademicId.toLowerCase().includes(q) ||
        req.category.toLowerCase().includes(q) ||
        req.departmentCode.toLowerCase().includes(q)
      );
    });
  }, [allRequests, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {feedback && (
        <div className={`${PORTAL_ROLE.calloutTint} p-3.5 rounded-lg text-xs`}>
          {feedback}
        </div>
      )}
      {error && (
        <div className={`${PORTAL_ROLE.calloutDanger} p-3.5 rounded-lg text-xs`}>
          {error}
        </div>
      )}

      {overview && (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
            <div>
              <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
                {user.role === 'admin'
                  ? 'Institutional Approval & Cross-Check Summary'
                  : `${user.departmentCode} Approval & Cross-Check Summary`}
              </h2>
              <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                {canReview
                  ? 'Live queue across accounts, library seals, exam forms, results, clearances, and departmental requisitions.'
                  : 'Submit departmental or welfare requisitions, respond to revision notes, and track approvals.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-0 sm:h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {canReview && (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <button
                type="button"
                onClick={() => onOpenTab('users')}
                className={`${PORTAL_ROLE.calloutWarning} min-h-[60px] text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
              >
                <p className={PORTAL_ROLE.secondary}>Pending Accounts</p>
                <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                  {overview.crossChecks.pendingAccounts}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onOpenTab('library')}
                className={`${PORTAL_ROLE.calloutHonor} min-h-[60px] text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
              >
                <p className={PORTAL_ROLE.secondary}>Library Seals</p>
                <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                  {overview.crossChecks.pendingLibrarySeals}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onOpenTab('exams')}
                className={`${PORTAL_ROLE.calloutUrgent} min-h-[60px] text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
              >
                <p className={PORTAL_ROLE.secondary}>Exam Forms</p>
                <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                  {overview.crossChecks.pendingExamAdmits}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onOpenTab('exams')}
                className={`${PORTAL_ROLE.calloutMetric} min-h-[60px] text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
              >
                <p className={PORTAL_ROLE.secondary}>Draft Results</p>
                <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                  {overview.crossChecks.pendingDraftResults}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onOpenTab('certificates')}
                className={`${PORTAL_ROLE.calloutTint} min-h-[60px] text-left p-3 rounded-lg hover:opacity-95 transition-opacity cursor-pointer`}
              >
                <p className={PORTAL_ROLE.secondary}>Cert Clearances</p>
                <p className={`font-mono text-xl font-semibold ${PORTAL_ROLE.heading} tabular-nums`}>
                  {overview.crossChecks.pendingCertClearances}
                </p>
              </button>
            </div>
          )}
        </div>
      )}

      {user.role !== 'student' && (
        <form
          onSubmit={handleSubmitRequest}
          className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-3 text-xs shadow-2xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              {user.role === 'dean'
                ? 'Submit Faculty / Departmental Request'
                : user.role === 'advisor'
                ? 'Submit Student Welfare & Advisory Request'
                : 'Submit Departmental Request to Chairman'}
            </h3>
            <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
              Min lengths: Title 5 · Summary 10 · Justification 15 chars
            </span>
          </div>
          <div className={`grid grid-cols-1 ${needsDeptSelector ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3`}>
            <input
              type="text"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Request Title (min 5 chars)"
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DepartmentRequestCategory)}
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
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
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
            >
              <option value="Standard">Standard</option>
              <option value="Urgent">Urgent</option>
            </select>
            {needsDeptSelector && (
              <select
                value={targetDeptCode}
                onChange={(e) => setTargetDeptCode(e.target.value)}
                aria-label="Target Department"
                className={`min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.code}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <input
            type="text"
            required
            minLength={10}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Concise summary (min 10 characters)"
            className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
          />
          <textarea
            rows={3}
            required
            minLength={15}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Supporting justification (min 15 characters)..."
            className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
          />
          <button
            type="submit"
            disabled={submitting}
            className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Submitting...' : 'Submit Departmental Request'}</span>
          </button>
        </form>
      )}

      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 text-xs shadow-2xs`}>
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
          <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
            Departmental Requisitions ({filteredRequests.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}>
              {(
                [
                  { id: 'all', label: `All (${statusCounts.all})` },
                  { id: 'pending', label: `Pending (${statusCounts.pending})` },
                  { id: 'revision_requested', label: `Revision (${statusCounts.revision_requested})` },
                  { id: 'approved', label: `Approved (${statusCounts.approved})` },
                  { id: 'declined', label: `Declined (${statusCounts.declined})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                    statusFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`}
              />
              <input
                type="search"
                enterKeyHint="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ref, title, or person..."
                className={`w-full min-h-[44px] sm:min-h-0 pl-8 pr-8 py-1.5 text-xs rounded-lg ${PORTAL_ROLE.input}`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear approval search"
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md ${PORTAL_ROLE.secondary} hover:text-[var(--app-heading)] cursor-pointer`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <p className={PORTAL_ROLE.secondary}>
            {allRequests.length === 0
              ? 'No departmental requisitions recorded.'
              : 'No requisitions match your current status or search filter.'}
          </p>
        ) : (
          <div className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-lg border ${PORTAL_ROLE.divider} overflow-hidden`}>
            {filteredRequests.map((req) => {
              const isBusy = busyRequestId === req.id;
              const isRequester =
                req.requesterId === user.id ||
                req.requesterEmail.toLowerCase() === user.email.toLowerCase();
              const canResubmit =
                req.status === 'revision_requested' && (isRequester || user.role === 'admin');
              const draft = resubmitDrafts[req.id];

              return (
                <div
                  key={req.id}
                  className={`${PORTAL_ROLE.row} p-4 space-y-3 transition-colors`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            req.status === 'approved'
                              ? PORTAL_ROLE.badgeTint
                              : req.status === 'declined'
                              ? PORTAL_ROLE.badgeDanger
                              : req.priority === 'Urgent'
                              ? PORTAL_ROLE.badgeUrgent
                              : PORTAL_ROLE.badgeWarning
                          }`}
                        >
                          {req.status.replace(/_/g, ' ').toUpperCase()}
                        </span>
                        <span className={PORTAL_ROLE.secondary}>
                          {req.referenceCode} · {req.departmentCode} · {req.category} · {req.priority}
                        </span>
                      </div>
                      <p className={`font-semibold text-sm ${PORTAL_ROLE.heading}`}>{req.title}</p>
                      <p className={PORTAL_ROLE.body}>
                        {req.requesterName} ({req.requesterAcademicId}) — {req.summary}
                      </p>
                      <p className={PORTAL_ROLE.secondary}>{req.justification}</p>
                    </div>
                  </div>

                  {req.status === 'revision_requested' && req.revisionInstructions && (
                    <div className={`${PORTAL_ROLE.calloutWarning} rounded-lg p-3 space-y-1`}>
                      <p className={`font-semibold flex items-center gap-1.5 ${PORTAL_ROLE.heading}`}>
                        <MessageSquareWarning className="w-3.5 h-3.5 shrink-0" />
                        <span>Revision Requested by {req.reviewerName || 'Reviewer'}</span>
                      </p>
                      <p className={PORTAL_ROLE.body}>{req.revisionInstructions}</p>
                    </div>
                  )}

                  {req.reviewerNote && req.status !== 'revision_requested' && (
                    <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
                      Reviewer Note ({req.reviewerName || 'Office'}): {req.reviewerNote}
                    </p>
                  )}

                  {canReview &&
                    (req.status === 'pending' || req.status === 'revision_requested') && (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={reviewNotes[req.id] ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Reviewer note (min 5 chars for Revision or Decline)..."
                          className={`flex-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs ${PORTAL_ROLE.input}`}
                        />
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReview(req.id, 'approve')}
                            className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium cursor-pointer disabled:opacity-50`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReview(req.id, 'request_revision')}
                            className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium cursor-pointer disabled:opacity-50`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Request Revision</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReview(req.id, 'decline')}
                            className={`${PORTAL_ROLE.btnDanger} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium cursor-pointer disabled:opacity-50`}
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      </div>
                    )}

                  {canResubmit && (
                    <div className="pt-1">
                      {resubmitOpenId !== req.id ? (
                        <button
                          type="button"
                          onClick={() => openResubmitForm(req)}
                          className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-medium cursor-pointer`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Revise &amp; Resubmit</span>
                        </button>
                      ) : (
                        <div className={`${PORTAL_ROLE.cardSubtle} rounded-lg p-3.5 space-y-2.5`}>
                          <input
                            type="text"
                            value={draft?.summary ?? ''}
                            onChange={(e) =>
                              setResubmitDrafts((prev) => ({
                                ...prev,
                                [req.id]: {
                                  ...(prev[req.id] || {
                                    summary: req.summary,
                                    justification: req.justification,
                                    responseNote: '',
                                  }),
                                  summary: e.target.value,
                                },
                              }))
                            }
                            placeholder="Updated concise summary (min 10 chars)"
                            className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                          />
                          <textarea
                            rows={2}
                            value={draft?.justification ?? ''}
                            onChange={(e) =>
                              setResubmitDrafts((prev) => ({
                                ...prev,
                                [req.id]: {
                                  ...(prev[req.id] || {
                                    summary: req.summary,
                                    justification: req.justification,
                                    responseNote: '',
                                  }),
                                  justification: e.target.value,
                                },
                              }))
                            }
                            placeholder="Updated justification (min 15 chars)"
                            className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                          />
                          <input
                            type="text"
                            value={draft?.responseNote ?? ''}
                            onChange={(e) =>
                              setResubmitDrafts((prev) => ({
                                ...prev,
                                [req.id]: {
                                  ...(prev[req.id] || {
                                    summary: req.summary,
                                    justification: req.justification,
                                    responseNote: '',
                                  }),
                                  responseNote: e.target.value,
                                },
                              }))
                            }
                            placeholder="Response note explaining updates (min 5 chars)"
                            className={`w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                          />
                          <div className="flex flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setResubmitOpenId(null)}
                              className={`${PORTAL_ROLE.btnNeutral} min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg font-medium cursor-pointer`}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleResubmit(req)}
                              className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer disabled:opacity-50`}
                            >
                              {isBusy ? 'Resubmitting...' : 'Submit Revised Request'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
