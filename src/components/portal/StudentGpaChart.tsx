'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { GpaChartPoint } from '../../lib/studentDashboard';
import { usePust } from '../PustContext';
import { PORTAL_ROLE } from './portalTheme';

interface StudentGpaChartProps {
  data: GpaChartPoint[];
  cumulativeCgpa?: number;
  selectedSemester?: 'all' | number;
  onSelectSemester?: (semester: 'all' | number) => void;
  isPreview?: boolean;
}

interface ChartTooltipPayload {
  payload?: GpaChartPoint;
}

function GpaTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ChartTooltipPayload[];
}) {
  const point = active && payload && payload.length > 0 ? payload[0]?.payload : undefined;
  if (!point) return null;

  return (
    <div
      className={`rounded-xl ${PORTAL_ROLE.modal} px-3.5 py-2.5 shadow-md text-xs space-y-1.5 min-w-[185px]`}
    >
      <div
        className={`flex items-center justify-between gap-3 border-b ${PORTAL_ROLE.dividerSubtle} pb-1`}
      >
        <span className={`font-semibold ${PORTAL_ROLE.heading}`}>
          Semester {point.semester}
        </span>
        <span className={`font-mono text-[11px] ${PORTAL_ROLE.secondary} tabular-nums`}>
          {point.session}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums">
        <span className={PORTAL_ROLE.body}>Term SGPA</span>
        <span className={`font-mono font-bold ${PORTAL_ROLE.heading} text-right`}>
          {point.sgpa.toFixed(2)}
        </span>
        <span className={PORTAL_ROLE.body}>Running CGPA</span>
        <span className={`font-mono font-semibold ${PORTAL_ROLE.heading} text-right`}>
          {point.runningCgpa.toFixed(2)}
        </span>
        <span className={PORTAL_ROLE.body}>Credits</span>
        <span className={`font-mono ${PORTAL_ROLE.body} text-right`}>
          {point.credits.toFixed(1)} ({point.coursesCount} cr.)
        </span>
      </div>
      <p
        className={`font-mono text-[10px] ${PORTAL_ROLE.secondary} pt-1 border-t ${PORTAL_ROLE.dividerSubtle}`}
      >
        {point.isSample
          ? 'Representative PUST progression sample'
          : `${point.promotionStatus} · ${point.publishedAt}`}
      </p>
    </div>
  );
}

export function StudentGpaChart({
  data,
  cumulativeCgpa,
  selectedSemester = 'all',
  onSelectSemester,
  isPreview = false,
}: StudentGpaChartProps) {
  const { theme } = usePust();
  const [chartMounted, setChartMounted] = useState(false);
  const [isDark, setIsDark] = useState(theme === 'dark');

  useEffect(() => {
    setChartMounted(true);
    const root = document.documentElement;
    const syncTheme = () =>
      setIsDark(root.classList.contains('dark') || root.dataset.theme === 'dark' || theme === 'dark');
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, [theme]);

  if (data.length === 0) {
    return null;
  }

  const latestSemester = data[data.length - 1]?.semester;
  const effectiveReferenceCgpa =
    cumulativeCgpa && cumulativeCgpa > 0
      ? cumulativeCgpa
      : data[data.length - 1]?.runningCgpa;

  const barBaseColor =
    theme === 'basic' ? '#2563EB' : isPreview ? '#0F967C' : '#0D7C66';
  const barActiveColor = isDark
    ? '#10B981'
    : theme === 'basic'
      ? '#B01C33'
      : '#0B2239';
  const refLineColor = '#D97706';

  return (
    <div className={`rounded-xl ${PORTAL_ROLE.cardSubtle} p-4 space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className={`font-mono text-[11px] uppercase tracking-wider ${PORTAL_ROLE.secondary} font-semibold`}>
            {isPreview
              ? 'Historical GPA Trajectory (Sample Departmental Preview)'
              : 'Historical Semester GPA Progression'}
          </p>
          <p className={`text-xs ${PORTAL_ROLE.body}`}>
            {isPreview
              ? 'Illustrative 4-semester SGPA curve on the 4.00 scale · Sign in to plot your official transcript'
              : onSelectSemester
                ? 'Term-by-term SGPA from published results · Click any bar to filter semester courses'
                : 'Term-by-term SGPA from published results'}
          </p>
        </div>

        <div className={`flex flex-wrap items-center gap-4 text-[11px] font-mono ${PORTAL_ROLE.body} tabular-nums shrink-0`}>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-xs inline-block"
              style={{ backgroundColor: barBaseColor }}
            />
            <span>Term SGPA</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-xs inline-block"
              style={{ backgroundColor: barActiveColor }}
            />
            <span>Active / Latest</span>
          </span>
          {effectiveReferenceCgpa && effectiveReferenceCgpa > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3.5 border-t-2 border-dashed inline-block"
                style={{ borderColor: refLineColor }}
              />
              <span>CGPA {effectiveReferenceCgpa.toFixed(2)}</span>
            </span>
          )}
        </div>
      </div>

      <div className="h-56 sm:h-64 w-full min-w-0">
        {chartMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 12, right: 12, left: -8, bottom: 4 }}
              barCategoryGap="24%"
            >
              <CartesianGrid
                vertical={false}
                stroke={isDark ? '#334155' : '#e2e8f0'}
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="label"
                axisLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                tickLine={false}
                tick={{
                  fill: isDark ? '#94a3b8' : '#64748b',
                  fontSize: 11,
                  fontFamily: 'monospace',
                }}
                dy={6}
              />
              <YAxis
                domain={[0, 4]}
                ticks={[0, 1, 2, 3, 4]}
                axisLine={false}
                tickLine={false}
                width={38}
                tickFormatter={(value) => Number(value).toFixed(1)}
                tick={{
                  fill: isDark ? '#94a3b8' : '#64748b',
                  fontSize: 11,
                  fontFamily: 'monospace',
                }}
              />
              <Tooltip
                cursor={{
                  fill: isDark
                    ? 'rgba(16, 185, 129, 0.14)'
                    : theme === 'basic'
                      ? 'rgba(176, 28, 51, 0.08)'
                      : 'rgba(13, 124, 102, 0.08)',
                }}
                content={<GpaTooltip />}
              />
              {effectiveReferenceCgpa && effectiveReferenceCgpa > 0 && (
                <ReferenceLine
                  y={effectiveReferenceCgpa}
                  stroke={refLineColor}
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                />
              )}
              <Bar
                dataKey="sgpa"
                name="Term SGPA"
                radius={[4, 4, 0, 0]}
                maxBarSize={48}
                onClick={
                  onSelectSemester
                    ? (barData) => {
                        const sem = Number(
                          (barData as unknown as { semester?: number; payload?: GpaChartPoint })
                            ?.semester ??
                            (barData as unknown as { payload?: GpaChartPoint })?.payload?.semester
                        );
                        if (!Number.isFinite(sem) || sem <= 0) return;
                        onSelectSemester(selectedSemester === sem ? 'all' : sem);
                      }
                    : undefined
                }
              >
                {data.map((entry) => {
                  const isSelected = selectedSemester === entry.semester;
                  const isDimmed =
                    selectedSemester !== 'all' && selectedSemester !== entry.semester;
                  const isLatest = entry.semester === latestSemester;

                  let fill = barBaseColor;
                  if (isSelected || (selectedSemester === 'all' && isLatest && !isPreview)) {
                    fill = barActiveColor;
                  } else if (isDimmed) {
                    fill = isDark ? '#334155' : '#cbd5e1';
                  }

                  return (
                    <Cell
                      key={`gpa-bar-${entry.semester}`}
                      fill={fill}
                      cursor={onSelectSemester ? 'pointer' : 'default'}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div
            aria-hidden="true"
            className={`h-full w-full rounded-lg ${PORTAL_ROLE.cardSubtle} animate-pulse`}
          />
        )}
      </div>
    </div>
  );
}
