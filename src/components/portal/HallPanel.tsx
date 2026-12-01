'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CreditCard, Printer, Search, X } from 'lucide-react';
import { pustApi } from '../../lib/api';
import { deduplicateById } from '../../lib/listKeys';
import { usePust } from '../PustContext';
import { PortalRecordsSkeleton } from '../PustSkeletons';
import { DigitalCheckoutModal, type CheckoutTarget } from './DigitalCheckoutModal';
import { DigitalDocumentModal, type DigitalDocumentData } from './DigitalDocumentModal';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AuthUser,
  HallApplicationRecord,
  HallCircularRecord,
  HallDueRecord,
  PaymentGatewayConfig,
} from '../../types/pust';

const HALL_OPTIONS = [
  { value: 'July 06 Hall', label: 'July 06 Hall (Male Hall-1)' },
  { value: 'Male Hall-1', label: 'Male Hall-1 (July 06 Hall)' },
  { value: 'Male Hall-2', label: 'Male Hall-2 (Swadhinota Hall)' },
  { value: 'Female Hall-1', label: 'Female Hall-1 (Matribhasha Hall)' },
  { value: 'Female Hall-2', label: 'Female Hall-2 (Ganatantra Hall)' },
];

const HALL_NAMES = HALL_OPTIONS.map((o) => o.value);

interface HallPanelProps {
  user: AuthUser;
}

export function HallPanel({ user }: HallPanelProps) {
  const { navigateTo } = usePust();
  const [circulars, setCirculars] = useState<HallCircularRecord[]>([]);
  const [applications, setApplications] = useState<HallApplicationRecord[]>([]);
  const [dues, setDues] = useState<HallDueRecord[]>([]);
  const [gateways, setGateways] = useState<PaymentGatewayConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [activeDoc, setActiveDoc] = useState<DigitalDocumentData | null>(null);

  // Student application state
  const [applyCircularId, setApplyCircularId] = useState('');
  const [applyStatement, setApplyStatement] = useState('');

  const defaultHall = HALL_NAMES.includes(user.hallAffiliation)
    ? user.hallAffiliation
    : 'July 06 Hall';

  // Hall Officer circular creation
  const [hallName, setHallName] = useState(defaultHall);
  const [circTitle, setCircTitle] = useState('');
  const [vacantSeats, setVacantSeats] = useState(25);
  const [deadline, setDeadline] = useState('2026-12-20');
  const [circDesc, setCircDesc] = useState('');

  // Hall seat review & reassignment state
  const [seatInputs, setSeatInputs] = useState<Record<string, { seat: string; note: string }>>({});

  // Hall Due creation state
  const [dueAcademicId, setDueAcademicId] = useState('');
  const [dueHallName, setDueHallName] = useState(defaultHall);
  const [dueFeeTitle, setDueFeeTitle] = useState('Semester Residential & Dining Fee');
  const [dueAmount, setDueAmount] = useState(1250);
  const [hallSearch, setHallSearch] = useState('');
  const [appFilter, setAppFilter] = useState<'all' | 'pending' | 'accepted'>('all');
  const [dueFilter, setDueFilter] = useState<'all' | 'unpaid' | 'cleared'>('all');

  const initializedHallCircularRef = useRef(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pustApi.getHallsOverview();
      const nextCirculars = deduplicateById(data.circulars || []);
      setCirculars(nextCirculars);
      setApplications(deduplicateById(data.applications || []));
      setDues(deduplicateById(data.dues || []));
      setGateways(deduplicateById(data.gateways || []));
      if (nextCirculars.length > 0 && !initializedHallCircularRef.current) {
        initializedHallCircularRef.current = true;
        setApplyCircularId(nextCirculars[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hall records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handlePublishCircular(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await pustApi.createHallCircular({
        hallName,
        title: circTitle,
        vacantSeats: Number(vacantSeats),
        deadline,
        description: circDesc,
      });
      setFeedback(`Published vacancy circular for ${hallName}.`);
      setCircTitle('');
      setCircDesc('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish circular.');
    }
  }

  async function handleApplyHall(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await pustApi.applyHall({ circularId: applyCircularId, statement: applyStatement });
      setFeedback('Hall seat application submitted.');
      setApplyStatement('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply.');
    }
  }

  async function handleReviewHallApp(
    app: HallApplicationRecord,
    status: 'accepted' | 'rejected'
  ) {
    setError(null);
    setFeedback(null);
    const input = seatInputs[app.id] || {
      seat: 'Room 304 · Bed B',
      note: 'Verified departmental standing and seat availability.',
    };
    try {
      await pustApi.reviewHallApp(app.id, {
        status,
        reviewNote: input.note,
        assignedSeat: status === 'accepted' ? input.seat : undefined,
      });
      setFeedback(`Updated hall application for ${app.academicId}.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to review hall application.');
    }
  }

  async function handleReassignSeat(app: HallApplicationRecord) {
    setError(null);
    setFeedback(null);
    const input = seatInputs[app.id];
    if (!input?.seat?.trim()) {
      setError('Enter the new seat number before reassigning.');
      return;
    }
    try {
      await pustApi.reassignHallSeat(app.id, {
        assignedSeat: input.seat,
        note: input.note || 'Hall seat reassigned by Provost office.',
      });
      setFeedback(`Seat reassigned for ${app.academicId} (history preserved).`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reassign seat.');
    }
  }

  async function handleCreateDue(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await pustApi.createHallDue({
        academicId: dueAcademicId,
        hallName: dueHallName,
        feeTitle: dueFeeTitle,
        amountBdt: Number(dueAmount),
      });
      setFeedback(`Issued Hall fee due for ${dueAcademicId}.`);
      setDueAcademicId('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create hall due.');
    }
  }

  async function handleClearDue(due: HallDueRecord) {
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.clearHallDue(due.id);
      setFeedback(`Generated Hall Financial Clearance ${res.due.clearanceRef ?? ''}.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate clearance.');
    }
  }

  function openClearanceModal(d: HallDueRecord) {
    if (!d.clearanceRef) return;
    setActiveDoc({
      kind: 'hall_clearance',
      serialCode: d.clearanceRef,
      title: 'Official Hall Financial Clearance',
      subtitle: `${d.hallName} · Provost Office Clearance Record`,
      holderName: d.studentName,
      academicId: d.academicId,
      departmentCode: user.departmentCode || 'PUST',
      issuedAt: d.clearedAt || new Date().toISOString().slice(0, 10),
      issuedBy: d.clearedBy || `${d.hallName} Office`,
      statusLabel: d.status,
      rows: [
        { label: 'Clearance Reference', value: d.clearanceRef },
        { label: 'Residential Hall', value: d.hallName },
        { label: 'Fee Description', value: d.feeTitle },
        { label: 'Settled Amount', value: `BDT ${d.amountBdt.toLocaleString('en-US')}` },
        {
          label: 'Payment & Receipt',
          value: d.receiptNo
            ? `${d.receiptNo} (${d.paymentMethod || 'Digital'} · ${d.paymentRef || ''})`
            : `${d.paymentMethod || 'Treasury'} (${d.paymentRef || 'Verified'})`,
        },
      ],
      footerNote:
        'Exam registration systems recognize this Hall Financial Clearance automatically.',
    });
  }

  const normalizedSearch = hallSearch.trim().toLowerCase();
  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      if (appFilter !== 'all' && a.status !== appFilter) return false;
      if (!normalizedSearch) return true;
      return (
        a.studentName.toLowerCase().includes(normalizedSearch) ||
        a.academicId.toLowerCase().includes(normalizedSearch) ||
        a.hallName.toLowerCase().includes(normalizedSearch) ||
        (a.assignedSeat || '').toLowerCase().includes(normalizedSearch)
      );
    });
  }, [applications, appFilter, normalizedSearch]);

  const filteredDues = useMemo(() => {
    return dues.filter((d) => {
      if (dueFilter === 'unpaid' && d.status === 'Cleared') return false;
      if (dueFilter === 'cleared' && d.status !== 'Cleared') return false;
      if (!normalizedSearch) return true;
      return (
        d.studentName.toLowerCase().includes(normalizedSearch) ||
        d.academicId.toLowerCase().includes(normalizedSearch) ||
        d.feeTitle.toLowerCase().includes(normalizedSearch) ||
        d.hallName.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [dues, dueFilter, normalizedSearch]);

  const pendingApps = applications.filter((a) => a.status === 'pending').length;
  const unclearedDues = dues.filter((d) => d.status !== 'Cleared').length;

  return (
    <div className="space-y-6">
      {/* Role-Specific Header Banner */}
      <div className={`${PORTAL_ROLE.banner} rounded-2xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4`}>
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold text-[var(--app-accent-text)]">
            {user.role === 'student'
              ? `Residential Affiliation · ${user.hallAffiliation}`
              : 'Residential Hall Administration & Financial Clearance'}
          </p>
          <h2 className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading} leading-snug text-balance`}>
            {user.role === 'student'
              ? 'My Hall Seat Allocation, Vacancies & Financial Dues'
              : user.role === 'hall' && user.hallAffiliation
              ? `${user.hallAffiliation} — Seats, History & Clearances`
              : 'PUST Residential Halls — Seats, History & Clearances'}
          </h2>
        </div>
        <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums lg:whitespace-nowrap shrink-0`}>
          {circulars.length} vacancy circular(s) · {pendingApps} pending app(s) · {unclearedDues}{' '}
          uncleared due(s)
        </p>
      </div>

      {error && (
        <div className={`${PORTAL_ROLE.calloutDanger} p-3.5 rounded-xl text-sm`}>
          {error}
        </div>
      )}
      {feedback && (
        <div className={`${PORTAL_ROLE.calloutTint} p-3.5 rounded-xl text-sm`}>
          {feedback}
        </div>
      )}

      {(user.role === 'hall' || user.role === 'admin') && (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs`}>
          <div className="relative flex-1 max-w-md">
            <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
            <input
              type="search"
              enterKeyHint="search"
              value={hallSearch}
              onChange={(e) => setHallSearch(e.target.value)}
              placeholder="Search resident name, Academic ID, seat, or fee..."
              className={`w-full min-h-[44px] sm:min-h-0 pl-9 pr-8 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            />
            {hallSearch && (
              <button
                type="button"
                onClick={() => setHallSearch('')}
                aria-label="Clear hall search"
                className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md ${PORTAL_ROLE.secondary} hover:text-[var(--app-heading)] cursor-pointer`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
            {filteredApplications.length} application(s) · {filteredDues.length} due record(s)
          </p>
        </div>
      )}

      {/* Hall Office Vacancy Circular Publisher */}
      {(user.role === 'hall' || user.role === 'admin') && (
        <form
          onSubmit={handlePublishCircular}
          className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}
        >
          <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
            Publish Hall Seat Vacancy Circular
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={hallName}
              onChange={(e) => setHallName(e.target.value)}
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
            >
              {HALL_OPTIONS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={circTitle}
              onChange={(e) => setCircTitle(e.target.value)}
              placeholder="Circular Title"
              className={`min-h-[44px] sm:min-h-0 sm:col-span-2 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
            />
            <input
              type="number"
              min={1}
              required
              value={vacantSeats}
              onChange={(e) => setVacantSeats(Number(e.target.value))}
              placeholder="Vacant Seats"
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
            />
            <input
              type="text"
              required
              value={circDesc}
              onChange={(e) => setCircDesc(e.target.value)}
              placeholder="Eligibility criteria and allotment note..."
              className={`min-h-[44px] sm:min-h-0 sm:col-span-3 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
            />
          </div>
          <button
            type="submit"
            className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 px-5 py-2 text-sm font-medium rounded-lg cursor-pointer`}
          >
            Publish Hall Circular
          </button>
        </form>
      )}

      {/* Active Vacancy Circulars */}
      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
        <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
          Open Hall Seat Vacancy Circulars
        </h3>
        {circulars.length === 0 ? (
          <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No open hall seat circulars currently active.</p>
        ) : (
          <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.cardSubtle} overflow-hidden`}>
            {circulars.map((c, idx) => (
              <div key={c.id || `hall-circ-${idx}`} className={`p-4 space-y-1.5 ${PORTAL_ROLE.row}`}>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                  <span className={`px-2 py-0.5 rounded font-semibold ${PORTAL_ROLE.badgeMetric}`}>
                    {c.hallName}
                  </span>
                  <span className={PORTAL_ROLE.secondary}>
                    {c.vacantSeats} Vacant Seats · Deadline {c.deadline}
                  </span>
                </div>
                <p className={`font-serif text-base font-medium ${PORTAL_ROLE.heading}`}>{c.title}</p>
                <p className={`text-xs ${PORTAL_ROLE.body}`}>{c.description}</p>
              </div>
            ))}
          </div>
        )}

        {user.role === 'student' && circulars.length > 0 && (
          <form onSubmit={handleApplyHall} className={`pt-4 border-t ${PORTAL_ROLE.dividerSubtle} space-y-3`}>
            <p className={`font-mono text-xs uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
              Apply for Residential Hall Seat
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={applyCircularId}
                onChange={(e) => setApplyCircularId(e.target.value)}
                className={`px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
              >
                {circulars.map((c, idx) => (
                  <option key={c.id || `hall-circ-opt-${idx}`} value={c.id}>
                    {c.hallName} — {c.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={applyStatement}
                onChange={(e) => setApplyStatement(e.target.value)}
                placeholder="State residential need, permanent district, and semester standing..."
                className={`sm:col-span-2 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
              />
            </div>
            <button
              type="submit"
              className={`${PORTAL_ROLE.btnPrimary} px-5 py-2 text-sm font-medium rounded-lg cursor-pointer`}
            >
              Submit Hall Seat Application
            </button>
          </form>
        )}
      </div>

      {/* Seat Applications & Full Seat Change History */}
      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
            Hall Seat Applications &amp; Retained Seat History ({filteredApplications.length})
          </h3>
          {(user.role === 'hall' || user.role === 'admin') && (
            <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}>
              {(
                [
                  { id: 'all', label: `All (${applications.length})` },
                  { id: 'pending', label: `Pending (${pendingApps})` },
                  { id: 'accepted', label: `Allotted (${applications.filter((a) => a.status === 'accepted').length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAppFilter(tab.id)}
                  className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                    appFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {loading ? (
          <PortalRecordsSkeleton rows={3} />
        ) : filteredApplications.length === 0 ? (
          <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No hall seat applications match this view.</p>
        ) : (
          <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.card} overflow-hidden`}>
            {filteredApplications.map((app, idx) => {
              const input = seatInputs[app.id] || { seat: app.assignedSeat || 'Room 204 · Bed A', note: '' };
              const statusBadge =
                app.status === 'accepted'
                  ? PORTAL_ROLE.badgeTint
                  : app.status === 'rejected'
                    ? PORTAL_ROLE.badgeDanger
                    : PORTAL_ROLE.badgeWarning;

              return (
                <div key={app.id || `hall-app-${idx}`} className={`p-4 space-y-3 ${PORTAL_ROLE.row}`}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <div className="space-y-1">
                      <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                        {app.studentName} · <span className="font-mono">{app.academicId}</span> (
                        {app.departmentCode})
                      </p>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                        <span className={`px-2 py-0.5 rounded font-semibold ${statusBadge}`}>
                          {app.status.toUpperCase()}
                        </span>
                        <span className={PORTAL_ROLE.secondary}>
                          {app.hallName}
                          {app.assignedSeat ? ` · Current Seat: ${app.assignedSeat}` : ''}
                        </span>
                      </div>
                      <p className={`text-xs ${PORTAL_ROLE.body} mt-1`}>{app.statement}</p>
                    </div>
                  </div>

                  {app.seatHistory.length > 0 && (
                    <div className={`${PORTAL_ROLE.calloutMetric} rounded-xl p-3.5 text-xs space-y-1`}>
                      <p className={`font-mono font-semibold uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                        Retained Seat Change History
                      </p>
                      {app.seatHistory.map((h, i) => (
                        <p key={`${h.assignedAt}-${i}`} className={`font-mono ${PORTAL_ROLE.body}`}>
                          {h.seatNumber} — {h.note} ({h.assignedBy}, {h.assignedAt.slice(0, 10)})
                        </p>
                      ))}
                    </div>
                  )}

                  {(user.role === 'hall' || user.role === 'admin') && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2">
                      <input
                        type="text"
                        value={input.seat}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({
                            ...prev,
                            [app.id]: { ...input, seat: e.target.value },
                          }))
                        }
                        placeholder="Room & Bed (e.g. Room 304 · Bed B)"
                        className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs rounded-lg ${PORTAL_ROLE.input}`}
                      />
                      <input
                        type="text"
                        value={input.note}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({
                            ...prev,
                            [app.id]: { ...input, note: e.target.value },
                          }))
                        }
                        placeholder="Allotment / Reassignment Note"
                        className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs rounded-lg ${PORTAL_ROLE.input}`}
                      />
                      {app.status === 'pending' ? (
                        <div className="flex flex-wrap gap-2 md:col-span-2">
                          <button
                            type="button"
                            onClick={() => handleReviewHallApp(app, 'accepted')}
                            className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
                          >
                            Approve &amp; Allot Seat
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewHallApp(app, 'rejected')}
                            className={`${PORTAL_ROLE.btnDanger} min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap`}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleReassignSeat(app)}
                          className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
                        >
                          Update / Reassign Seat
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hall Financial Dues & Digital Checkout + Clearances */}
      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-5 shadow-2xs`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Hall Dues, Fee Checkout &amp; Financial Clearances ({filteredDues.length})
            </h3>
            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
              Examination form fill-up automatically verifies that all Hall dues are cleared.
            </p>
          </div>
          {(user.role === 'hall' || user.role === 'admin') && (
            <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}>
              {(
                [
                  { id: 'all', label: `All (${dues.length})` },
                  { id: 'unpaid', label: `Uncleared (${unclearedDues})` },
                  { id: 'cleared', label: `Cleared (${dues.length - unclearedDues})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDueFilter(tab.id)}
                  className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                    dueFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {(user.role === 'hall' || user.role === 'admin') && (
          <form
            onSubmit={handleCreateDue}
            className={`${PORTAL_ROLE.cardSubtle} grid grid-cols-1 sm:grid-cols-5 gap-3 rounded-xl p-4`}
          >
            <input
              type="text"
              required
              value={dueAcademicId}
              onChange={(e) => setDueAcademicId(e.target.value)}
              placeholder="Academic ID"
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            />
            <select
              value={dueHallName}
              onChange={(e) => setDueHallName(e.target.value)}
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            >
              {HALL_OPTIONS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={dueFeeTitle}
              onChange={(e) => setDueFeeTitle(e.target.value)}
              placeholder="Fee Title"
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            />
            <input
              type="number"
              min={50}
              required
              value={dueAmount}
              onChange={(e) => setDueAmount(Number(e.target.value))}
              className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            />
            <button
              type="submit"
              className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap`}
            >
              Issue Hall Due
            </button>
          </form>
        )}

        {loading ? (
          <PortalRecordsSkeleton rows={2} />
        ) : filteredDues.length === 0 ? (
          <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No residential Hall dues match this view.</p>
        ) : (
          <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.card} overflow-hidden`}>
            {filteredDues.map((d, idx) => {
              const dueBadge =
                d.status === 'Cleared'
                  ? PORTAL_ROLE.badgeTint
                  : d.status === 'Payment Submitted'
                    ? PORTAL_ROLE.badgeWarning
                    : PORTAL_ROLE.badgeUrgent;

              return (
                <div key={d.id || `hall-due-${idx}`} className={`p-4 space-y-2 ${PORTAL_ROLE.row}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div className="space-y-1">
                      <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                        {d.feeTitle} · {d.hallName}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                        <span className={PORTAL_ROLE.secondary}>
                          {d.studentName} ({d.academicId}) · ৳{d.amountBdt.toLocaleString('en-US')}
                        </span>
                        <span className={`px-2 py-0.5 rounded font-semibold ${dueBadge}`}>
                          {d.status}
                        </span>
                        {d.receiptNo && (
                          <span className={PORTAL_ROLE.secondary}>Receipt: {d.receiptNo}</span>
                        )}
                        {d.clearanceRef && (
                          <span className={PORTAL_ROLE.secondary}>Clearance: {d.clearanceRef}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {user.role === 'student' && d.status === 'Unpaid' && (
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutTarget({
                              targetType: 'hall_due',
                              targetId: d.id,
                              title: d.feeTitle,
                              subtitle: `${d.hallName} · Academic ID ${d.academicId}`,
                              amountBdt: d.amountBdt,
                            })
                          }
                          className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
                        >
                          <CreditCard className="w-3.5 h-3.5 shrink-0" />
                          Pay Online (৳{d.amountBdt.toLocaleString('en-US')})
                        </button>
                      )}

                      {(user.role === 'hall' || user.role === 'admin') && d.status !== 'Cleared' && (
                        <button
                          type="button"
                          onClick={() => handleClearDue(d)}
                          className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
                        >
                          Confirm &amp; Issue Clearance
                        </button>
                      )}

                      {d.status === 'Cleared' && d.clearanceRef && (
                        <button
                          type="button"
                          onClick={() => openClearanceModal(d)}
                          className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
                        >
                          <Printer className="w-3.5 h-3.5 shrink-0" />
                          Print Hall Clearance
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <DigitalCheckoutModal
        target={checkoutTarget}
        gateways={gateways}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={async (receipt, updatedTarget, meta) => {
          const updatedDue = updatedTarget as HallDueRecord | undefined;
          setFeedback(
            meta?.autoCleared || updatedDue?.status === 'Cleared'
              ? `Payment ${receipt.receiptNo} verified via ${receipt.gatewayName}. Hall Clearance ${
                  updatedDue?.clearanceRef || ''
                } auto-issued and examinations unlocked.`
              : `Payment ${receipt.receiptNo} verified via ${receipt.gatewayName}. Awaiting Hall Office clearance confirmation.`
          );
          await refresh();
        }}
      />

      <DigitalDocumentModal
        doc={activeDoc}
        onClose={() => setActiveDoc(null)}
        onOpenVerify={(code) => navigateTo(`/verify?code=${encodeURIComponent(code)}`)}
      />
    </div>
  );
}
