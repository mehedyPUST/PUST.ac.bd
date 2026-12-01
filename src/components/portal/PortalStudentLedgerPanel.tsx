'use client';

import { useState } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import { pustApi } from '../../lib/api';
import { deduplicateById } from '../../lib/listKeys';
import { PortalRecordsSkeleton } from '../PustSkeletons';
import type { AuthUser, DepartmentRecord, StudentRecord } from '../../types/pust';
import { PORTAL_ROLE } from './portalTheme';

interface PortalStudentLedgerPanelProps {
  user: AuthUser;
  departments: DepartmentRecord[];
  students: StudentRecord[];
  studentSelf: StudentRecord | null;
  loadingStudents: boolean;
  stuDeptFilter: string;
  stuSessionFilter: string;
  stuSearch: string;
  onDeptFilterChange: (dept: string) => void;
  onSessionFilterChange: (session: string) => void;
  onSearchChange: (q: string) => void;
  onReloadStudents: () => Promise<void>;
}

export function PortalStudentLedgerPanel({
  user,
  departments,
  students,
  studentSelf,
  loadingStudents,
  stuDeptFilter,
  stuSessionFilter,
  stuSearch,
  onDeptFilterChange,
  onSessionFilterChange,
  onSearchChange,
  onReloadStudents,
}: PortalStudentLedgerPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [chairmanNotes, setChairmanNotes] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [disciplinaryStatus, setDisciplinaryStatus] =
    useState<StudentRecord['disciplinaryStatus']>('Clear');
  const [disciplinaryNotes, setDisciplinaryNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canEditRecords = ['admin', 'chairman', 'proctor'].includes(user.role);

  function startEdit(stu: StudentRecord) {
    setEditingId(stu.id);
    setChairmanNotes(stu.chairmanNotes || '');
    setAdminNotes(stu.adminNotes || '');
    setDisciplinaryStatus(stu.disciplinaryStatus || 'Clear');
    setDisciplinaryNotes(stu.disciplinaryNotes || '');
    setFeedback(null);
    setError(null);
  }

  async function saveEdit(stu: StudentRecord) {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await pustApi.updateStudentRecords(stu.id, {
        ...(user.role === 'chairman' || user.role === 'admin' ? { chairmanNotes } : {}),
        ...(user.role === 'admin' ? { adminNotes } : {}),
        ...(user.role === 'proctor' || user.role === 'admin'
          ? { disciplinaryStatus, disciplinaryNotes }
          : {}),
      });
      setEditingId(null);
      setFeedback(`Updated record for ${stu.name} (${stu.academicId}).`);
      await onReloadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save student record.');
    } finally {
      setSaving(false);
    }
  }

  if (user.role === 'student') {
    if (!studentSelf) {
      return (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
          <div className={`border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
            <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
              Student Academic Dossier
            </h2>
            <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
              {loadingStudents
                ? 'Syncing your official academic, residential, and clearance standing...'
                : 'No academic dossier record matched your session yet.'}
            </p>
          </div>
          {loadingStudents && <PortalRecordsSkeleton rows={3} />}
        </div>
      );
    }
    return (
      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-5 shadow-2xs`}>
        <div className={`border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
          <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
            Student Academic Dossier
          </h2>
          <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
            Official academic, residential, and clearance standing recorded on PUST servers.
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className={`p-4 rounded-lg ${PORTAL_ROLE.calloutHonor}`}>
            <dt className={`${PORTAL_ROLE.secondary} font-medium`}>Full Name</dt>
            <dd className={`font-semibold text-sm ${PORTAL_ROLE.heading} mt-0.5`}>
              {studentSelf.name}
            </dd>
          </div>
          <div className={`p-4 rounded-lg ${PORTAL_ROLE.calloutMetric}`}>
            <dt className={`${PORTAL_ROLE.secondary} font-medium`}>Academic ID &amp; Session</dt>
            <dd className={`font-mono font-semibold text-sm ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {studentSelf.academicId} · {studentSelf.session}
            </dd>
          </div>
          <div className={`p-4 rounded-lg ${PORTAL_ROLE.calloutWarning}`}>
            <dt className={`${PORTAL_ROLE.secondary} font-medium`}>Department</dt>
            <dd className={`font-semibold text-sm ${PORTAL_ROLE.heading} mt-0.5`}>
              {studentSelf.departmentCode}
            </dd>
          </div>
          <div className={`p-4 rounded-lg ${PORTAL_ROLE.calloutUrgent}`}>
            <dt className={`${PORTAL_ROLE.secondary} font-medium`}>Completed Semesters &amp; CGPA</dt>
            <dd className={`font-mono font-semibold text-sm ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {studentSelf.completedSemesters} Semesters · CGPA {studentSelf.cgpa.toFixed(2)}
            </dd>
          </div>
          <div className={`p-4 rounded-lg ${PORTAL_ROLE.cardSubtle}`}>
            <dt className={`${PORTAL_ROLE.secondary} font-medium`}>Hall &amp; Seat Allotment</dt>
            <dd className={`font-semibold text-sm ${PORTAL_ROLE.heading} mt-0.5`}>
              {studentSelf.hallName} · {studentSelf.seatNumber}
            </dd>
          </div>
          <div className={`p-4 rounded-lg ${PORTAL_ROLE.calloutTint}`}>
            <dt className={`${PORTAL_ROLE.secondary} font-medium`}>Proctorial Conduct</dt>
            <dd className={`font-semibold text-sm ${PORTAL_ROLE.heading} mt-0.5`}>
              {studentSelf.disciplinaryStatus}
            </dd>
          </div>
        </dl>

        {studentSelf.admissionDocuments.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className={`text-xs font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
              Verified Admission Documents
            </h3>
            <ul className={`list-disc list-inside text-xs ${PORTAL_ROLE.body} space-y-1`}>
              {studentSelf.admissionDocuments.map((doc, i) => (
                <li key={`${doc}-${i}`}>{doc}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const hasActiveFilters =
    Boolean(stuSearch.trim()) ||
    stuSessionFilter !== 'ALL' ||
    (user.role !== 'chairman' && user.role !== 'teacher' && stuDeptFilter !== 'ALL');

  return (
    <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
        <div>
          <h2 className={`font-serif text-xl font-medium ${PORTAL_ROLE.heading}`}>
            University Student Database ({students.length})
          </h2>
          <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
            Search combined student academic profiles, residential allocations, and conduct status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSessionFilterChange('ALL');
                if (user.role !== 'chairman' && user.role !== 'teacher') {
                  onDeptFilterChange('ALL');
                }
              }}
              className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} text-xs font-medium cursor-pointer`}
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onReloadStudents()}
            disabled={loadingStudents}
            className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnNeutral} text-xs font-medium cursor-pointer`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStudents ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`p-3 rounded-lg ${PORTAL_ROLE.calloutTint} text-xs`}>
          {feedback}
        </div>
      )}
      {error && (
        <div className={`p-3 rounded-lg ${PORTAL_ROLE.calloutDanger} text-xs`}>
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="relative">
          <Search
            className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`}
          />
          <input
            type="search"
            enterKeyHint="search"
            value={stuSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, ID, or email..."
            className={`w-full min-h-[44px] sm:min-h-0 pl-9 pr-8 py-2 rounded-lg ${PORTAL_ROLE.input}`}
          />
          {stuSearch && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear student search"
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md ${PORTAL_ROLE.secondary} hover:text-[var(--app-heading)] cursor-pointer`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <select
          value={stuDeptFilter}
          disabled={user.role === 'chairman' || user.role === 'teacher'}
          onChange={(e) => onDeptFilterChange(e.target.value)}
          className={`min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
        >
          <option value="ALL">All Departments</option>
          {deduplicateById(departments).map((d, idx) => (
            <option key={d.id || `dept-${idx}`} value={d.code}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={stuSessionFilter === 'ALL' ? '' : stuSessionFilter}
          onChange={(e) => onSessionFilterChange(e.target.value.trim() || 'ALL')}
          placeholder="Filter session (e.g. 2022-23)"
          className={`min-h-[44px] sm:min-h-0 px-3 py-2 font-mono rounded-lg ${PORTAL_ROLE.input}`}
        />
      </div>

      {students.length === 0 ? (
        <p className={`text-xs ${PORTAL_ROLE.secondary} p-4 rounded-lg ${PORTAL_ROLE.cardSubtle}`}>
          No student records match your current filter.
        </p>
      ) : (
        <div className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-lg ${PORTAL_ROLE.card} overflow-hidden text-xs`}>
          {deduplicateById(students).map((stu, idx) => (
            <div
              key={stu.id || `stu-${idx}`}
              className={`p-4 space-y-3 ${editingId === stu.id ? PORTAL_ROLE.rowSelected : PORTAL_ROLE.row}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className={`font-semibold text-sm ${PORTAL_ROLE.heading} flex flex-wrap items-center gap-2`}>
                    <span>{stu.name}</span>
                    <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold ${PORTAL_ROLE.badgeTint} tabular-nums`}>
                      {stu.academicId}
                    </span>
                  </p>
                  <p className={`font-mono ${PORTAL_ROLE.body} tabular-nums`}>
                    {stu.departmentCode} · Session {stu.session} · Sem {stu.currentSemester} · CGPA{' '}
                    {stu.cgpa.toFixed(2)} · {stu.hallName} ({stu.seatNumber})
                  </p>
                  <p className={PORTAL_ROLE.secondary}>
                    Conduct: <strong className={PORTAL_ROLE.heading}>{stu.disciplinaryStatus}</strong> ·{' '}
                    {stu.disciplinaryNotes}
                  </p>
                  {stu.chairmanNotes && (
                    <p className={PORTAL_ROLE.secondary}>
                      Chairman Note: <span className={PORTAL_ROLE.body}>{stu.chairmanNotes}</span>
                    </p>
                  )}
                  {stu.adminNotes && (
                    <p className={PORTAL_ROLE.secondary}>
                      Admin Note: <span className={PORTAL_ROLE.body}>{stu.adminNotes}</span>
                    </p>
                  )}
                </div>
                {canEditRecords && (
                  <button
                    type="button"
                    onClick={() => {
                      if (editingId === stu.id) {
                        setEditingId(null);
                        setError(null);
                      } else {
                        startEdit(stu);
                      }
                    }}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg ${PORTAL_ROLE.btnOutline} font-medium cursor-pointer sm:whitespace-nowrap text-center`}
                  >
                    {editingId === stu.id ? 'Close' : 'Update Notes / Conduct'}
                  </button>
                )}
              </div>

              {editingId === stu.id && (
                <div className={`pt-3 border-t ${PORTAL_ROLE.divider} grid grid-cols-1 sm:grid-cols-2 gap-3`}>
                  {(user.role === 'chairman' || user.role === 'admin') && (
                    <div>
                      <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                        Chairman Notes
                      </label>
                      <input
                        type="text"
                        value={chairmanNotes}
                        onChange={(e) => setChairmanNotes(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                      />
                    </div>
                  )}
                  {user.role === 'admin' && (
                    <div>
                      <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                        Admin Notes
                      </label>
                      <input
                        type="text"
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                      />
                    </div>
                  )}
                  {(user.role === 'proctor' || user.role === 'admin') && (
                    <>
                      <div>
                        <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                          Disciplinary Status
                        </label>
                        <select
                          value={disciplinaryStatus}
                          onChange={(e) =>
                            setDisciplinaryStatus(
                              e.target.value as StudentRecord['disciplinaryStatus']
                            )
                          }
                          className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                        >
                          <option value="Clear">Clear</option>
                          <option value="Warning">Warning</option>
                          <option value="Under Review">Under Review</option>
                        </select>
                      </div>
                      <div>
                        <label className={`block font-medium ${PORTAL_ROLE.body} mb-1`}>
                          Disciplinary Notes
                        </label>
                        <input
                          type="text"
                          value={disciplinaryNotes}
                          onChange={(e) => setDisciplinaryNotes(e.target.value)}
                          className={`w-full px-3 py-2 rounded-lg ${PORTAL_ROLE.input}`}
                        />
                      </div>
                    </>
                  )}
                  <div className="sm:col-span-2 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setEditingId(null);
                        setError(null);
                      }}
                      className={`${PORTAL_ROLE.btnNeutral} min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg font-medium cursor-pointer`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void saveEdit(stu)}
                      className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg font-semibold cursor-pointer`}
                    >
                      {saving ? 'Saving...' : 'Save Student Record'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
