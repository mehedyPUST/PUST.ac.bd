'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
  Search,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { isSafeMediaUrl } from '../../lib/media';
import { PORTAL_ROLE } from './portalTheme';
import type {
  DepartmentPersonRecord,
  FacultyProfileRequestRecord,
  FacultyProfileRequestStatus,
} from '../../types/pust';

export type EnrichedFacultyProfileRequest = FacultyProfileRequestRecord & {
  currentMember: DepartmentPersonRecord | null;
};

interface AdminFacultyRequestsPanelProps {
  actorRole?: 'admin' | 'chairman';
  departmentCode?: string;
  onPendingCountChange?: (count: number) => void;
  onCmsChange?: () => Promise<void>;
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

function formatContactList(items?: Array<{ value: string; type: string }>): string {
  if (!items || items.length === 0) return '—';
  return items.map((i) => `${i.value} (${i.type})`).join(', ');
}

function formatLineList(items?: string[]): string {
  if (!items || items.length === 0) return '—';
  return items.join(' · ');
}

export function AdminFacultyRequestsPanel({
  actorRole = 'admin',
  departmentCode,
  onPendingCountChange,
  onCmsChange,
}: AdminFacultyRequestsPanelProps) {
  const [requests, setRequests] = useState<EnrichedFacultyProfileRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | FacultyProfileRequestStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [inspecting, setInspecting] = useState<EnrichedFacultyProfileRequest | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState<'approve' | 'reject' | null>(null);

  const onPendingCountChangeRef = useRef(onPendingCountChange);
  useEffect(() => {
    onPendingCountChangeRef.current = onPendingCountChange;
  }, [onPendingCountChange]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await pustApi.getAdminFacultyProfileRequests();
      setRequests(res.requests);
      const pendingCount = res.requests.filter((r) => r.status === 'pending').length;
      onPendingCountChangeRef.current?.(pendingCount);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load faculty profile approval requests.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  // Close review modal on Escape key
  useEffect(() => {
    if (!inspecting) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submittingDecision) {
        setInspecting(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [inspecting, submittingDecision]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of requests) {
      if (r.status === 'pending') pending += 1;
      else if (r.status === 'approved') approved += 1;
      else rejected += 1;
    }
    return { total: requests.length, pending, approved, rejected };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        r.teacherName,
        r.teacherEmail,
        r.teacherAcademicId,
        r.departmentCode,
        r.proposedProfile.name,
        r.proposedProfile.designation,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [requests, statusFilter, searchQuery]);

  function openInspectModal(reqItem: EnrichedFacultyProfileRequest) {
    setInspecting(reqItem);
    setAdminNote(reqItem.adminNote || '');
    setError(null);
  }

  async function handleDecision(decision: 'approve' | 'reject') {
    if (!inspecting) return;
    setError(null);
    setFeedback(null);

    if (decision === 'reject' && adminNote.trim().length < 4) {
      setError('Provide a reason (at least 4 characters) when declining a teacher profile edit.');
      return;
    }

    setSubmittingDecision(decision);
    try {
      const res = await pustApi.reviewAdminFacultyProfileRequest(inspecting.id, {
        decision,
        adminNote: adminNote.trim() || undefined,
      });
      setInspecting(null);
      setAdminNote('');
      setFeedback(
        decision === 'approve'
          ? `Approved & published "${res.request.proposedProfile.name}" to the ${res.request.departmentCode} Department directory.`
          : `Declined profile submission from ${res.request.teacherName}.`
      );
      await loadRequests();
      if (decision === 'approve') {
        await onCmsChange?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to finalize faculty profile review.');
    } finally {
      setSubmittingDecision(null);
    }
  }

  const comparisonRows = useMemo(() => {
    if (!inspecting) return [];
    const cur = inspecting.currentMember;
    const prop = inspecting.proposedProfile;
    const rows: Array<{
      label: string;
      currentVal: string;
      proposedVal: string;
    }> = [
      { label: 'Full Name', currentVal: cur?.name || '— (New Entry)', proposedVal: prop.name },
      {
        label: 'Designation',
        currentVal: cur?.designation || '—',
        proposedVal: prop.designation,
      },
      {
        label: 'Office Location',
        currentVal: cur?.officeLocation || '—',
        proposedVal: prop.officeLocation || '—',
      },
      {
        label: 'Study Leave',
        currentVal: cur?.onStudyLeave ? 'On Study Leave' : 'Active on Campus',
        proposedVal: prop.onStudyLeave ? 'On Study Leave' : 'Active on Campus',
      },
      {
        label: 'Qualification',
        currentVal: cur?.qualification || '—',
        proposedVal: prop.qualification || '—',
      },
      {
        label: 'Research Area',
        currentVal: cur?.researchArea || '—',
        proposedVal: prop.researchArea || '—',
      },
      {
        label: 'Biography',
        currentVal: cur?.bio || '—',
        proposedVal: prop.bio || '—',
      },
      {
        label: 'Phones',
        currentVal: formatContactList(cur?.phones),
        proposedVal: formatContactList(prop.phones),
      },
      {
        label: 'Emails',
        currentVal: formatContactList(cur?.emails),
        proposedVal: formatContactList(prop.emails),
      },
      {
        label: 'Education',
        currentVal: formatLineList(cur?.education),
        proposedVal: formatLineList(prop.education),
      },
      {
        label: 'Teaching Experience',
        currentVal: formatLineList(cur?.teachingExperience),
        proposedVal: formatLineList(prop.teachingExperience),
      },
      {
        label: 'Research Interests',
        currentVal: formatLineList(cur?.researchInterests),
        proposedVal: formatLineList(prop.researchInterests),
      },
      {
        label: 'Conducted Courses',
        currentVal: formatLineList(cur?.conductedCourses),
        proposedVal: formatLineList(prop.conductedCourses),
      },
      {
        label: 'Active Research Projects',
        currentVal: formatLineList(cur?.activeResearchProjects),
        proposedVal: formatLineList(prop.activeResearchProjects),
      },
      {
        label: 'Awards',
        currentVal: formatLineList(cur?.awards),
        proposedVal: formatLineList(prop.awards),
      },
      {
        label: 'Journal Articles',
        currentVal: formatLineList(cur?.journalArticles),
        proposedVal: formatLineList(prop.journalArticles),
      },
      {
        label: 'Conference Proceedings',
        currentVal: formatLineList(cur?.conferenceProceedings),
        proposedVal: formatLineList(prop.conferenceProceedings),
      },
    ];
    return rows.map((r) => ({ ...r, changed: r.currentVal !== r.proposedVal }));
  }, [inspecting]);

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`${PORTAL_ROLE.calloutTint} px-4 py-3 rounded-lg text-xs font-medium flex items-center justify-between gap-3`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className={`w-4 h-4 ${PORTAL_ROLE.iconBrand} shrink-0`} />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className={`${PORTAL_ROLE.secondary} cursor-pointer`}
            aria-label="Dismiss feedback"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className={`${PORTAL_ROLE.calloutDanger} px-4 py-3 rounded-lg text-xs font-medium flex items-center justify-between gap-3`}
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="opacity-80 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className={`${PORTAL_ROLE.card} rounded-lg p-5 sm:p-6 space-y-5 shadow-2xs`}>
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b ${PORTAL_ROLE.dividerSubtle} pb-4`}>
          <div className="space-y-1">
            <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
              {actorRole === 'chairman' && departmentCode
                ? `${departmentCode} Faculty Directory Profile Approvals`
                : 'Faculty Directory Profile Approvals'}
            </h2>
            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
              {actorRole === 'chairman' && departmentCode
                ? `Inspect ${departmentCode} teacher-submitted edits and new directory profile requests before publishing changes to the live department page.`
                : 'Inspect teacher-submitted edits and new directory profile requests before publishing changes to live public department pages.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadRequests()}
            disabled={loading}
            className={`${PORTAL_ROLE.btnOutline} inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Queue</span>
          </button>
        </div>

        {/* 4-Column KPI Strip */}
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`${PORTAL_ROLE.calloutWarning} rounded-lg px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>
              {actorRole === 'chairman' ? 'Pending Dept Review' : 'Pending Admin Review'}
            </dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {counts.pending}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutTint} rounded-lg px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>
              Approved &amp; Published
            </dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {counts.approved}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutUrgent} rounded-lg px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>
              Declined Requests
            </dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {counts.rejected}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutHonor} rounded-lg px-4 py-3`}>
            <dt className={`text-[11px] font-medium ${PORTAL_ROLE.secondary}`}>
              Total Submissions
            </dt>
            <dd className={`font-mono text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {counts.total}
            </dd>
          </div>
        </dl>

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className={`${PORTAL_ROLE.tabBar} flex flex-wrap items-center gap-1 p-1 rounded-lg`}>
            {(
              [
                { id: 'pending', label: `Pending (${counts.pending})` },
                { id: 'all', label: `All (${counts.total})` },
                { id: 'approved', label: `Approved (${counts.approved})` },
                { id: 'rejected', label: `Declined (${counts.rejected})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === item.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teacher, department, or designation..."
              className={`w-full pl-9 pr-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            />
          </div>
        </div>

        {/* Requests Table */}
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-12 rounded-lg bg-[var(--app-surface-3)] animate-pulse"
              />
            ))}
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className={`${PORTAL_ROLE.cardSubtle} rounded-lg p-8 text-center space-y-1.5`}>
            <UserCheck className={`w-6 h-6 ${PORTAL_ROLE.secondary} mx-auto`} />
            <p className={`text-sm font-medium ${PORTAL_ROLE.heading}`}>
              No faculty profile requests match the active filter
            </p>
            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
              Teacher submissions to update claimed directory profiles or create new entries will appear here for verification.
            </p>
          </div>
        ) : (
          <>
            <div className={`md:hidden rounded-lg border ${PORTAL_ROLE.divider} divide-y ${PORTAL_ROLE.dividerSubtle}`}>
              {filteredRequests.map((reqItem, idx) => (
                <div key={`m-${reqItem.id}`} className={`p-4 space-y-2.5 text-xs ${PORTAL_ROLE.row}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                        #{idx + 1}
                      </span>
                      <span className={`${PORTAL_ROLE.badgeNeutral} inline-block px-2 py-0.5 rounded font-mono font-semibold`}>
                        {reqItem.departmentCode}
                      </span>
                      <span className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                        {reqItem.facultyGroup === 'contractual' ? 'Contractual' : 'Regular'}
                      </span>
                    </div>
                    {reqItem.status === 'pending' ? (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold shrink-0 ${PORTAL_ROLE.badgeWarning}`}>
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending</span>
                      </span>
                    ) : reqItem.status === 'approved' ? (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold shrink-0 ${PORTAL_ROLE.badgeTint}`}>
                        <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
                        <span>Approved</span>
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold shrink-0 ${PORTAL_ROLE.badgeDanger}`}>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Declined</span>
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <p className={`font-semibold text-sm ${PORTAL_ROLE.heading}`}>
                      {reqItem.proposedProfile.name}
                    </p>
                    <p className={`${PORTAL_ROLE.secondary}`}>
                      {reqItem.proposedProfile.designation} ·{' '}
                      {reqItem.requestType === 'create_new'
                        ? 'New Directory Profile'
                        : 'Edit Claimed Profile'}
                    </p>
                    <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} break-all`}>
                      By {reqItem.teacherName} · ID {reqItem.teacherAcademicId} · {reqItem.teacherEmail}
                    </p>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => openInspectModal(reqItem)}
                      className={`w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        reqItem.status === 'pending'
                          ? PORTAL_ROLE.btnPrimary
                          : PORTAL_ROLE.btnOutline
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {reqItem.status === 'pending' ? 'Review & Compare' : 'Inspect Details'}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className={`hidden md:block overflow-x-auto rounded-lg border ${PORTAL_ROLE.divider}`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`${PORTAL_ROLE.tableHead} font-semibold`}>
                    <th className="py-2.5 px-3 w-12 font-mono">S.N</th>
                    <th className="py-2.5 px-3">Teacher Account</th>
                    <th className="py-2.5 px-3">Department &amp; Group</th>
                    <th className="py-2.5 px-3">Request Type</th>
                    <th className="py-2.5 px-3">Proposed Profile</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                  {filteredRequests.map((reqItem, idx) => (
                    <tr
                      key={reqItem.id}
                      className={PORTAL_ROLE.row}
                    >
                      <td className={`py-2.5 px-3 font-mono ${PORTAL_ROLE.secondary} tabular-nums`}>
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <p className={`font-medium ${PORTAL_ROLE.heading}`}>{reqItem.teacherName}</p>
                        <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                          ID {reqItem.teacherAcademicId} · {reqItem.teacherEmail}
                        </p>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`${PORTAL_ROLE.badgeNeutral} inline-block px-2 py-0.5 rounded font-mono font-semibold`}>
                          {reqItem.departmentCode}
                        </span>
                        <p className={`text-[11px] ${PORTAL_ROLE.secondary} mt-0.5`}>
                          {reqItem.facultyGroup === 'contractual'
                            ? 'Contractual Faculty'
                            : 'Regular Faculty'}
                        </p>
                      </td>
                      <td className={`py-2.5 px-3 font-medium ${PORTAL_ROLE.body}`}>
                        {reqItem.requestType === 'create_new'
                          ? 'New Directory Profile'
                          : 'Edit Claimed Profile'}
                      </td>
                      <td className="py-2.5 px-3">
                        <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                          {reqItem.proposedProfile.name}
                        </p>
                        <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>
                          {reqItem.proposedProfile.designation}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {reqItem.status === 'pending' ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending Review</span>
                          </span>
                        ) : reqItem.status === 'approved' ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeTint}`}>
                            <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
                            <span>Approved</span>
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeDanger}`}>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Declined</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openInspectModal(reqItem)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            reqItem.status === 'pending'
                              ? PORTAL_ROLE.btnPrimary
                              : PORTAL_ROLE.btnOutline
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {reqItem.status === 'pending' ? 'Review & Compare' : 'Inspect Details'}
                          </span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Review & Diff Modal */}
      {inspecting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review Faculty Profile Request"
          onClick={() => {
            if (!submittingDecision) {
              setInspecting(null);
              setError(null);
            }
          }}
          className={`fixed inset-0 z-50 ${PORTAL_ROLE.modalBackdrop} flex items-end sm:items-center justify-center p-0 sm:p-4`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`${PORTAL_ROLE.modal} rounded-t-3xl sm:rounded-lg w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden`}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[var(--app-border-strong)]" />
            </div>
            {/* Modal Header */}
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.banner} flex items-start justify-between gap-3 sm:gap-4 shrink-0`}>
              <div className="space-y-0.5 min-w-0">
                <p className={`font-mono text-[11px] font-semibold ${PORTAL_ROLE.secondary}`}>
                  {inspecting.departmentCode} ·{' '}
                  {inspecting.requestType === 'create_new'
                    ? 'New Directory Entry'
                    : 'Claimed Profile Update'}{' '}
                  · Submitted {formatDateTime(inspecting.updatedAt)}
                </p>
                <h3 className={`font-serif text-lg sm:text-xl font-medium ${PORTAL_ROLE.heading} truncate`}>
                  {inspecting.proposedProfile.name} ({inspecting.proposedProfile.designation})
                </h3>
                <p className={`text-xs ${PORTAL_ROLE.secondary} break-all`}>
                  Requested by {inspecting.teacherName} ({inspecting.teacherEmail} · ID{' '}
                  {inspecting.teacherAcademicId})
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(submittingDecision)}
                onClick={() => {
                  setInspecting(null);
                  setError(null);
                }}
                aria-label="Close review modal"
                className={`min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] inline-flex items-center justify-center rounded-xl sm:rounded-lg ${PORTAL_ROLE.chromeBtn} cursor-pointer shrink-0 transition-colors`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 flex-1">
              {error && (
                <div
                  role="alert"
                  className={`${PORTAL_ROLE.calloutDanger} px-4 py-3 rounded-lg text-xs font-medium flex items-center justify-between gap-3`}
                >
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className="opacity-80 hover:opacity-100 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {/* Portrait Comparison */}
              {(inspecting.currentMember?.photoUrl || inspecting.proposedProfile.photoUrl) && (
                <div className={`${PORTAL_ROLE.cardSubtle} grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg p-4`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-16 h-16 rounded-lg border ${PORTAL_ROLE.divider} ${PORTAL_ROLE.card} overflow-hidden shrink-0 flex items-center justify-center`}>
                      {inspecting.currentMember?.photoUrl &&
                      isSafeMediaUrl(inspecting.currentMember.photoUrl) ? (
                        <img
                          src={inspecting.currentMember.photoUrl}
                          alt="Current live portrait"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className={`text-xs ${PORTAL_ROLE.secondary}`}>None</span>
                      )}
                    </div>
                    <div className="text-xs">
                      <p className={`font-semibold ${PORTAL_ROLE.heading}`}>
                        Current Live Portrait
                      </p>
                      <p className={`${PORTAL_ROLE.secondary} font-mono text-[11px] break-all line-clamp-2`}>
                        {inspecting.currentMember?.photoUrl || 'Not set'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-16 h-16 rounded-lg border ${PORTAL_ROLE.divider} ${PORTAL_ROLE.card} overflow-hidden shrink-0 flex items-center justify-center`}>
                      {inspecting.proposedProfile.photoUrl &&
                      isSafeMediaUrl(inspecting.proposedProfile.photoUrl) ? (
                        <img
                          src={inspecting.proposedProfile.photoUrl}
                          alt="Proposed portrait"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className={`text-xs ${PORTAL_ROLE.secondary}`}>None</span>
                      )}
                    </div>
                    <div className="text-xs">
                      <p className={`font-semibold ${PORTAL_ROLE.heading}`}>Proposed Portrait</p>
                      <p className={`${PORTAL_ROLE.secondary} font-mono text-[11px] break-all line-clamp-2`}>
                        {inspecting.proposedProfile.photoUrl || 'Not set'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Field-by-Field Diff */}
              <div className={`md:hidden rounded-lg border ${PORTAL_ROLE.divider} divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                {comparisonRows.map((row) => (
                  <div
                    key={`m-${row.label}`}
                    className={`p-3.5 space-y-2 text-xs ${row.changed ? PORTAL_ROLE.calloutWarning : PORTAL_ROLE.row}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-semibold ${PORTAL_ROLE.heading}`}>{row.label}</span>
                      {row.changed && (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${PORTAL_ROLE.badgeWarning}`}>
                          Modified
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Current Live
                      </p>
                      <p className={`${PORTAL_ROLE.secondary} whitespace-pre-wrap break-words`}>
                        {row.currentVal}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Proposed Submission
                      </p>
                      <p className={`${PORTAL_ROLE.heading} font-medium whitespace-pre-wrap break-words`}>
                        {row.proposedVal}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className={`hidden md:block overflow-x-auto rounded-lg border ${PORTAL_ROLE.divider}`}>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className={`${PORTAL_ROLE.tableHead} font-semibold`}>
                      <th className="py-2.5 px-3 w-44">Profile Field</th>
                      <th className="py-2.5 px-3">Current Live Directory</th>
                      <th className="py-2.5 px-3">Proposed Submission</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                    {comparisonRows.map((row) => (
                      <tr
                        key={row.label}
                        className={row.changed ? PORTAL_ROLE.calloutWarning : PORTAL_ROLE.row}
                      >
                        <td className={`py-2.5 px-3 font-semibold ${PORTAL_ROLE.heading} align-top`}>
                          <span>{row.label}</span>
                          {row.changed && (
                            <span className={`inline-block ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono ${PORTAL_ROLE.badgeWarning}`}>
                              Modified
                            </span>
                          )}
                        </td>
                        <td className={`py-2.5 px-3 ${PORTAL_ROLE.secondary} align-top whitespace-pre-wrap break-words`}>
                          {row.currentVal}
                        </td>
                        <td className={`py-2.5 px-3 ${PORTAL_ROLE.heading} font-medium align-top whitespace-pre-wrap break-words`}>
                          {row.proposedVal}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Admin Note */}
              {inspecting.status === 'pending' ? (
                <label className="block space-y-1.5 text-xs">
                  <span className={`font-semibold ${PORTAL_ROLE.heading}`}>
                    {actorRole === 'chairman'
                      ? 'Department Chairman Decision Note'
                      : 'Administrator Decision Note'}{' '}
                    (optional on approval, required when declining)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Verified against departmental records, or explain requested corrections..."
                    className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                  />
                </label>
              ) : (
                <div className={`${PORTAL_ROLE.cardSubtle} rounded-lg px-4 py-3 text-xs space-y-1`}>
                  <p className={`font-semibold ${PORTAL_ROLE.heading}`}>
                    Finalized Status: {inspecting.status === 'approved' ? 'Approved' : 'Declined'}{' '}
                    {inspecting.reviewedBy ? `by ${inspecting.reviewedBy}` : ''} (
                    {formatDateTime(inspecting.reviewedAt)})
                  </p>
                  <p className={PORTAL_ROLE.secondary}>
                    {inspecting.adminNote || 'No note recorded.'}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className={`px-4 sm:px-6 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:py-4 border-t ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.tableHead} flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 shrink-0`}>
              <button
                type="button"
                disabled={Boolean(submittingDecision)}
                onClick={() => {
                  setInspecting(null);
                  setError(null);
                }}
                className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors`}
              >
                Close
              </button>

              {inspecting.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(submittingDecision)}
                    onClick={() => void handleDecision('reject')}
                    className={`${PORTAL_ROLE.btnDanger} inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>
                      {submittingDecision === 'reject' ? 'Declining...' : 'Decline Request'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(submittingDecision)}
                    onClick={() => void handleDecision('approve')}
                    className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {submittingDecision === 'approve'
                        ? 'Publishing...'
                        : 'Approve & Publish to Directory'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
