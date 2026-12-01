'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { deduplicateById } from '../../lib/listKeys';
import { usePust } from '../PustContext';
import { PortalRecordsSkeleton } from '../PustSkeletons';
import { DigitalCheckoutModal, type CheckoutTarget } from './DigitalCheckoutModal';
import { DigitalDocumentModal, type DigitalDocumentData } from './DigitalDocumentModal';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AuthUser,
  CertificateApplicationRecord,
  ClearanceOfficeKey,
  FeeConfig,
  PaymentGatewayConfig,
  StudentRecord,
} from '../../types/pust';

const OFFICE_KEYS: ClearanceOfficeKey[] = ['chairman', 'hall', 'library', 'proctor'];

interface CertificatePanelProps {
  user: AuthUser;
}

export function CertificatePanel({ user }: CertificatePanelProps) {
  const { navigateTo } = usePust();
  const [applications, setApplications] = useState<CertificateApplicationRecord[]>([]);
  const [feeConfig, setFeeConfig] = useState<FeeConfig>({
    certificateFeeBdt: 1500,
    defaultExamFeeBdt: 1450,
  });
  const [gateways, setGateways] = useState<PaymentGatewayConfig[]>([]);
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'issued'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Digital Checkout & Verified Document Modals
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [activeDoc, setActiveDoc] = useState<DigitalDocumentData | null>(null);

  // Student Certificate Type
  const [certType, setCertType] =
    useState<CertificateApplicationRecord['certificateType']>('Temporary Certificate');

  // Office Review Notes & Resubmission Notes
  const [officeNotes, setOfficeNotes] = useState<Record<string, string>>({});
  const [resubmitNotes, setResubmitNotes] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pustApi.getCertificatesOverview();
      setApplications(deduplicateById(data.applications || []));
      setFeeConfig(data.feeConfig);
      setGateways(deduplicateById(data.gateways || []));
      setStudent(data.student);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load certificate workflow.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function handleOpenCertificateCheckout() {
    setError(null);
    setFeedback(null);
    setCheckoutTarget({
      targetType: 'certificate',
      certificateType: certType,
      title: certType,
      subtitle: 'Initiates 4-Office Independent Graduation Clearances (Chairman · Hall · Library · Proctor)',
      amountBdt: feeConfig.certificateFeeBdt,
    });
  }

  async function handleOfficeDecision(appId: string, decision: 'approved' | 'declined') {
    setError(null);
    setFeedback(null);
    const note =
      officeNotes[appId]?.trim() ||
      (decision === 'approved'
        ? 'All office records and dues cleared.'
        : 'Pending departmental or office clearance verification.');
    try {
      const res = await pustApi.reviewCertificateOffice(appId, { decision, note });
      setFeedback(
        res.autoIssued && res.application.certificateSerial
          ? `Recorded ${decision} office clearance — all 4 offices cleared and certificate ${res.application.certificateSerial} auto-issued.`
          : `Recorded ${decision} office clearance for application.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update office clearance.');
    }
  }

  async function handleResubmit(appId: string, office: ClearanceOfficeKey) {
    setError(null);
    setFeedback(null);
    const key = `${appId}-${office}`;
    const note = resubmitNotes[key]?.trim();
    if (!note) {
      setError('Provide your resolution note before resubmitting to the declined office.');
      return;
    }
    try {
      await pustApi.resubmitCertificateOffice(appId, { office, note });
      setFeedback(`Resubmitted resolution to ${office.toUpperCase()} Office.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resubmit clearance.');
    }
  }

  async function handleAdminFinal(appId: string, decision: 'approved' | 'rejected') {
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.finalAdminCertificate(appId, {
        decision,
        adminNote: officeNotes[appId] || 'All 4 clearances verified by Admin Office.',
        physicalCollected: decision === 'approved',
      });
      setFeedback(
        decision === 'approved'
          ? `Issued Digital ${res.application.certificateType} ${
              res.application.certificateSerial ?? ''
            }.`
          : 'Declined certificate final issuance.'
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete final verification.');
    }
  }

  function openCertificateDocument(app: CertificateApplicationRecord) {
    if (!app.certificateSerial) return;
    setActiveDoc({
      kind: 'certificate',
      serialCode: app.certificateSerial,
      verificationHash: app.verificationHash,
      title: `Official ${app.certificateType}`,
      subtitle: 'Academic Credential · 4-Office Clearances & Registrar Verification Complete',
      holderName: app.studentName,
      academicId: app.academicId,
      departmentCode: app.departmentCode,
      session: app.session,
      issuedAt: app.issuedAt || app.createdAt.slice(0, 10),
      issuedBy: 'Central Academic Administration & Controller of Examinations',
      statusLabel: 'Verified & Authentic',
      rows: [
        { label: 'Credential Type', value: app.certificateType },
        {
          label: 'Fee & Receipt',
          value: `BDT ${app.feeBdt.toLocaleString('en-US')} via ${app.paymentMethod} (${
            app.receiptNo || app.transactionId
          })`,
        },
        ...OFFICE_KEYS.map((k) => ({
          label: app.clearances[k].officeLabel,
          value: `${app.clearances[k].status.toUpperCase()} — ${app.clearances[k].note}`,
        })),
      ],
      footerNote:
        'Employers and institutions can authenticate this serial and cryptographic hash on the PUST Public Registry (/verify).',
    });
  }

  const studentEligible = Boolean(
    student && student.completedSemesters >= 8 && student.allResultsPublished
  );

  const myOfficeRole: ClearanceOfficeKey | null = ['chairman', 'hall', 'library', 'proctor'].includes(
    user.role
  )
    ? (user.role as ClearanceOfficeKey)
    : null;

  const waitingOfficesCount = applications.filter(
    (a) => a.finalAdminStatus === 'waiting_offices'
  ).length;
  const readyForAdminCount = applications.filter(
    (a) =>
      a.finalAdminStatus !== 'approved' &&
      OFFICE_KEYS.every((k) => a.clearances[k].status === 'approved')
  ).length;
  const issuedCount = applications.filter((a) => a.finalAdminStatus === 'approved').length;
  const pendingMyOfficeCount = myOfficeRole
    ? applications.filter(
        (a) => a.finalAdminStatus !== 'approved' && a.clearances[myOfficeRole].status !== 'approved'
      ).length
    : user.role === 'admin'
    ? readyForAdminCount
    : applications.filter((a) => a.finalAdminStatus !== 'approved').length;

  const filteredApplications = applications.filter((app) => {
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      const matchesSearch =
        app.studentName.toLowerCase().includes(query) ||
        app.academicId.toLowerCase().includes(query) ||
        app.departmentCode.toLowerCase().includes(query) ||
        app.session.toLowerCase().includes(query) ||
        (app.certificateSerial ?? '').toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    if (statusFilter === 'issued') return app.finalAdminStatus === 'approved';
    if (statusFilter === 'pending') {
      if (myOfficeRole) {
        return (
          app.finalAdminStatus !== 'approved' && app.clearances[myOfficeRole].status !== 'approved'
        );
      }
      if (user.role === 'admin') {
        return (
          app.finalAdminStatus !== 'approved' &&
          OFFICE_KEYS.every((k) => app.clearances[k].status === 'approved')
        );
      }
      return app.finalAdminStatus !== 'approved';
    }
    return true;
  });

  const headerTitle =
    user.role === 'student'
      ? 'Graduation Clearance & Temporary Certificate'
      : myOfficeRole
      ? `${myOfficeRole.charAt(0).toUpperCase() + myOfficeRole.slice(1)} Office Clearance Desk`
      : 'Central Certificate Verification & Issuance Desk';

  const headerSubtitle =
    user.role === 'student'
      ? 'Verify 8-semester eligibility, pay fees digitally, track 4-office clearances, and download your QR-verified certificate.'
      : myOfficeRole
      ? `Review, approve, or decline ${myOfficeRole.toUpperCase()} clearance checkpoints for graduating students.`
      : 'Audit 4-office clearance completion and issue official Provisional / Temporary Certificates.';

  return (
    <div className="space-y-6">
      {/* Role-Specific Banner Card */}
      <div className={`${PORTAL_ROLE.banner} rounded-lg shadow-2xs p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4`}>
        <div className="space-y-1">
          <p className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${PORTAL_ROLE.secondary}`}>
            {user.role === 'student'
              ? 'Student Graduation Workflow'
              : myOfficeRole
              ? `Clearance Authority · ${myOfficeRole.toUpperCase()} Office`
              : 'Central Admin Final Issuance'}
          </p>
          <h2 className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading}`}>{headerTitle}</h2>
          <p className={`text-xs ${PORTAL_ROLE.secondary} max-w-2xl`}>{headerSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
          <div className={`${PORTAL_ROLE.badgeWarning} px-3.5 py-2 rounded-xl`}>
            <span className="block text-[10px] uppercase tracking-wider font-semibold">
              {myOfficeRole
                ? 'Pending My Office'
                : user.role === 'admin'
                ? 'Ready to Issue'
                : 'In Progress'}
            </span>
            <span className="text-base font-bold">{pendingMyOfficeCount}</span>
          </div>
          <div className={`${PORTAL_ROLE.badgeUrgent} px-3.5 py-2 rounded-xl`}>
            <span className="block text-[10px] uppercase tracking-wider font-semibold">
              Waiting 4-Office
            </span>
            <span className="text-base font-bold">{waitingOfficesCount}</span>
          </div>
          <div className={`${PORTAL_ROLE.badgeHonor} px-3.5 py-2 rounded-xl`}>
            <span className="block text-[10px] uppercase tracking-wider font-semibold">
              Issued
            </span>
            <span className="text-base font-bold">{issuedCount}</span>
          </div>
        </div>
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

      {/* Student Eligibility & Digital Checkout */}
      {user.role === 'student' && (
        <div className={`${PORTAL_ROLE.card} rounded-lg shadow-2xs p-4 sm:p-6 space-y-4`}>
          <div className={`flex flex-wrap items-center justify-between gap-4 border-b ${PORTAL_ROLE.dividerSubtle} pb-3.5`}>
            <div>
              <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                Graduation Eligibility &amp; Digital Fee Submission
              </h3>
              <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} mt-1 tabular-nums`}>
                Completed Semesters: {student?.completedSemesters ?? 0}/8 · All Results Published:{' '}
                <span
                  className={`px-1.5 py-0.5 rounded font-semibold ${
                    student?.allResultsPublished ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                  }`}
                >
                  {student?.allResultsPublished ? 'YES' : 'NO'}
                </span>{' '}
                · Official Fee: ৳{feeConfig.certificateFeeBdt.toLocaleString('en-US')}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-mono text-xs font-semibold ${
                studentEligible ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
              }`}
            >
              {studentEligible ? (
                <>
                  <CheckCircle2 className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
                  Eligible to Apply
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  Awaiting 8/8 Semesters
                </>
              )}
            </span>
          </div>

          {!studentEligible ? (
            <div className={`${PORTAL_ROLE.calloutWarning} p-4 rounded-xl text-sm`}>
              Eligibility check: You must complete all 8 academic semesters with published final
              results before applying for a Temporary Certificate or Provisional Transcript.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <label className={`block font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} mb-1`}>
                  Select Credential Type
                </label>
                <select
                  value={certType}
                  onChange={(e) =>
                    setCertType(e.target.value as CertificateApplicationRecord['certificateType'])
                  }
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg ${PORTAL_ROLE.input}`}
                >
                  <option value="Temporary Certificate">Temporary Certificate</option>
                  <option value="Provisional Transcript">Provisional Transcript</option>
                </select>
              </div>
              <div className="sm:pt-5">
                <button
                  type="button"
                  onClick={handleOpenCertificateCheckout}
                  className={`${PORTAL_ROLE.btnPrimary} w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[40px] tabular-nums`}
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  Pay Fee &amp; Submit Application (৳{feeConfig.certificateFeeBdt.toLocaleString('en-US')})
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Certificate Applications & 4-Office Independent Clearance Tracker */}
      <div className={`${PORTAL_ROLE.card} rounded-lg shadow-2xs p-4 sm:p-6 space-y-5`}>
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-4`}>
          <div>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Live 4-Office Clearance Status &amp; Resubmission History
            </h3>
            <p className={`text-xs ${PORTAL_ROLE.secondary} mt-0.5`}>
              Each application requires independent clearance from Chairman, Hall, Library, and
              Proctor offices.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {user.role !== 'student' && (
              <div className="relative flex-1 sm:flex-initial sm:w-64">
                <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student, ID, serial..."
                  aria-label="Search certificate applications"
                  className={`w-full pl-8 pr-8 py-2 text-xs rounded-lg ${PORTAL_ROLE.input} min-h-[44px] sm:min-h-0`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear application search"
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded ${PORTAL_ROLE.secondary} hover:text-[var(--app-heading)] cursor-pointer`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
            <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}>
              {(
                [
                  { id: 'all', label: `All (${applications.length})` },
                  {
                    id: 'pending',
                    label: myOfficeRole
                      ? `Pending My Office (${pendingMyOfficeCount})`
                      : user.role === 'admin'
                      ? `Ready for Issuance (${readyForAdminCount})`
                      : `Pending (${applications.length - issuedCount})`,
                  },
                  { id: 'issued', label: `Issued (${issuedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer tabular-nums min-h-[44px] sm:min-h-0 ${
                    statusFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <PortalRecordsSkeleton rows={2} />
        ) : filteredApplications.length === 0 ? (
          <div className={`${PORTAL_ROLE.cardSubtle} p-6 rounded-xl text-center text-sm ${PORTAL_ROLE.secondary}`}>
            No certificate applications match the selected filter.
          </div>
        ) : (
          <div className="space-y-6">
            {filteredApplications.map((app) => {
              const allCleared = OFFICE_KEYS.every((k) => app.clearances[k].status === 'approved');

              return (
                <div
                  key={app.id}
                  className={`${PORTAL_ROLE.cardSubtle} rounded-xl p-4 sm:p-5 space-y-4`}
                >
                  <div className={`flex flex-wrap justify-between items-start gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
                    <div className="space-y-1">
                      <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                        {app.studentName} ·{' '}
                        <span className="font-mono tabular-nums">{app.academicId}</span> (
                        {app.departmentCode} · {app.session})
                      </p>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                        <span className={PORTAL_ROLE.secondary}>
                          {app.certificateType} · Paid ৳{app.feeBdt.toLocaleString('en-US')} via{' '}
                          {app.paymentMethod} ({app.receiptNo || app.transactionId})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            app.finalAdminStatus === 'approved'
                              ? PORTAL_ROLE.badgeHonor
                              : PORTAL_ROLE.badgeWarning
                          }`}
                        >
                          {app.finalAdminStatus.replace(/_/g, ' ').toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {app.certificateSerial && (
                      <button
                        type="button"
                        onClick={() => openCertificateDocument(app)}
                        className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[38px] tabular-nums`}
                      >
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        View Official Certificate ({app.certificateSerial})
                      </button>
                    )}
                  </div>

                  {/* 4 Independent Office Panels */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {OFFICE_KEYS.map((key) => {
                      const state = app.clearances[key];
                      const resKey = `${app.id}-${key}`;
                      const isMyOffice = myOfficeRole === key;
                      const panelClass = isMyOffice
                        ? PORTAL_ROLE.calloutHonor
                        : state.status === 'approved'
                          ? PORTAL_ROLE.calloutTint
                          : state.status === 'declined'
                            ? PORTAL_ROLE.calloutUrgent
                            : PORTAL_ROLE.card;
                      const statusBadge =
                        state.status === 'approved'
                          ? PORTAL_ROLE.badgeTint
                          : state.status === 'declined'
                            ? PORTAL_ROLE.badgeDanger
                            : PORTAL_ROLE.badgeWarning;

                      return (
                        <div
                          key={key}
                          className={`p-3.5 rounded-xl text-xs space-y-2 transition-colors ${panelClass}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className={`font-semibold ${PORTAL_ROLE.heading}`}>{state.officeLabel}</p>
                            {isMyOffice && (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.badgeHonor} font-semibold shrink-0`}
                              >
                                <ShieldCheck className="w-3 h-3" />
                                Your Office
                              </span>
                            )}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono uppercase font-semibold ${statusBadge}`}
                          >
                            {state.status === 'approved' ? (
                              <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
                            ) : state.status === 'declined' ? (
                              <AlertCircle className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {state.status}
                          </span>
                          <p className={`${PORTAL_ROLE.body} leading-relaxed`}>{state.note}</p>

                          {state.history.length > 0 && (
                            <div className={`border-t ${PORTAL_ROLE.dividerSubtle} pt-1.5 space-y-0.5 text-[11px] ${PORTAL_ROLE.secondary} font-mono`}>
                              {state.history.map((h, idx) => (
                                <p key={`${h.timestamp}-${idx}`} className="break-words">
                                  [{h.action}] {h.actor}: {h.note}
                                </p>
                              ))}
                            </div>
                          )}

                          {user.role === 'student' && state.status === 'declined' && (
                            <div className="pt-2 space-y-1.5">
                              <input
                                type="text"
                                value={resubmitNotes[resKey] ?? ''}
                                onChange={(e) =>
                                  setResubmitNotes((prev) => ({
                                    ...prev,
                                    [resKey]: e.target.value,
                                  }))
                                }
                                placeholder="Resolution note..."
                                className={`w-full px-2.5 py-2 text-xs rounded-lg ${PORTAL_ROLE.input} min-h-[44px] sm:min-h-0`}
                              />
                              <button
                                type="button"
                                onClick={() => handleResubmit(app.id, key)}
                                className={`${PORTAL_ROLE.btnPrimary} w-full py-2 text-xs font-medium rounded-lg cursor-pointer min-h-[44px] sm:min-h-0`}
                              >
                                Resubmit Clearance
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Independent Office Action Bar */}
                  {myOfficeRole && app.finalAdminStatus !== 'approved' && (
                    <div className={`flex flex-wrap items-center gap-2 pt-3 border-t ${PORTAL_ROLE.dividerSubtle}`}>
                      <input
                        type="text"
                        value={officeNotes[app.id] ?? ''}
                        onChange={(e) =>
                          setOfficeNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        placeholder={`Written ${myOfficeRole.toUpperCase()} note (required for decline)...`}
                        className={`w-full sm:w-auto sm:flex-1 sm:min-w-[220px] px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input} min-h-[44px] sm:min-h-0`}
                      />
                      <button
                        type="button"
                        onClick={() => handleOfficeDecision(app.id, 'approved')}
                        className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[38px]`}
                      >
                        Approve ({myOfficeRole.toUpperCase()})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOfficeDecision(app.id, 'declined')}
                        className={`${PORTAL_ROLE.btnDanger} px-4 py-2 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[38px]`}
                      >
                        Decline with Note
                      </button>
                    </div>
                  )}

                  {/* Admin Office Final Verification */}
                  {user.role === 'admin' && app.finalAdminStatus !== 'approved' && (
                    <div className={`flex flex-wrap items-center justify-between gap-3 pt-3 border-t ${PORTAL_ROLE.dividerSubtle}`}>
                      <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                        {allCleared
                          ? 'All 4 offices cleared. Ready for Final Verification & Digital Certificate issuance.'
                          : 'Waiting for all 4 independent offices to clear before issuance.'}
                      </p>
                      <button
                        type="button"
                        disabled={!allCleared}
                        onClick={() => handleAdminFinal(app.id, 'approved')}
                        className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center min-h-[44px] sm:min-h-[38px]`}
                      >
                        Final Approve &amp; Issue Digital Certificate
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Unified Digital Payment Checkout Modal */}
      <DigitalCheckoutModal
        target={checkoutTarget}
        gateways={gateways}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={async (receipt, updatedTarget, meta) => {
          const updatedCert = updatedTarget as CertificateApplicationRecord | undefined;
          if (meta?.autoIssued && updatedCert?.certificateSerial) {
            setFeedback(
              `Certificate fee paid (${receipt.receiptNo}). All 4 offices auto-verified cleanly and ${updatedCert.certificateSerial} was auto-issued.`
            );
          } else if (meta?.clearedOffices && meta.clearedOffices.length > 0) {
            setFeedback(
              `Certificate fee paid (${receipt.receiptNo}). Automated office check cleared ${meta.clearedOffices
                .map((o) => o.toUpperCase())
                .join(', ')}; remaining offices notified.`
            );
          } else {
            setFeedback(
              `Certificate fee paid (${receipt.receiptNo} via ${receipt.gatewayName}). Initiated 4-office clearances across Chairman, Hall, Library, and Proctor.`
            );
          }
          await refresh();
        }}
      />

      {/* Unified Verified Digital Document Viewer */}
      <DigitalDocumentModal
        doc={activeDoc}
        onClose={() => setActiveDoc(null)}
        onOpenVerify={(code) => navigateTo(`/verify?code=${encodeURIComponent(code)}`)}
      />
    </div>
  );
}
