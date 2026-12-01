'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Eye, Maximize2, Minimize2 } from 'lucide-react';
import { resolveUniversityContent } from '../lib/cmsDefaults';
import type { AppRoute } from '../lib/routes';
import type { GovernanceTabKind } from '../types/pust';
import { CgpaCalculator } from './CgpaCalculator';
import { EditTriggerButton } from './EditTriggerButton';
import { MotionCard, MotionReveal, SubPagePanel } from './MotionPrimitives';
import { usePust } from './PustContext';
import { PageHeaderAndSectionSkeleton } from './PustSkeletons';
import { ScrollableFilterBar } from './ScrollableFilterBar';

interface GovernanceSectionProps {
  route: AppRoute;
  onNavigate?: (route: AppRoute | string) => void;
}

const GOVERNANCE_TABS: Array<{
  route: AppRoute;
  tabKey: GovernanceTabKind;
  label: string;
  code: string;
  heading: string;
  subtitle: string;
}> = [
  {
    route: '/governance/pust-act',
    tabKey: 'pust-act',
    label: 'PUST Act',
    code: 'ACT NO. 43 OF 2001 · PASSED 15 JULY 2001 · EFFECTIVE 12 OCT 2008',
    heading: 'Pabna University of Science and Technology Act, 2001',
    subtitle:
      'Statutory charter enacted by the Parliament of Bangladesh (Act No. 43 of 2001, passed 15 July 2001 and operationalized via Gazette notification on 12 October 2008) establishing PUST as a public university for science and technology.',
  },
  {
    route: '/governance/regent-board',
    tabKey: 'regent-board',
    label: 'Regent Board',
    code: 'STATUTORY BODY · SECTION 18',
    heading: 'The Regent Board',
    subtitle:
      'Highest executive and policy-making governing authority responsible for statutes, university administration, property stewardship, and senior appointments.',
  },
  {
    route: '/governance/academic-council',
    tabKey: 'academic-council',
    label: 'Academic Council',
    code: 'STATUTORY BODY · SECTION 21',
    heading: 'The Academic Council',
    subtitle:
      'Principal academic body governing curricula, degree standards, faculties, examinations, research supervision, and departmental ordinances across all university departments.',
  },
  {
    route: '/governance/finance-committee',
    tabKey: 'finance-committee',
    label: 'Finance Committee',
    code: 'STATUTORY BODY · SECTION 24',
    heading: 'The Finance Committee',
    subtitle:
      'Statutory financial oversight body reviewing annual revenue and development budgets, UGC allocations, audit compliance, and capital infrastructure grants.',
  },
  {
    route: '/governance/academic-ordinance',
    tabKey: 'academic-ordinance',
    label: 'Academic Ordinance',
    code: 'REGULATIONS · SEMESTER & GRADING',
    heading: 'Academic Ordinance & Examination Regulations',
    subtitle:
      'Uniform rules governing undergraduate and postgraduate credit systems, 4.00 grading scale, attendance eligibility, semester promotion, and degree conferral.',
  },
];

export function GovernanceSection({ route }: GovernanceSectionProps) {
  const { profile, loadingData, dataError, retryLoad } = usePust();
  const [showActPreview, setShowActPreview] = useState(false);
  const [expandedPreview, setExpandedPreview] = useState(false);

  if (loadingData && !profile) {
    return <PageHeaderAndSectionSkeleton />;
  }

  if (!profile) {
    return (
      <section className="pust-container py-8 sm:py-12 lg:py-16">
        <div className="rounded-2xl border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] p-6 space-y-3">
          <h1 className="font-serif text-xl font-medium text-[var(--app-danger-text)]">
            Statutory Governance Data Unavailable
          </h1>
          <p className="text-sm text-[var(--app-danger-text)] opacity-90">
            {dataError || 'Unable to load governance records from the university server.'}
          </p>
          <button
            type="button"
            onClick={() => retryLoad()}
            className="px-4 py-2.5 min-h-[44px] sm:min-h-[40px] text-xs font-semibold rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      </section>
    );
  }

  const { governanceContent } = resolveUniversityContent(profile);

  const activeRoute =
    route === '/governance' || route === '/governance/university-act'
      ? '/governance/pust-act'
      : route;
  const activeTab =
    GOVERNANCE_TABS.find((t) => t.route === activeRoute) || GOVERNANCE_TABS[0];

  return (
    <section className="editable-region pust-container py-8 sm:py-12 lg:py-16 space-y-7 sm:space-y-10">
      {/* Header + Sub-Navigation Bar */}
      <div className="border-b border-[var(--app-border)] pb-6 space-y-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--app-accent-text)]">
              Statutory Governance · {activeTab.code}
            </p>
            <EditTriggerButton
              target={{ kind: 'governance', tab: activeTab.tabKey }}
              label={`Edit ${activeTab.label}`}
              variant="compact"
            />
          </div>
          <h1 className="font-serif text-fluid-h1 font-semibold text-[var(--app-text)] tracking-tight">
            {route === '/governance'
              ? 'University Governance & Statutory Framework'
              : activeTab.heading}
          </h1>
          <p className="text-fluid-lead text-[var(--app-text-secondary)] leading-[1.72] pust-prose-measure">
            {activeTab.subtitle}
          </p>
        </div>

        <ScrollableFilterBar
          as="nav"
          variant="plain"
          aria-label="Governance sub-navigation"
          trackClassName="gap-2 py-0.5"
        >
          {GOVERNANCE_TABS.map((tab) => {
            const isActive = activeRoute === tab.route;
            return (
              <Link
                key={tab.route}
                href={tab.route}
                className={`inline-flex items-center px-4 py-2 min-h-[44px] sm:min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[var(--app-accent)] text-[var(--app-accent-ink)] border-[var(--app-accent)]'
                    : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)]'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </ScrollableFilterBar>
      </div>

      {/* Content by Governance Sub-Page */}
      <SubPagePanel subKey={activeRoute}>
        {activeRoute === '/governance/pust-act' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <MotionReveal className="lg:col-span-7 space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)]">
                  Statutory Mandate Under the PUST Act (Act No. 43 of 2001)
                </h2>
                <p className="text-[15.5px] leading-[1.78] text-[var(--app-text-secondary)] pust-prose-measure">
                  {governanceContent.actIntro}
                </p>
                <div className="rounded-2xl divide-y divide-[var(--app-border)] border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                  {governanceContent.actClauses.map((item, idx) => (
                    <div key={`${item.clause}-${idx}`} className="p-5 space-y-1.5 hover:bg-[var(--app-surface-2)] transition-colors">
                      <p className="font-mono text-xs font-semibold text-[var(--app-accent-text)] text-left">{item.clause}</p>
                      <p className="text-sm text-[var(--app-text-secondary)] leading-relaxed">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </MotionReveal>

              <MotionReveal delay={0.05} className="lg:col-span-5">
                <aside className="card-surface-gradient-alt rounded-2xl border border-[var(--app-border)] overflow-hidden">
                  <div className="p-6 space-y-5">
                    <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--app-accent-text)] text-left">
                      Official Bangladesh Laws Citation
                    </p>
                    <dl className="divide-y divide-[var(--app-border)] border-y border-[var(--app-border)] text-sm">
                      {governanceContent.actCitations.map((item, idx) => (
                        <div
                          key={`${item.label}-${idx}`}
                          className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4"
                        >
                          <dt className="text-[var(--app-text-muted)] font-medium">{item.label}</dt>
                          <dd className="font-mono font-semibold text-[var(--app-text)] sm:text-right break-words">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {governanceContent.officialActUrl && (
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowActPreview((prev) => !prev)}
                          className="btn-primary-sheen min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg text-white active:scale-[0.98] transition-transform cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {showActPreview ? 'Hide Official Page Preview' : 'Preview Official Act Page'}
                        </button>
                        <a
                          href={governanceContent.officialActUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[38px] text-xs font-medium rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors"
                        >
                          Open Source Page
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                </aside>
              </MotionReveal>
            </div>

            {/* Live Embedded Preview of Official Bangladesh Laws Page */}
            {showActPreview && governanceContent.officialActUrl && (
              <MotionReveal>
                <div className="rounded-2xl border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[var(--app-border)] bg-[var(--app-surface-2)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--app-accent-text)] text-left">
                      Official Document Preview · Legislative &amp; Parliamentary Affairs Division
                    </p>
                    <a
                      href={governanceContent.officialActUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-xs text-[var(--app-text-secondary)] hover:text-[var(--app-accent-text)] underline break-all"
                    >
                      {governanceContent.officialActUrl}
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedPreview((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent-border)] hover:text-[var(--app-accent-text)] transition-colors cursor-pointer"
                    >
                      {expandedPreview ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          Standard Height
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          Expand View
                        </>
                      )}
                    </button>
                    <a
                      href={governanceContent.officialActUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-[36px] text-xs font-medium rounded-lg bg-[var(--app-accent)] text-[var(--app-accent-ink)] hover:bg-[var(--app-accent-hover)] transition-colors"
                    >
                      Open in New Tab
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <iframe
                  src={governanceContent.officialActUrl}
                  title="Pabna University of Science and Technology Act, 2001 — Laws of Bangladesh"
                  referrerPolicy="no-referrer"
                  className={`w-full bg-white border-0 transition-all ${
                    expandedPreview ? 'h-[520px] sm:h-[780px]' : 'h-[380px] sm:h-[520px]'
                  }`}
                />
                </div>
              </MotionReveal>
            )}
          </div>
        )}

        {activeRoute === '/governance/regent-board' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <MotionReveal className="lg:col-span-7 rounded-2xl border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--app-border)] bg-[var(--app-surface-2)]">
                  <h2 className="font-serif text-xl font-medium text-[var(--app-text)]">
                    Composition of the Regent Board
                  </h2>
                </div>
                <div className="divide-y divide-[var(--app-border)]">
                  {governanceContent.regentBoardMembers.map((m, idx) => (
                    <div
                      key={`${m.designation}-${idx}`}
                      className="px-5 py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 items-baseline text-sm"
                    >
                      <p className="sm:col-span-4 font-mono text-xs font-semibold text-[var(--app-accent-text)] text-left">
                        {m.seat}
                      </p>
                      <p className="sm:col-span-6 text-[var(--app-text)] font-medium text-left">{m.designation}</p>
                      <p className="sm:col-span-2 sm:text-right font-mono text-xs font-medium text-[var(--app-text-muted)]">
                        {m.term}
                      </p>
                    </div>
                  ))}
                </div>
              </MotionReveal>

              <MotionReveal className="lg:col-span-5 space-y-4 card-surface-gradient-alt rounded-2xl border border-[var(--app-border)] p-6">
                <h2 className="font-serif text-xl font-semibold text-[var(--app-text)]">
                  Core Executive Functions
                </h2>
                <ul className="space-y-3 text-sm text-[var(--app-text-secondary)] leading-relaxed list-disc pl-5 prose-justify">
                  {governanceContent.regentFunctions.map((fn, idx) => (
                    <li key={idx}>{fn}</li>
                  ))}
                </ul>
              </MotionReveal>
            </div>
          </div>
        )}

        {activeRoute === '/governance/academic-council' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <MotionReveal className="space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)]">
                  Mandate &amp; Jurisdiction of the Academic Council
                </h2>
                <p className="text-[15.5px] leading-[1.78] text-[var(--app-text-secondary)] pust-prose-measure">
                  {governanceContent.academicCouncilIntro}
                </p>
              </MotionReveal>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                {governanceContent.academicCouncilCards.map((card, idx) => (
                  <MotionCard
                    key={`${card.title}-${idx}`}
                    delay={idx * 0.04}
                    className={`h-full flex flex-col p-5 rounded-2xl border border-[var(--app-border)] hover:border-[var(--app-accent-border)] space-y-1.5 transition-colors ${
                      idx % 2 === 0 ? 'card-surface-gradient' : 'card-surface-gradient-alt'
                    }`}
                  >
                    <h3 className="font-serif text-lg font-semibold text-[var(--app-text)] text-left">{card.title}</h3>
                    <p className="text-xs text-[var(--app-text-secondary)] leading-relaxed">{card.detail}</p>
                  </MotionCard>
                ))}
              </div>
            </div>

            <MotionReveal delay={0.05} className="lg:col-span-5 rounded-2xl border border-[var(--app-border)] card-surface-gradient-alt p-6 space-y-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--app-accent-text)] text-left">
                Council Structure
              </p>
              <dl className="divide-y divide-[var(--app-border)] text-sm">
                {governanceContent.academicCouncilStructure.map((row, idx) => (
                  <div
                    key={`${row.label}-${idx}`}
                    className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4"
                  >
                    <dt className="text-[var(--app-text-muted)]">{row.label}</dt>
                    <dd className="font-semibold text-[var(--app-text)] sm:text-right">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <Link
                href="/academics/faculty"
                className="inline-block text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
              >
                View All Faculty Deans &amp; Departments →
              </Link>
            </MotionReveal>
          </div>
        )}

        {activeRoute === '/governance/finance-committee' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <MotionReveal className="lg:col-span-7 space-y-5">
              <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)]">
                Financial Stewardship &amp; Audit Oversight
              </h2>
              <p className="text-[15.5px] leading-[1.78] text-[var(--app-text-secondary)] pust-prose-measure">
                {governanceContent.financeCommitteeIntro}
              </p>
              <div className="rounded-2xl divide-y divide-[var(--app-border)] border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                {governanceContent.financeCommitteeScopes.map((item, idx) => (
                  <div key={`${item.scope}-${idx}`} className="p-5 space-y-1 hover:bg-[var(--app-surface-2)] transition-colors">
                    <p className="font-serif text-lg font-semibold text-[var(--app-text)] text-left">{item.scope}</p>
                    <p className="text-sm text-[var(--app-text-secondary)] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </MotionReveal>

            <MotionReveal delay={0.05} className="lg:col-span-5 card-surface-gradient-alt rounded-2xl border border-[var(--app-border)] p-6 space-y-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--app-accent-text)] text-left">
                Committee Leadership
              </p>
              <dl className="divide-y divide-[var(--app-border)] text-sm">
                {governanceContent.financeCommitteeLeadership.map((row, idx) => (
                  <div
                    key={`${row.label}-${idx}`}
                    className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4"
                  >
                    <dt className="text-[var(--app-text-muted)]">{row.label}</dt>
                    <dd className="font-semibold text-[var(--app-text)] sm:text-right">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </MotionReveal>
          </div>
        )}

        {activeRoute === '/governance/academic-ordinance' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <MotionReveal className="lg:col-span-6 space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-[var(--app-text)]">
                  Unified 4.00 Grading Scale &amp; Credit Rules
                </h2>
                <p className="text-[15px] text-[var(--app-text-secondary)] leading-relaxed pust-prose-measure">
                  {governanceContent.ordinanceIntro}
                </p>

                <div className="rounded-xl divide-y divide-[var(--app-border)] border border-[var(--app-border)] card-surface-gradient-alt text-sm overflow-hidden">
                  {governanceContent.ordinanceRules.map((rule, idx) => (
                    <div
                      key={`${rule.label}-${idx}`}
                      className="p-4 flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4"
                    >
                      <span className="text-[var(--app-text-muted)]">{rule.label}</span>
                      <span className="font-mono font-semibold text-[var(--app-text)] sm:text-right">
                        {rule.value}
                      </span>
                    </div>
                  ))}
                </div>
              </MotionReveal>

              <MotionReveal delay={0.05} className="lg:col-span-6 rounded-2xl border border-[var(--app-border)] card-surface-gradient overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[var(--app-border)] bg-[var(--app-surface-2)]">
                  <h3 className="font-serif text-lg font-semibold text-[var(--app-text)]">
                    PUST Official Letter Grade &amp; Grade Point Table
                  </h3>
                </div>
                <div className="md:hidden divide-y divide-[var(--app-border)]">
                  {governanceContent.gradingScale.map((row, idx) => (
                    <div key={`m-${row.letter}-${idx}`} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-medium tabular-nums text-[var(--app-text-secondary)]">
                          {row.range}
                        </p>
                        <p className="text-sm text-[var(--app-text)] truncate">{row.remarks}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-base font-bold text-[var(--app-accent-text)]">
                          {row.letter}
                        </span>
                        <span className="block font-mono text-xs tabular-nums text-[var(--app-text-muted)]">
                          GP {row.gp}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-xs sm:text-sm">
                    <thead className="border-b border-[var(--app-border)] bg-[var(--app-surface-2)] font-mono text-xs font-semibold text-[var(--app-text-secondary)]">
                      <tr>
                        <th className="px-4 py-2.5">Numerical Marks</th>
                        <th className="px-4 py-2.5">Letter Grade</th>
                        <th className="px-4 py-2.5">Grade Point</th>
                        <th className="px-4 py-2.5">Assessment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--app-border)]">
                      {governanceContent.gradingScale.map((row, idx) => (
                        <tr key={`${row.letter}-${idx}`} className="hover:bg-[var(--app-surface-2)]">
                          <td className="px-4 py-2 font-mono tabular-nums text-[var(--app-text-secondary)]">
                            {row.range}
                          </td>
                          <td className="px-4 py-2 font-mono font-semibold text-[var(--app-accent-text)]">
                            {row.letter}
                          </td>
                          <td className="px-4 py-2 font-mono font-semibold tabular-nums text-[var(--app-text)]">
                            {row.gp}
                          </td>
                          <td className="px-4 py-2 text-[var(--app-text-secondary)]">{row.remarks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </MotionReveal>
            </div>

            <MotionReveal>
              <CgpaCalculator />
            </MotionReveal>
          </div>
        )}
      </SubPagePanel>
    </section>
  );
}
