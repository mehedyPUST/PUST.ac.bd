'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Eye,
  Info,
  RefreshCw,
  ScrollText,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { pustApi } from '../../lib/api';
import { PORTAL_ROLE } from './portalTheme';
import type {
  AuditLogCategory,
  AuditLogRecord,
  AuditLogSeverity,
  UserRole,
} from '../../types/pust';

const AUDIT_CATEGORIES: AuditLogCategory[] = [
  'Privilege & Security',
  'Account & Access',
  'Governance & CMS',
  'Finance & Config',
  'Academic & Workflow',
];

const SEVERITY_LABEL: Record<AuditLogSeverity, string> = {
  critical: 'Critical',
  elevated: 'Elevated',
  standard: 'Standard',
};

function sanitizeCsvCell(value: string): string {
  const str = String(value ?? '');
  const escaped = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${escaped.replace(/"/g, '""')}"`;
}

function formatAuditTimestamp(iso: string): { date: string; time: string } {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { date: iso.slice(0, 10), time: iso.slice(11, 19) || '00:00:00' };
  }
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  const hh = String(parsed.getHours()).padStart(2, '0');
  const min = String(parsed.getMinutes()).padStart(2, '0');
  const sec = String(parsed.getSeconds()).padStart(2, '0');
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}:${sec}` };
}

function SeverityMarker({ severity }: { severity: AuditLogSeverity }) {
  if (severity === 'critical') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-semibold whitespace-nowrap ${PORTAL_ROLE.badgeDanger}`}>
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
        <span>Critical</span>
      </span>
    );
  }
  if (severity === 'elevated') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-semibold whitespace-nowrap ${PORTAL_ROLE.badgeWarning}`}>
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>Elevated</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-medium whitespace-nowrap ${PORTAL_ROLE.badgeNeutral}`}>
      <Info className="w-3.5 h-3.5 shrink-0" />
      <span>Standard</span>
    </span>
  );
}

export function AdminAuditLogPanel() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | AuditLogCategory>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | AuditLogSeverity>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);

  const loadLogs = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await pustApi.getAuditLogs({ limit: 300 });
      setLogs(res.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load system audit logs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLogs(false);
  }, [loadLogs]);

  useEffect(() => {
    if (!selectedLog) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSelectedLog(null);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedLog]);

  const metrics = useMemo(() => {
    const total = logs.length;
    const criticalPrivilege = logs.filter(
      (l) => l.severity === 'critical' || l.category === 'Privilege & Security'
    ).length;
    const accountEvents = logs.filter((l) => l.category === 'Account & Access').length;
    const configGovernance = logs.filter(
      (l) => l.category === 'Governance & CMS' || l.category === 'Finance & Config'
    ).length;
    return { total, criticalPrivilege, accountEvents, configGovernance };
  }, [logs]);

  const availableRoles = useMemo(() => {
    const set = new Set<UserRole>();
    logs.forEach((l) => set.add(l.actorRole));
    return Array.from(set).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      const category = entry.category || 'Academic & Workflow';
      const severity = entry.severity || 'standard';
      if (categoryFilter !== 'ALL' && category !== categoryFilter) return false;
      if (severityFilter !== 'ALL' && severity !== severityFilter) return false;
      if (roleFilter !== 'ALL' && entry.actorRole !== roleFilter) return false;
      if (!q) return true;
      const hay = [
        entry.actorName,
        entry.actorEmail || '',
        entry.actorRole,
        entry.action,
        entry.target,
        entry.details || '',
        category,
        severity,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [logs, searchQuery, categoryFilter, severityFilter, roleFilter]);

  function handleExportCsv() {
    const headers = [
      'S.N',
      'Timestamp',
      'Severity',
      'Category',
      'Actor Name',
      'Actor Role',
      'Actor Email',
      'Action',
      'Target',
      'Details',
    ];
    const rows = filteredLogs.map((log, idx) => [
      sanitizeCsvCell(String(idx + 1)),
      sanitizeCsvCell(log.timestamp),
      sanitizeCsvCell(SEVERITY_LABEL[log.severity || 'standard']),
      sanitizeCsvCell(log.category || 'Academic & Workflow'),
      sanitizeCsvCell(log.actorName),
      sanitizeCsvCell(log.actorRole),
      sanitizeCsvCell(log.actorEmail || ''),
      sanitizeCsvCell(log.action),
      sanitizeCsvCell(log.target),
      sanitizeCsvCell(log.details || ''),
    ]);

    const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows.map((r) => r.join(','))].join(
      '\n'
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pust-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  function resetFilters() {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setSeverityFilter('ALL');
    setRoleFilter('ALL');
  }

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'ALL' ||
    severityFilter !== 'ALL' ||
    roleFilter !== 'ALL';

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className={`${PORTAL_ROLE.card} rounded-lg p-4 sm:p-6 space-y-5 shadow-2xs`}>
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b ${PORTAL_ROLE.dividerSubtle} pb-4`}>
          <div className="space-y-1">
            <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} font-semibold`}>
              Security &amp; Accountability Ledger
            </p>
            <h2 className={`font-serif text-xl sm:text-2xl font-medium ${PORTAL_ROLE.heading}`}>
              Administrator Audit Log
            </h2>
            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
              Immutable record of account provisioning, role and privilege changes, password resets,
              and system configuration actions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadLogs(true)}
              disabled={refreshing}
              className={`${PORTAL_ROLE.btnOutline} inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh Log'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredLogs.length === 0}
              className={`${PORTAL_ROLE.btnPrimary} inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV ({filteredLogs.length})</span>
            </button>
          </div>
        </div>

        {/* 4-Column KPI Summary Strip */}
        <dl className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`${PORTAL_ROLE.cardSubtle} rounded-lg px-3.5 py-3 sm:px-4`}>
            <dt className={`text-[11px] ${PORTAL_ROLE.secondary}`}>Total Recorded Events</dt>
            <dd className={`font-mono text-xl sm:text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {loading ? '...' : metrics.total}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutUrgent} rounded-lg px-3.5 py-3 sm:px-4`}>
            <dt className={`text-[11px] ${PORTAL_ROLE.secondary}`}>Privilege &amp; Security</dt>
            <dd className={`font-mono text-xl sm:text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {loading ? '...' : metrics.criticalPrivilege}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutWarning} rounded-lg px-3.5 py-3 sm:px-4`}>
            <dt className={`text-[11px] ${PORTAL_ROLE.secondary}`}>Account &amp; Access</dt>
            <dd className={`font-mono text-xl sm:text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {loading ? '...' : metrics.accountEvents}
            </dd>
          </div>
          <div className={`${PORTAL_ROLE.calloutHonor} rounded-lg px-3.5 py-3 sm:px-4`}>
            <dt className={`text-[11px] ${PORTAL_ROLE.secondary}`}>Governance &amp; Finance</dt>
            <dd className={`font-mono text-xl sm:text-2xl font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-0.5`}>
              {loading ? '...' : metrics.configGovernance}
            </dd>
          </div>
        </dl>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
          <div className="lg:col-span-5 relative">
            <Search className={`w-3.5 h-3.5 ${PORTAL_ROLE.secondary} absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none`} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search audit logs"
              placeholder="Search actor, email, action, target, or change details..."
              className={`w-full pl-8 pr-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | AuditLogCategory)}
              aria-label="Filter by audit category"
              className={`w-full px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            >
              <option value="ALL">All Event Categories</option>
              {AUDIT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | AuditLogSeverity)}
              aria-label="Filter by severity"
              className={`w-full px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            >
              <option value="ALL">All Severities</option>
              <option value="critical">Critical Only</option>
              <option value="elevated">Elevated</option>
              <option value="standard">Standard</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'ALL' | UserRole)}
              aria-label="Filter by actor role"
              className={`w-full px-3 py-2 text-xs rounded-lg ${PORTAL_ROLE.input}`}
            >
              <option value="ALL">All Actor Roles</option>
              {availableRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className={`${PORTAL_ROLE.calloutDanger} rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-xs`}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadLogs(false)}
            className={`${PORTAL_ROLE.chromeBtn} px-3 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap`}
          >
            Retry
          </button>
        </div>
      )}

      {/* Structured Event Ledger */}
      <div className={`${PORTAL_ROLE.card} rounded-lg overflow-hidden shadow-2xs`}>
        <div className={`px-5 py-3.5 ${PORTAL_ROLE.tableHead} flex flex-wrap items-center justify-between gap-2`}>
          <div className="flex items-center gap-2">
            <ScrollText className={`w-4 h-4 ${PORTAL_ROLE.iconBrand}`} />
            <h3 className={`font-serif text-base font-medium ${PORTAL_ROLE.heading}`}>
              Recorded Audit Events ({filteredLogs.length})
            </h3>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className={`text-xs font-semibold ${PORTAL_ROLE.link} cursor-pointer whitespace-nowrap`}
            >
              Reset Filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true">
            {[1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                className="h-10 rounded-lg bg-[var(--app-surface-3)] animate-pulse"
              />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className={`text-sm font-medium ${PORTAL_ROLE.heading}`}>
              No audit records match your current filters.
            </p>
            <p className={`text-xs ${PORTAL_ROLE.secondary}`}>
              Critical admin events such as account creation, role escalation, password resets, and
              system rule updates appear here automatically.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className={`${PORTAL_ROLE.btnPrimary} px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap`}
              >
                Show All Audit Events
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={`md:hidden divide-y ${PORTAL_ROLE.dividerSubtle}`}>
              {filteredLogs.map((log, idx) => {
                const { date, time } = formatAuditTimestamp(log.timestamp);
                const severity = log.severity || 'standard';
                const category = log.category || 'Academic & Workflow';
                return (
                  <div
                    key={`m-${log.id}`}
                    onClick={() => setSelectedLog(log)}
                    className={`${PORTAL_ROLE.row} p-4 space-y-2.5 cursor-pointer text-xs`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
                          #{String(idx + 1).padStart(2, '0')}
                        </span>
                        <SeverityMarker severity={severity} />
                      </div>
                      <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums shrink-0`}>
                        {date} · {time}
                      </span>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className={`font-semibold ${PORTAL_ROLE.heading}`}>{log.action}</p>
                      <p className={`${PORTAL_ROLE.body} break-words`}>{log.target}</p>
                      {log.details && (
                        <p className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} line-clamp-2 break-words`}>
                          {log.details}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="min-w-0 text-[11px]">
                        <span className={`font-semibold ${PORTAL_ROLE.heading}`}>{log.actorName}</span>
                        <span className={`ml-1.5 font-mono ${PORTAL_ROLE.secondary}`}>
                          {log.actorRole} · {category}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        className={`${PORTAL_ROLE.btnOutline} inline-flex items-center gap-1 min-h-[36px] px-3 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors`}
                      >
                        <Eye className="w-3 h-3" />
                        <span>Details</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[820px] text-left border-collapse text-xs">
                <thead>
                  <tr className={`${PORTAL_ROLE.tableHead} font-mono text-[11px] font-semibold uppercase tracking-wider`}>
                    <th className="py-2.5 pl-5 pr-3 w-14">S.N</th>
                    <th className="py-2.5 px-3 w-36">Timestamp</th>
                    <th className="py-2.5 px-3 w-44">Severity &amp; Category</th>
                    <th className="py-2.5 px-3 w-52">Actor</th>
                    <th className="py-2.5 px-3">Action &amp; Target</th>
                    <th className="py-2.5 pl-3 pr-5 text-right w-24">Inspect</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${PORTAL_ROLE.dividerSubtle}`}>
                  {filteredLogs.map((log, idx) => {
                    const { date, time } = formatAuditTimestamp(log.timestamp);
                    const severity = log.severity || 'standard';
                    const category = log.category || 'Academic & Workflow';
                    return (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className={`${PORTAL_ROLE.row} cursor-pointer`}
                      >
                        <td className={`py-3 pl-5 pr-3 font-mono ${PORTAL_ROLE.secondary} tabular-nums align-top`}>
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums align-top">
                          <span className={`block font-medium ${PORTAL_ROLE.heading}`}>{date}</span>
                          <span className={`block text-[11px] ${PORTAL_ROLE.secondary}`}>{time}</span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <SeverityMarker severity={severity} />
                          <span className={`block text-[11px] ${PORTAL_ROLE.secondary} mt-1`}>{category}</span>
                        </td>
                        <td className="py-3 px-3 align-top">
                          <span className={`block font-semibold ${PORTAL_ROLE.heading} truncate max-w-[200px]`}>
                            {log.actorName}
                          </span>
                          <span className={`block font-mono text-[11px] ${PORTAL_ROLE.secondary} truncate max-w-[200px]`}>
                            {log.actorRole}
                            {log.actorEmail ? ` · ${log.actorEmail}` : ''}
                          </span>
                        </td>
                        <td className="py-3 px-3 align-top min-w-[240px]">
                          <span className={`block font-semibold ${PORTAL_ROLE.heading}`}>{log.action}</span>
                          <span className={`block ${PORTAL_ROLE.body} mt-0.5 break-words`}>{log.target}</span>
                          {log.details && (
                            <span className={`block font-mono text-[11px] ${PORTAL_ROLE.secondary} mt-1 line-clamp-1`}>
                              {log.details}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right align-top">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLog(log);
                            }}
                            className={`${PORTAL_ROLE.btnOutline} inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors`}
                          >
                            <Eye className="w-3 h-3" />
                            <span>Details</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Audit Event Inspector Modal */}
      {selectedLog && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center ${PORTAL_ROLE.modalBackdrop} p-0 sm:p-4`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-detail-title"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className={`w-full max-w-xl ${PORTAL_ROLE.modal} rounded-t-3xl sm:rounded-lg overflow-hidden max-h-[92dvh] flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[var(--app-border-strong)]" />
            </div>
            <div className={`px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 border-b ${PORTAL_ROLE.dividerSubtle} ${PORTAL_ROLE.banner} flex items-center justify-between gap-3 shrink-0`}>
              <div className="min-w-0">
                <p className={`font-mono text-[11px] uppercase tracking-[0.14em] ${PORTAL_ROLE.secondary}`}>
                  Audit Event Inspector
                </p>
                <h3 id="audit-detail-title" className={`font-serif text-lg font-medium ${PORTAL_ROLE.heading} truncate`}>
                  {selectedLog.action}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close audit detail modal"
                className={`${PORTAL_ROLE.chromeBtn} min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] inline-flex items-center justify-center rounded-xl sm:rounded-lg cursor-pointer shrink-0`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={`${PORTAL_ROLE.cardSubtle} rounded-lg p-3`}>
                  <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                    Severity &amp; Category
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <SeverityMarker severity={selectedLog.severity || 'standard'} />
                    <span className={PORTAL_ROLE.secondary}>·</span>
                    <span className={`font-medium ${PORTAL_ROLE.body}`}>
                      {selectedLog.category || 'Academic & Workflow'}
                    </span>
                  </div>
                </div>
                <div className={`${PORTAL_ROLE.cardSubtle} rounded-lg p-3`}>
                  <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                    Recorded Timestamp
                  </p>
                  <p className={`font-mono font-semibold ${PORTAL_ROLE.heading} tabular-nums mt-1 break-all`}>
                    {selectedLog.timestamp}
                  </p>
                </div>
              </div>

              <div className={`${PORTAL_ROLE.card} rounded-lg p-4 space-y-2.5`}>
                <div>
                  <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                    Performed By
                  </p>
                  <p className={`text-sm font-semibold ${PORTAL_ROLE.heading} mt-0.5`}>
                    {selectedLog.actorName}{' '}
                    <span className={`font-mono text-xs font-medium ${PORTAL_ROLE.badgeNeutral} px-1.5 py-0.5 rounded`}>
                      {selectedLog.actorRole}
                    </span>
                  </p>
                  {selectedLog.actorEmail && (
                    <p className={`font-mono text-xs ${PORTAL_ROLE.secondary} mt-0.5 break-all`}>
                      {selectedLog.actorEmail}
                    </p>
                  )}
                </div>

                <div className={`border-t ${PORTAL_ROLE.dividerSubtle} pt-2.5`}>
                  <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                    Target Subject
                  </p>
                  <p className={`text-sm font-medium ${PORTAL_ROLE.heading} mt-0.5 break-words`}>
                    {selectedLog.target}
                  </p>
                </div>

                {selectedLog.details && (
                  <div className={`border-t ${PORTAL_ROLE.dividerSubtle} pt-2.5`}>
                    <p className={`font-mono text-[10px] uppercase tracking-wider ${PORTAL_ROLE.secondary}`}>
                      Change &amp; Context Details
                    </p>
                    <p className={`${PORTAL_ROLE.cardSubtle} font-mono text-xs ${PORTAL_ROLE.body} rounded-lg p-3 mt-1.5 leading-relaxed break-words`}>
                      {selectedLog.details}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} truncate min-w-0`}>
                  ID: {selectedLog.id}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className={`${PORTAL_ROLE.btnPrimary} min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg font-semibold cursor-pointer whitespace-nowrap`}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
