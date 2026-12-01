'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Workflow,
  X,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { deduplicateById } from '../../lib/listKeys';
import { PortalRecordsSkeleton } from '../PustSkeletons';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AuthUser,
  AutomationOverviewResponse,
  AutomationRulesConfig,
  AutomationSweepReport,
  OfficeFlowItem,
} from '../../types/pust';

interface OfficeFlowPanelProps {
  user: AuthUser;
  onOpenTab: (tabId: string) => void;
}

const RULE_DEFINITIONS: Array<{
  key: keyof AutomationRulesConfig;
  label: string;
  description: string;
}> = [
  {
    key: 'autoClearPaidHallDues',
    label: 'Auto-Clear Paid Hall Dues',
    description:
      'Automatically issues PUST-HALL-CLR references and unlocks exam form fill-up immediately on verified digital payment.',
  },
  {
    key: 'autoIssueSealedLibraryCards',
    label: 'Auto-Issue Sealed Library Cards',
    description:
      'Automatically verifies Chairman SHA-256 JSON seals and activates Digital Library Cards without manual Library desk delay.',
  },
  {
    key: 'autoIssueAdmitCardsOnPay',
    label: 'Auto-Issue Exam Admit Cards on Payment',
    description:
      'Runs live Hall Dues + Proctorial Conduct checks upon exam fee payment and auto-issues Admit Cards when standing is clean.',
  },
  {
    key: 'autoVerifyCleanCertOffices',
    label: 'Auto-Verify 4-Office Certificate Checkpoints',
    description:
      'Evaluates Chairman, Hall, Library, and Proctor databases on certificate submission—auto-clearing passing offices and flagging blockers.',
  },
  {
    key: 'autoIssueReadyCertificates',
    label: 'Auto-Issue 4/4 Cleared Certificates',
    description:
      'Generates PUST-CERT serials and SHA-256 verification hashes automatically as soon as all 4 offices reach Approved.',
  },
  {
    key: 'autoPromoteGraduatingResults',
    label: 'Auto-Mark 8/8 Graduating Results Published',
    description:
      'Marks student final degree results as published automatically once Semester 8 grade sheets are approved and promoted.',
  },
];

const CAN_RUN_AUTOMATION = new Set([
  'admin',
  'registrar',
  'chairman',
  'hall',
  'library',
  'proctor',
]);

export function OfficeFlowPanel({ user, onOpenTab }: OfficeFlowPanelProps) {
  const [overview, setOverview] = useState<AutomationOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const [savingRuleKey, setSavingRuleKey] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'ready' | 'held' | 'manual'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sweepReport, setSweepReport] = useState<AutomationSweepReport | null>(null);

  const canOperateFlow = CAN_RUN_AUTOMATION.has(user.role);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pustApi.getAutomationOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load automated office flow.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const filteredQueue = useMemo(() => {
    if (!overview) return [];
    const q = searchQuery.trim().toLowerCase();
    return deduplicateById(overview.queueItems || []).filter((item) => {
      if (filterMode !== 'all' && item.eligibility !== filterMode) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.targetRef.toLowerCase().includes(q) ||
        item.officeLabel.toLowerCase().includes(q)
      );
    });
  }, [overview, filterMode, searchQuery]);

  async function handleAdvanceSingle(item: OfficeFlowItem) {
    setBusyId(item.id);
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.advanceOfficeFlowItem({
        flowType: item.flowType,
        targetId: item.targetId,
      });
      if (res.processed) {
        setFeedback(`${item.officeLabel}: ${res.detail}`);
      } else {
        setError(`${item.officeLabel}: ${res.detail}`);
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to advance office flow item.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRunSweep() {
    setSweeping(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.runOfficeAutomationSweep();
      setSweepReport(res.report);
      setFeedback(
        `Automated office sweep finished: ${res.report.processedCount} processed, ${res.report.heldCount} held by prerequisites.`
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run automated office sweep.');
    } finally {
      setSweeping(false);
    }
  }

  async function handleToggleRule(key: keyof AutomationRulesConfig, nextValue: boolean) {
    if (user.role !== 'admin') return;
    setSavingRuleKey(key);
    setError(null);
    setFeedback(null);
    try {
      const res = await pustApi.updateAutomationRules({ [key]: nextValue });
      setOverview((prev) => (prev ? { ...prev, rules: res.rules } : prev));
      setFeedback(`Updated automation policy: ${key} set to ${nextValue ? 'Enabled' : 'Disabled'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update automation policy.');
    } finally {
      setSavingRuleKey(null);
    }
  }

  if (loading && !overview) {
    return (
      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 shadow-2xs`}>
        <PortalRecordsSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className={`${PORTAL_ROLE.banner} rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs`}>
        <div className="space-y-1">
          <p className={`font-mono text-xs uppercase tracking-widest ${PORTAL_ROLE.secondary} flex items-center gap-1.5 text-left`}>
            <Workflow className="w-3.5 h-3.5 shrink-0" />
            Automated Cross-Office Orchestration
          </p>
          <h2 className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading}`}>
            {user.role === 'student'
              ? 'Automated Campus Clearance & Service Readiness'
              : 'Automated Office Flow & Batch Queue Center'}
          </h2>
          <p className={`text-sm ${PORTAL_ROLE.secondary} max-w-2xl`}>
            {user.role === 'student'
              ? 'Live prerequisite checks across Residential Hall, Central Library, Proctorial Standing, Examinations, and 4-Office Graduation Clearances.'
              : 'Evaluate live inter-office prerequisites, advance eligible approvals in one click, or run an automated sweep across your authorized queues.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className={`${PORTAL_ROLE.chromeBtn} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh State
          </button>

          {canOperateFlow && (
            <button
              type="button"
              onClick={handleRunSweep}
              disabled={sweeping || (overview?.counts.ready ?? 0) === 0}
              className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer sm:whitespace-nowrap text-center`}
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              {sweeping
                ? 'Running Office Sweep...'
                : `Run Automated Office Sweep (${overview?.counts.ready ?? 0})`}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className={`${PORTAL_ROLE.calloutDanger} p-3.5 rounded-xl text-sm flex items-start gap-2.5`}>
          <AlertCircle className={`w-4 h-4 ${PORTAL_ROLE.iconDanger} shrink-0 mt-0.5`} />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className={`${PORTAL_ROLE.calloutTint} p-3.5 rounded-xl text-sm flex items-start gap-2.5`}>
          <CheckCircle2 className={`w-4 h-4 ${PORTAL_ROLE.iconBrand} shrink-0 mt-0.5`} />
          <span>{feedback}</span>
        </div>
      )}

      {/* Student Readiness Scorecard View */}
      {user.role === 'student' && overview?.studentReadiness && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[
              {
                title: '1. Dashboard Account Standing',
                passed: overview.studentReadiness.approvalStatus === 'approved',
                detail: `Account status: ${overview.studentReadiness.approvalStatus.toUpperCase()}`,
                tab: 'students',
                cta: 'Open Academic Profile',
              },
              {
                title: '2. Residential Hall Clearance',
                passed: overview.studentReadiness.hallCleared,
                detail: overview.studentReadiness.hallCleared
                  ? `Zero unpaid dues · Seat: ${overview.studentReadiness.hallSeatAssigned}`
                  : `${overview.studentReadiness.unpaidHallDuesCount} unpaid hall due(s) blocking exams & graduation`,
                tab: 'halls',
                cta: 'Open Hall & Dues',
              },
              {
                title: '3. Central Library Standing',
                passed:
                  overview.studentReadiness.libraryCleared &&
                  overview.studentReadiness.hasActiveLibraryCard,
                detail: `${
                  overview.studentReadiness.hasActiveLibraryCard
                    ? 'Active Digital Library Card issued'
                    : 'Library card not yet active'
                } · ${overview.studentReadiness.activeBorrowsCount} unreturned loan(s)`,
                tab: 'library',
                cta: 'Open Library Desk',
              },
              {
                title: '4. Proctorial Conduct',
                passed: overview.studentReadiness.proctorCleared,
                detail: `Disciplinary status: ${overview.studentReadiness.disciplinaryStatus}`,
                tab: 'students',
                cta: 'Inspect Dossier',
              },
              {
                title: '5. Semester Progression',
                passed:
                  overview.studentReadiness.completedSemesters >= 8 &&
                  overview.studentReadiness.allResultsPublished,
                detail: `${overview.studentReadiness.completedSemesters}/8 semesters completed · ${
                  overview.studentReadiness.allResultsPublished
                    ? 'Final results published'
                    : 'Degree coursework in progress'
                }`,
                tab: 'exams',
                cta: 'Open Exams & Results',
              },
              {
                title: '6. Graduation Certificate Gate',
                passed: overview.studentReadiness.graduationReady,
                detail: overview.studentReadiness.graduationReady
                  ? 'Eligible for auto-verified 4-office Temporary Certificate issuance'
                  : 'Complete prerequisites 1–5 to unlock 1-step automated graduation clearance',
                tab: 'certificates',
                cta: 'Open Certificate Desk',
              },
            ].map((card) => (
              <div
                key={card.title}
                className={`rounded-lg p-5 flex flex-col justify-between gap-4 ${
                  card.passed ? PORTAL_ROLE.calloutTint : PORTAL_ROLE.calloutWarning
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-serif text-base font-medium ${PORTAL_ROLE.heading}`}>
                      {card.title}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        card.passed ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                      }`}
                    >
                      {card.passed ? (
                        <CheckCircle2 className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {card.passed ? 'CLEARED' : 'ACTION NEEDED'}
                    </span>
                  </div>
                  <p className={`text-xs ${PORTAL_ROLE.secondary} leading-relaxed`}>{card.detail}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenTab(card.tab)}
                  className={`${PORTAL_ROLE.btnOutline} inline-flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg cursor-pointer`}
                >
                  <span>{card.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Officer / Admin Queue & Sweep Section */}
      {user.role !== 'student' && overview && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className={`${PORTAL_ROLE.calloutMetric} rounded-lg p-4`}>
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} text-left`}>
                Total Active Items
              </p>
              <p className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} mt-1 tabular-nums text-left`}>
                {overview.counts.total}
              </p>
            </div>
            <div className={`${PORTAL_ROLE.calloutTint} rounded-lg p-4`}>
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} text-left`}>
                Auto-Ready
              </p>
              <p className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} mt-1 tabular-nums text-left`}>
                {overview.counts.ready}
              </p>
            </div>
            <div className={`${PORTAL_ROLE.calloutWarning} rounded-lg p-4`}>
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} text-left`}>
                Held by Checks
              </p>
              <p className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} mt-1 tabular-nums text-left`}>
                {overview.counts.held}
              </p>
            </div>
            <div className={`${PORTAL_ROLE.calloutHonor} rounded-lg p-4`}>
              <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} text-left`}>
                Manual Desk Review
              </p>
              <p className={`font-serif text-2xl font-medium ${PORTAL_ROLE.heading} mt-1 tabular-nums text-left`}>
                {overview.counts.manual}
              </p>
            </div>
          </div>

          {/* Sweep Execution Report */}
          {sweepReport && (
            <div className={`${PORTAL_ROLE.calloutHonor} rounded-lg p-5 space-y-3`}>
              <div className={`flex flex-wrap items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
                <div>
                  <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} text-left`}>
                    Sweep Execution Report · {new Date(sweepReport.ranAt).toLocaleTimeString('en-US')}
                  </p>
                  <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                    {sweepReport.processedCount} Advanced · {sweepReport.heldCount} Held
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSweepReport(null)}
                  className={`${PORTAL_ROLE.btnNeutral} min-h-[44px] sm:min-h-0 px-3 py-1.5 sm:py-1 rounded-lg text-xs cursor-pointer`}
                >
                  Dismiss Report
                </button>
              </div>
              {sweepReport.actions.length === 0 ? (
                <p className={`text-xs ${PORTAL_ROLE.secondary} text-left`}>
                  No automated items required processing during this sweep.
                </p>
              ) : (
                <div className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden text-xs`}>
                  {sweepReport.actions.map((act, idx) => (
                    <div
                      key={`${act.flowType}-${idx}`}
                      className={`${PORTAL_ROLE.row} px-4 py-2.5 flex flex-wrap items-center justify-between gap-2`}
                    >
                      <div className="min-w-0">
                        <p className={`font-medium ${PORTAL_ROLE.heading} truncate text-left`}>{act.target}</p>
                        <p className={`${PORTAL_ROLE.secondary} text-left`}>{act.detail}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold uppercase whitespace-nowrap shrink-0 ${
                          act.outcome === 'processed' ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeWarning
                        }`}
                      >
                        {act.outcome}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Unified Cross-Office Queue */}
          <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
            <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-4`}>
              <div className={`${PORTAL_ROLE.tabBar} inline-flex flex-wrap max-w-full gap-1 p-1 rounded-lg`}>
                {(
                  [
                    { id: 'all', label: `All (${overview.counts.total})` },
                    { id: 'ready', label: `Auto-Ready (${overview.counts.ready})` },
                    { id: 'held', label: `Held (${overview.counts.held})` },
                    { id: 'manual', label: `Manual (${overview.counts.manual})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterMode(tab.id)}
                    className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      filterMode === tab.id ? PORTAL_ROLE.tabActive : PORTAL_ROLE.tab
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by student, ID, or office..."
                  className={`w-full md:w-64 min-h-[44px] sm:min-h-0 pl-8 pr-8 py-1.5 text-xs rounded-lg ${PORTAL_ROLE.input}`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear office flow filter"
                    className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md ${PORTAL_ROLE.secondary} hover:text-[var(--app-heading)] cursor-pointer`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {filteredQueue.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <CheckCircle2 className={`w-7 h-7 ${PORTAL_ROLE.iconBrand} mx-auto`} />
                <p className={`font-serif text-lg ${PORTAL_ROLE.heading}`}>Office Flow Queue Clear</p>
                <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
                  No pending cross-office items match the selected filter for your role scope.
                </p>
              </div>
            ) : (
              <div className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden`}>
                {filteredQueue.map((item) => {
                  const isBusy = busyId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`${PORTAL_ROLE.row} p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`${PORTAL_ROLE.badgeNeutral} px-2 py-0.5 rounded font-mono text-[11px] font-semibold uppercase tracking-wider`}>
                            {item.officeLabel}
                          </span>
                          <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>{item.stage}</span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-semibold uppercase ${
                              item.eligibility === 'ready'
                                ? PORTAL_ROLE.badgeTint
                                : item.eligibility === 'held'
                                ? PORTAL_ROLE.badgeWarning
                                : PORTAL_ROLE.badgeHonor
                            }`}
                          >
                            {item.eligibility === 'ready'
                              ? 'Auto-Ready'
                              : item.eligibility === 'held'
                              ? 'Prerequisite Hold'
                              : 'Manual Review'}
                          </span>
                        </div>
                        <p className={`font-medium text-sm ${PORTAL_ROLE.heading} text-left`}>{item.title}</p>
                        <p className={`text-xs ${PORTAL_ROLE.secondary} text-left`}>{item.subtitle}</p>
                        <p className={`text-xs ${PORTAL_ROLE.body}`}>
                          {item.eligibilityReason}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenTab(item.portalTab)}
                          className={`${PORTAL_ROLE.btnOutline} min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap`}
                        >
                          Open Module
                        </button>
                        {canOperateFlow && (
                          <button
                            type="button"
                            disabled={isBusy || item.eligibility === 'held'}
                            onClick={() => handleAdvanceSingle(item)}
                            className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {isBusy ? 'Processing...' : item.actionLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Automation Policy Rules Grid */}
      {overview && (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
            <div className="flex items-center gap-2">
              <Sliders className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
              <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
                Institutional Automation Policy Rules
              </h3>
            </div>
            <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary}`}>
              {user.role === 'admin'
                ? 'Admin Office may toggle live triggers below'
                : 'Managed by Central Admin Office'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {RULE_DEFINITIONS.map((rule) => {
              const enabled = overview.rules[rule.key];
              const isSaving = savingRuleKey === rule.key;
              return (
                <div
                  key={rule.key}
                  className={`${PORTAL_ROLE.cardSubtle} p-4 rounded-xl flex items-start justify-between gap-4`}
                >
                  <div className="space-y-1">
                    <p className={`text-sm font-medium ${PORTAL_ROLE.heading} text-left`}>{rule.label}</p>
                    <p className={`text-xs ${PORTAL_ROLE.secondary} leading-relaxed`}>
                      {rule.description}
                    </p>
                  </div>

                  {user.role === 'admin' ? (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleToggleRule(rule.key, !enabled)}
                      aria-pressed={enabled}
                      className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 sm:py-1 rounded-lg font-mono text-[11px] font-semibold shrink-0 cursor-pointer transition-colors ${
                        enabled ? PORTAL_ROLE.btnPrimary : PORTAL_ROLE.btnNeutral
                      }`}
                    >
                      {isSaving ? '...' : enabled ? 'ENABLED' : 'PAUSED'}
                    </button>
                  ) : (
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[11px] font-semibold shrink-0 ${
                        enabled ? PORTAL_ROLE.badgeTint : PORTAL_ROLE.badgeNeutral
                      }`}
                    >
                      {enabled ? 'ACTIVE' : 'MANUAL'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Automated & Office Activity Feed */}
      {overview && overview.recentAuditLogs.length > 0 && (
        <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-4 shadow-2xs`}>
          <div className={`flex items-center gap-2 border-b ${PORTAL_ROLE.dividerSubtle} pb-3`}>
            <Activity className={`w-4 h-4 ${PORTAL_ROLE.iconHonor}`} />
            <h3 className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading}`}>
              Recent Campus Office Activity Feed
            </h3>
          </div>
          <div className={`divide-y ${PORTAL_ROLE.dividerSubtle} rounded-xl border ${PORTAL_ROLE.divider} overflow-hidden text-xs`}>
            {deduplicateById(overview.recentAuditLogs).slice(0, 8).map((log, idx) => (
              <div
                key={log.id || `audit-${idx}`}
                className={`${PORTAL_ROLE.row} px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 transition-colors`}
              >
                <div className="min-w-0">
                  <span className={`font-medium ${PORTAL_ROLE.heading}`}>{log.action}</span>
                  <span className={PORTAL_ROLE.secondary}> — {log.target}</span>
                </div>
                <span className={`font-mono ${PORTAL_ROLE.secondary} tabular-nums shrink-0`}>
                  {log.actorName} ({log.actorRole})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
