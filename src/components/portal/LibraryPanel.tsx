'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, QrCode, Search, ShieldCheck, X } from 'lucide-react';
import { pustApi } from '../../lib/api';
import { deduplicateById } from '../../lib/listKeys';
import { usePust } from '../PustContext';
import { PortalRecordsSkeleton } from '../PustSkeletons';
import { DigitalDocumentModal, type DigitalDocumentData } from './DigitalDocumentModal';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AuthUser,
  LibraryApplicationRecord,
  LibraryBorrowRecord,
  LibraryCardRecord,
} from '../../types/pust';

interface LibraryPanelProps {
  user: AuthUser;
}

export function LibraryPanel({ user }: LibraryPanelProps) {
  const { navigateTo } = usePust();
  const [applications, setApplications] = useState<LibraryApplicationRecord[]>([]);
  const [cards, setCards] = useState<LibraryCardRecord[]>([]);
  const [borrows, setBorrows] = useState<LibraryBorrowRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<DigitalDocumentData | null>(null);

  const [sealInputs, setSealInputs] = useState<
    Record<string, { officialSeal: string; digitalSignature: string; note: string }>
  >({});
  const [physicalRefs, setPhysicalRefs] = useState<Record<string, string>>({});
  const [borrowAcademicId, setBorrowAcademicId] = useState('');
  const [borrowTitle, setBorrowTitle] = useState('');
  const [borrowIsbn, setBorrowIsbn] = useState('');
  const [borrowDue, setBorrowDue] = useState('2026-12-15');
  const [searchQuery, setSearchQuery] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [borrowStatusFilter, setBorrowStatusFilter] = useState<'all' | 'Borrowed' | 'Returned'>('all');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pustApi.getLibraryOverview();
      setApplications(deduplicateById(data.applications || []));
      setCards(deduplicateById(data.cards || []));
      setBorrows(deduplicateById(data.borrows || []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load library records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleApplyLibrary() {
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.applyLibrary();
      setFeedback(
        `Library membership application ${res.application.id} submitted to ${user.departmentCode} Chairman.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply.');
    }
  }

  async function handleChairmanSeal(app: LibraryApplicationRecord, decision: 'forward' | 'reject') {
    setError(null);
    setFeedback(null);
    const input = sealInputs[app.id] || {
      officialSeal: `OFFICIAL SEAL — Dept. of ${user.departmentCode}, PUST`,
      digitalSignature: user.name,
      note: 'Verified bonafide student of department.',
    };
    try {
      const res = await pustApi.chairmanSealLibrary(app.id, {
        decision,
        officialSeal: input.officialSeal,
        digitalSignature: input.digitalSignature,
        note: input.note,
      });
      setFeedback(
        decision === 'forward'
          ? res.autoIssued && res.card
            ? `Chairman SHA-256 seal applied for ${app.academicId} — Digital Library Card ${res.card.digitalCardNo} auto-issued.`
            : `Forwarded ${app.academicId} to Central Library with verified Chairman JSON seal.`
          : `Declined library application for ${app.academicId}.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process Chairman decision.');
    }
  }

  async function handleLibraryVerify(
    app: LibraryApplicationRecord,
    decision: 'approve' | 'reject'
  ) {
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.verifyLibrary(app.id, {
        decision,
        physicalCardRef: physicalRefs[app.id] || undefined,
      });
      setFeedback(
        decision === 'approve'
          ? `Issued Digital Library Card ${res.card?.digitalCardNo ?? ''} for ${app.academicId}.`
          : `Declined library verification for ${app.academicId}.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify library card.');
    }
  }

  async function handleBorrowBook(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await pustApi.borrowBook({
        academicId: borrowAcademicId,
        bookTitle: borrowTitle,
        isbn: borrowIsbn,
        dueAt: borrowDue,
      });
      setFeedback(`Book "${borrowTitle}" checked out to ${borrowAcademicId}.`);
      setBorrowAcademicId('');
      setBorrowTitle('');
      setBorrowIsbn('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record book checkout.');
    }
  }

  async function handleReturnBook(id: string) {
    setError(null);
    setFeedback(null);
    try {
      await pustApi.returnBook(id);
      setFeedback('Book marked as returned.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark book returned.');
    }
  }

  function openCardModal(card: LibraryCardRecord) {
    setActiveDoc({
      kind: 'library_card',
      serialCode: card.digitalCardNo,
      verificationHash: card.verificationHash,
      title: 'Official Digital Library Membership Card',
      subtitle: 'Central Library & Information Center · Rajapur Campus',
      holderName: card.studentName,
      academicId: card.academicId,
      departmentCode: card.departmentCode,
      session: card.session,
      issuedAt: card.issuedAt,
      issuedBy: 'Central Library & Chairman Seal',
      statusLabel: card.status,
      rows: [
        { label: 'Digital Card Serial', value: card.digitalCardNo },
        { label: 'Linked Physical Ref', value: card.physicalCardRef || 'Digital Card Only' },
        { label: 'Validity Period', value: `${card.issuedAt} to ${card.validUntil}` },
        { label: 'Card Standing', value: card.status },
      ],
      footerNote:
        'Present this QR-sealed Digital Library Card at the Central Library circulation desk or verify publicly.',
    });
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      if (appStatusFilter === 'pending') {
        if (user.role === 'chairman' && a.status !== 'pending_chairman') return false;
        if (user.role !== 'chairman' && a.status !== 'forwarded_to_library' && a.status !== 'pending_chairman') {
          return false;
        }
      } else if (appStatusFilter === 'approved' && a.status !== 'approved') {
        return false;
      }
      if (!normalizedSearch) return true;
      return (
        a.studentName.toLowerCase().includes(normalizedSearch) ||
        a.academicId.toLowerCase().includes(normalizedSearch) ||
        a.departmentCode.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [applications, appStatusFilter, normalizedSearch, user.role]);

  const filteredCards = useMemo(() => {
    if (!normalizedSearch) return cards;
    return cards.filter(
      (c) =>
        c.studentName.toLowerCase().includes(normalizedSearch) ||
        c.academicId.toLowerCase().includes(normalizedSearch) ||
        c.digitalCardNo.toLowerCase().includes(normalizedSearch) ||
        c.departmentCode.toLowerCase().includes(normalizedSearch)
    );
  }, [cards, normalizedSearch]);

  const filteredBorrows = useMemo(() => {
    return borrows.filter((b) => {
      if (borrowStatusFilter !== 'all' && b.status !== borrowStatusFilter) return false;
      if (!normalizedSearch) return true;
      return (
        b.bookTitle.toLowerCase().includes(normalizedSearch) ||
        b.academicId.toLowerCase().includes(normalizedSearch) ||
        b.isbn.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [borrows, borrowStatusFilter, normalizedSearch]);

  const pendingChairmanCount = applications.filter((a) => a.status === 'pending_chairman').length;
  const pendingLibraryCount = applications.filter((a) => a.status === 'forwarded_to_library').length;
  const latestApp = applications[0] ?? null;

  const pipelineStep =
    cards.length > 0 || latestApp?.status === 'approved'
      ? 3
      : latestApp?.status === 'forwarded_to_library'
      ? 2
      : latestApp?.status === 'pending_chairman'
      ? 1
      : 0;

  return (
    <div className="space-y-6">
      {/* Role-Specific Module Banner */}
      <div className={`${PORTAL_ROLE.banner} rounded-xl shadow-2xs p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4`}>
        <div>
          <p className={`font-mono text-xs uppercase tracking-widest ${PORTAL_ROLE.secondary}`}>
            {user.role === 'student'
              ? 'Central Library Membership & Books'
              : user.role === 'chairman'
              ? `Department of ${user.departmentCode} · Chairman Endorsement`
              : 'Central Library Verification & Circulation'}
          </p>
          <h2 className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} mt-1`}>
            {user.role === 'student'
              ? 'My Digital Library Card & Borrowing Ledger'
              : user.role === 'chairman'
              ? 'Chairman Library Seal Queue & Departmental Cards'
              : 'Library Clearance, Card Issuance & Borrowing Desk'}
          </h2>
        </div>
        <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} tabular-nums`}>
          {user.role === 'chairman'
            ? `${pendingChairmanCount} awaiting seal · ${cards.length} dept cards`
            : user.role === 'library' || user.role === 'admin'
            ? `${pendingLibraryCount} awaiting verification · ${cards.length} active cards`
            : `${cards.length} active card · ${borrows.length} loan record(s)`}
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

      {user.role !== 'student' && (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs`}>
          <div className="relative flex-1 max-w-md">
            <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
            <input
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, Academic ID, card serial, or ISBN..."
              className={`w-full min-h-[44px] sm:min-h-0 pl-9 pr-8 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear library search"
                className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md ${PORTAL_ROLE.secondary} hover:text-[var(--app-heading)] cursor-pointer`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}>
            {(
              [
                { id: 'all', label: `All (${applications.length})` },
                {
                  id: 'pending',
                  label:
                    user.role === 'chairman'
                      ? `Pending Seal (${pendingChairmanCount})`
                      : `Pending (${pendingLibraryCount})`,
                },
                {
                  id: 'approved',
                  label: `Issued (${applications.filter((a) => a.status === 'approved').length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAppStatusFilter(tab.id)}
                className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                  appStatusFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Student Actions, Visual 3-Step Pipeline & Digital Library Card */}
      {user.role === 'student' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className={`lg:col-span-6 ${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-5 shadow-2xs flex flex-col justify-between`}>
            <div className="space-y-4">
              <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                Library Membership Pipeline
              </h3>

              {/* Visual 3-Step Digital Pipeline */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {[
                  { step: 1, title: 'Application', subtitle: 'Student submitted' },
                  { step: 2, title: 'Chairman Seal', subtitle: 'Dept JSON signed' },
                  { step: 3, title: 'Active Card', subtitle: 'Library verified' },
                ].map((s) => {
                  const done = pipelineStep >= s.step;
                  return (
                    <div
                      key={s.step}
                      className={`p-3 rounded-xl ${done ? PORTAL_ROLE.calloutTint : PORTAL_ROLE.cardSubtle}`}
                    >
                      <div className={`flex items-center gap-1.5 font-mono font-semibold text-[11px] ${PORTAL_ROLE.heading}`}>
                        {done ? (
                          <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
                        ) : (
                          <Clock className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary}`} />
                        )}
                        Step {s.step}
                      </div>
                      <p className={`font-medium ${PORTAL_ROLE.heading} mt-1`}>{s.title}</p>
                      <p className={`text-[11px] ${PORTAL_ROLE.secondary}`}>{s.subtitle}</p>
                    </div>
                  );
                })}
              </div>

              {latestApp && latestApp.status !== 'rejected' && (
                <div className={`${PORTAL_ROLE.cardSubtle} rounded-xl p-4 space-y-2 text-sm`}>
                  <span className={`inline-block px-2 py-0.5 rounded font-mono text-xs uppercase font-semibold ${PORTAL_ROLE.badgeWarning}`}>
                    Current Stage: {latestApp.status.replace(/_/g, ' ')}
                  </span>
                  {latestApp.chairmanSeal && (
                    <div className={`${PORTAL_ROLE.calloutWarning} text-xs rounded-lg p-3 font-mono space-y-0.5`}>
                      <p>Seal: {latestApp.chairmanSeal.officialSeal}</p>
                      <p>Signed By: {latestApp.chairmanSeal.digitalSignature}</p>
                      <p className="break-all">Hash: {latestApp.chairmanSeal.verificationHash}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {(!latestApp || latestApp.status === 'rejected') && (
              <div>
                <button
                  type="button"
                  onClick={handleApplyLibrary}
                  className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 px-5 py-2.5 text-sm font-medium rounded-lg shadow-2xs cursor-pointer`}
                >
                  Apply for Central Library Membership
                </button>
              </div>
            )}
          </div>

          <div className={`lg:col-span-6 ${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-3 shadow-2xs`}>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              My Digital Library Card
            </h3>
            {cards.length === 0 ? (
              <div className={`${PORTAL_ROLE.cardSubtle} rounded-xl p-5 text-sm ${PORTAL_ROLE.secondary}`}>
                No active Digital Library Card issued yet. Apply on the left to start Chairman
                endorsement and Library verification.
              </div>
            ) : (
              cards.map((card) => (
                <div
                  key={card.id}
                  className={`${PORTAL_ROLE.heroCard} rounded-xl p-4 sm:p-6 space-y-3.5 shadow-sm`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2.5">
                    <p className={`font-mono text-[11px] uppercase tracking-widest ${PORTAL_ROLE.onDarkMuted} flex items-center gap-1.5`}>
                      <ShieldCheck className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
                      PUST Central Library
                    </p>
                    <span className={`px-2 py-0.5 rounded font-mono text-[11px] uppercase tracking-wider font-semibold ${PORTAL_ROLE.badgeHonor}`}>
                      {card.status}
                    </span>
                  </div>
                  <p className={`font-mono text-lg sm:text-xl font-semibold ${PORTAL_ROLE.onDark} tabular-nums tracking-wide break-all`}>
                    {card.digitalCardNo}
                  </p>
                  <p className={`text-sm ${PORTAL_ROLE.onDark}`}>
                    {card.studentName} · ID {card.academicId} · {card.departmentCode} ({card.session})
                  </p>
                  <p className={`font-mono text-xs ${PORTAL_ROLE.onDarkMuted} tabular-nums`}>
                    Valid Until: {card.validUntil}
                    {card.physicalCardRef ? ` · Physical Ref: ${card.physicalCardRef}` : ''}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openCardModal(card)}
                      className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      View Digital Card &amp; QR
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo(`/verify?code=${encodeURIComponent(card.digitalCardNo)}`)
                      }
                      className={`${PORTAL_ROLE.chromeBtn} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer`}
                    >
                      Verify Serial
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Chairman Queue */}
      {user.role === 'chairman' && (
        <div className="space-y-6">
          <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Department Chairman Library Seal &amp; Forwarding Queue
            </h3>
            {loading ? (
              <PortalRecordsSkeleton rows={3} />
            ) : filteredApplications.length === 0 ? (
              <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No departmental library applications match this view.</p>
            ) : (
              <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.card} overflow-hidden`}>
                {filteredApplications.map((app) => {
                  const input = sealInputs[app.id] || {
                    officialSeal: `OFFICIAL SEAL — Dept. of ${user.departmentCode}, PUST`,
                    digitalSignature: user.name,
                    note: 'Bonafide student verified for library access.',
                  };
                  return (
                    <div key={app.id} className={`p-4 space-y-3 ${PORTAL_ROLE.row}`}>
                      <div className="flex flex-wrap justify-between gap-2">
                        <div className="space-y-1">
                          <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                            {app.studentName} · <span className="font-mono">{app.academicId}</span>
                          </p>
                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                            <span className={PORTAL_ROLE.secondary}>Session {app.session}</span>
                            <span
                              className={`px-2 py-0.5 rounded font-semibold ${
                                app.status === 'approved'
                                  ? PORTAL_ROLE.badgeTint
                                  : app.status === 'rejected'
                                    ? PORTAL_ROLE.badgeDanger
                                    : PORTAL_ROLE.badgeWarning
                              }`}
                            >
                              {app.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                        </div>
                        {app.chairmanSeal && (
                          <div className={`${PORTAL_ROLE.calloutWarning} font-mono text-[11px] rounded-lg px-3 py-1.5 break-all`}>
                            Seal Hash: {app.chairmanSeal.verificationHash}
                          </div>
                        )}
                      </div>

                      {app.status === 'pending_chairman' && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                          <input
                            type="text"
                            value={input.officialSeal}
                            onChange={(e) =>
                              setSealInputs((prev) => ({
                                ...prev,
                                [app.id]: { ...input, officialSeal: e.target.value },
                              }))
                            }
                            placeholder="Official Chairman Seal"
                            className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
                          />
                          <input
                            type="text"
                            value={input.digitalSignature}
                            onChange={(e) =>
                              setSealInputs((prev) => ({
                                ...prev,
                                [app.id]: { ...input, digitalSignature: e.target.value },
                              }))
                            }
                            placeholder="Digital Signature"
                            className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleChairmanSeal(app, 'forward')}
                              className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
                            >
                              Seal JSON &amp; Forward
                            </button>
                            <button
                              type="button"
                              onClick={() => handleChairmanSeal(app, 'reject')}
                              className={`${PORTAL_ROLE.btnDanger} min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap`}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Issued Library Cards — Dept. of {user.departmentCode} ({filteredCards.length})
            </h3>
            {filteredCards.length === 0 ? (
              <p className={`text-sm ${PORTAL_ROLE.secondary}`}>
                No departmental library cards match this view.
              </p>
            ) : (
              <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.card} text-sm overflow-hidden`}>
                {filteredCards.map((c) => (
                  <div key={c.id} className={`p-3.5 flex flex-wrap items-center justify-between gap-2 ${PORTAL_ROLE.row}`}>
                    <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                      {c.studentName} · <span className="font-mono">{c.academicId}</span>
                    </p>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${PORTAL_ROLE.badgeTint} tabular-nums`}>
                        {c.digitalCardNo} · Valid {c.validUntil}
                      </span>
                      <button
                        type="button"
                        onClick={() => openCardModal(c)}
                        className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-lg cursor-pointer`}
                      >
                        View Card
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Library Office / Admin Queue & Borrowing Log */}
      {(user.role === 'library' || user.role === 'admin') && (
        <div className="space-y-6">
          <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Library Verification &amp; Digital Card Issuance
            </h3>
            {loading ? (
              <PortalRecordsSkeleton rows={3} />
            ) : filteredApplications.length === 0 ? (
              <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No applications match this filter.</p>
            ) : (
              <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.card} overflow-hidden`}>
                {filteredApplications.map((app) => (
                  <div key={app.id} className={`p-4 space-y-2 ${PORTAL_ROLE.row}`}>
                    <div className="flex flex-wrap justify-between gap-2">
                      <div className="space-y-1">
                        <p className={`font-medium ${PORTAL_ROLE.heading}`}>
                          {app.studentName} · <span className="font-mono">{app.academicId}</span> (
                          {app.departmentCode})
                        </p>
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-mono text-xs font-semibold ${
                            app.status === 'approved'
                              ? PORTAL_ROLE.badgeTint
                              : app.status === 'rejected'
                                ? PORTAL_ROLE.badgeDanger
                                : PORTAL_ROLE.badgeWarning
                          }`}
                        >
                          Status: {app.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {app.chairmanSeal && (
                        <div className={`${PORTAL_ROLE.calloutWarning} font-mono text-[11px] rounded-lg px-3 py-1.5 break-all`}>
                          Seal JSON Verified: {app.chairmanSeal.officialSeal} ·{' '}
                          {app.chairmanSeal.verificationHash}
                        </div>
                      )}
                    </div>

                    {app.status === 'forwarded_to_library' && (
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <input
                          type="text"
                          value={physicalRefs[app.id] ?? ''}
                          onChange={(e) =>
                            setPhysicalRefs((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Optional Physical Card Ref (e.g. PHY-2026-042)"
                          className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input} w-full sm:w-72`}
                        />
                        <button
                          type="button"
                          onClick={() => handleLibraryVerify(app, 'approve')}
                          className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
                        >
                          Verify Seal &amp; Issue Card
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLibraryVerify(app, 'reject')}
                          className={`${PORTAL_ROLE.btnDanger} min-h-[44px] sm:min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap`}
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {filteredCards.length > 0 && (
            <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-3 shadow-2xs`}>
              <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                Active Issued Library Cards ({filteredCards.length})
              </h3>
              <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.card} text-xs overflow-hidden`}>
                {filteredCards.map((c) => (
                  <div key={c.id} className={`p-3.5 flex flex-wrap items-center justify-between gap-2 ${PORTAL_ROLE.row}`}>
                    <div>
                      <span className={`font-medium text-sm ${PORTAL_ROLE.heading}`}>{c.studentName}</span> ·{' '}
                      <span className={`font-mono ${PORTAL_ROLE.body}`}>{c.academicId}</span> ({c.departmentCode})
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded font-mono font-semibold ${PORTAL_ROLE.badgeTint}`}>
                        {c.digitalCardNo}
                      </span>
                      <button
                        type="button"
                        onClick={() => openCardModal(c)}
                        className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-0 px-3 py-1.5 sm:py-1 rounded-lg font-medium cursor-pointer`}
                      >
                        View Card &amp; QR
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={handleBorrowBook}
            className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}
          >
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Record Book Borrowing
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={borrowAcademicId}
                onChange={(e) => setBorrowAcademicId(e.target.value)}
                placeholder="Student Academic ID"
                className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
              />
              <input
                type="text"
                required
                value={borrowTitle}
                onChange={(e) => setBorrowTitle(e.target.value)}
                placeholder="Book Title"
                className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
              />
              <input
                type="text"
                required
                value={borrowIsbn}
                onChange={(e) => setBorrowIsbn(e.target.value)}
                placeholder="ISBN / Call No."
                className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
              />
              <input
                type="date"
                required
                value={borrowDue}
                onChange={(e) => setBorrowDue(e.target.value)}
                className={`min-h-[44px] sm:min-h-0 px-3 py-2 text-sm rounded-lg ${PORTAL_ROLE.input}`}
              />
            </div>
            <button
              type="submit"
              className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 px-5 py-2 text-sm font-medium rounded-lg cursor-pointer`}
            >
              Checkout Book
            </button>
          </form>
        </div>
      )}

      {/* Borrowing & Return History Table */}
      {(user.role === 'student' || user.role === 'library' || user.role === 'admin') && (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Book Borrowing &amp; Return Ledger ({filteredBorrows.length})
            </h3>
            {user.role !== 'student' && (
              <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg ${PORTAL_ROLE.tabBar}`}>
                {(
                  [
                    { id: 'all', label: `All (${borrows.length})` },
                    { id: 'Borrowed', label: `Borrowed (${borrows.filter((b) => b.status === 'Borrowed').length})` },
                    { id: 'Returned', label: `Returned (${borrows.filter((b) => b.status === 'Returned').length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBorrowStatusFilter(tab.id)}
                    className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                      borrowStatusFilter === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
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
          ) : filteredBorrows.length === 0 ? (
            <p className={`text-sm ${PORTAL_ROLE.secondary}`}>No book checkouts match this view.</p>
          ) : (
            <div className={`rounded-xl divide-y ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.card} overflow-hidden`}>
              {filteredBorrows.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm ${PORTAL_ROLE.row}`}
                >
                  <div>
                    <p className={`font-medium ${PORTAL_ROLE.heading}`}>{b.bookTitle}</p>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums mt-0.5">
                      <span className={PORTAL_ROLE.secondary}>
                        {b.academicId} · ISBN {b.isbn} · Borrowed {b.borrowedAt} · Due {b.dueAt}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          b.status === 'Returned' ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeUrgent
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                  </div>
                  {(user.role === 'library' || user.role === 'admin') && b.status === 'Borrowed' && (
                    <button
                      type="button"
                      onClick={() => handleReturnBook(b.id)}
                      className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap`}
                    >
                      Mark Returned
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <DigitalDocumentModal
        doc={activeDoc}
        onClose={() => setActiveDoc(null)}
        onOpenVerify={(code) => navigateTo(`/verify?code=${encodeURIComponent(code)}`)}
      />
    </div>
  );
}
