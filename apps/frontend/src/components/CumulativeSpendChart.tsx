import { useMemo, useState } from "react";
import { cn } from "@wazn/ui";
import type { DailySpendingPoint } from "../core/api/analytics";

export type SpendChartRange = "current_month" | "last_3_months" | "current_year";

interface CumulativeSpendChartProps {
  dailyData?: DailySpendingPoint[];
  range: SpendChartRange;
  onRangeChange: (range: SpendChartRange) => void;
  rangeStart: Date;
  rangeEnd: Date;
  periodBudget: number;
  currencySymbol: string;
  isDark: boolean;
  isLoading?: boolean;
}

interface TimelinePoint {
  index: number;
  dateKey: string; // YYYY-MM-DD
  label: string;   // e.g. "Dec 26" or "Day 26"
  dayOfMonth: number;
  monthShort: string;
  dailySpend: number;
  actualCumulative: number | null;
  allowedCumulative: number;
  remainingAllowance: number | null;
  isToday: boolean;
  isFuture: boolean;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatCompactY(value: number, symbol: string): string {
  if (value === 0) return `${symbol} 0`;
  if (Math.abs(value) >= 1000) {
    const k = value / 1000;
    return `${symbol} ${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${symbol} ${Math.round(value)}`;
}

function formatMoney(value: number, symbol: string): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}${symbol} ${Math.abs(Math.round(value)).toLocaleString()}`;
}

const RANGE_OPTIONS: { id: SpendChartRange; label: string }[] = [
  { id: "current_month", label: "Current Month" },
  { id: "last_3_months", label: "Last 3 Months" },
  { id: "current_year", label: "Current Year" },
];

export function CumulativeSpendChart({
  dailyData = [],
  range,
  onRangeChange,
  rangeStart,
  rangeEnd,
  periodBudget,
  currencySymbol,
  isDark,
  isLoading = false,
}: CumulativeSpendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const todayKey = useMemo(() => toLocalDateKey(new Date()), []);

  const points: TimelinePoint[] = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const item of dailyData) {
      if (item.fullDateStr) {
        byDate.set(
          item.fullDateStr,
          (byDate.get(item.fullDateStr) ?? 0) + Number(item.amount || 0)
        );
      }
    }

    // Enumerate every calendar day in [rangeStart, rangeEnd]
    const dates: Date[] = [];
    const cursor = new Date(
      rangeStart.getFullYear(),
      rangeStart.getMonth(),
      rangeStart.getDate()
    );
    const end = new Date(
      rangeEnd.getFullYear(),
      rangeEnd.getMonth(),
      rangeEnd.getDate()
    );

    while (cursor <= end) {
      dates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    const totalDays = Math.max(1, dates.length);
    const dailyAllowed = periodBudget > 0 ? periodBudget / totalDays : 0;
    let runningActual = 0;

    return dates.map((d, idx) => {
      const dateKey = toLocalDateKey(d);
      const isToday = dateKey === todayKey;
      const isFuture = dateKey > todayKey;
      const dailySpend = byDate.get(dateKey) ?? 0;
      const allowedCumulative = dailyAllowed * (idx + 1);
      const monthShort = d.toLocaleString("en-US", { month: "short" });
      const label = d.toLocaleString("en-US", { month: "short", day: "numeric" });

      if (!isFuture) {
        runningActual += dailySpend;
        return {
          index: idx,
          dateKey,
          label,
          dayOfMonth: d.getDate(),
          monthShort,
          dailySpend,
          actualCumulative: runningActual,
          allowedCumulative,
          remainingAllowance: periodBudget > 0 ? periodBudget - runningActual : null,
          isToday,
          isFuture,
        };
      }

      return {
        index: idx,
        dateKey,
        label,
        dayOfMonth: d.getDate(),
        monthShort,
        dailySpend: 0,
        actualCumulative: null,
        allowedCumulative,
        remainingAllowance: null,
        isToday,
        isFuture,
      };
    });
  }, [dailyData, rangeStart, rangeEnd, periodBudget, todayKey]);

  const totalPoints = Math.max(1, points.length);

  const maxY = useMemo(() => {
    const maxActual = points.reduce(
      (max, p) =>
        p.actualCumulative !== null && p.actualCumulative > max
          ? p.actualCumulative
          : max,
      0
    );
    const rawMax = Math.max(maxActual, periodBudget, 100);
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const step = magnitude / 2;
    return Math.ceil((rawMax * 1.08) / step) * step;
  }, [points, periodBudget]);

  // SVG Layout Constants
  const W = 560;
  const H = 186;
  const PAD_LEFT = 54;
  const PAD_RIGHT = 14;
  const PAD_TOP = 14;
  const PAD_BOTTOM = 26;
  const plotW = W - PAD_LEFT - PAD_RIGHT;
  const plotH = H - PAD_TOP - PAD_BOTTOM;

  const getX = (idx: number) =>
    PAD_LEFT + (idx / Math.max(1, totalPoints - 1)) * plotW;

  const getY = (val: number) =>
    PAD_TOP + plotH - (Math.max(0, val) / Math.max(1, maxY)) * plotH;

  const allowedPath = useMemo(() => {
    if (periodBudget <= 0 || points.length === 0) return "";
    return points
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${getX(p.index).toFixed(1)} ${getY(
            p.allowedCumulative
          ).toFixed(1)}`
      )
      .join(" ");
  }, [points, periodBudget, maxY, totalPoints]);

  const actualPoints = useMemo(
    () => points.filter((p) => p.actualCumulative !== null),
    [points]
  );

  const actualPath = useMemo(() => {
    if (actualPoints.length === 0) return "";
    return actualPoints
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${getX(p.index).toFixed(1)} ${getY(
            p.actualCumulative!
          ).toFixed(1)}`
      )
      .join(" ");
  }, [actualPoints, maxY, totalPoints]);

  const actualAreaPath = useMemo(() => {
    if (actualPoints.length === 0) return "";
    const firstX = getX(actualPoints[0].index).toFixed(1);
    const lastX = getX(actualPoints[actualPoints.length - 1].index).toFixed(1);
    const baseY = (PAD_TOP + plotH).toFixed(1);
    return `${actualPath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [actualPath, actualPoints]);

  const yTicks = [0, maxY * 0.5, maxY];

  const xTicks = useMemo(() => {
    if (points.length === 0) return [];
    if (range === "current_month") {
      const targetDays = new Set([1, 8, 15, 22, points.length]);
      return points
        .filter((p) => targetDays.has(p.dayOfMonth))
        .map((p) => ({ index: p.index, text: String(p.dayOfMonth), isToday: p.isToday }));
    }
    if (range === "last_3_months") {
      // 1st of each month + last day
      const ticks = points
        .filter((p) => p.dayOfMonth === 1)
        .map((p) => ({ index: p.index, text: p.monthShort, isToday: p.isToday }));
      const last = points[points.length - 1];
      if (last && ticks[ticks.length - 1]?.index !== last.index) {
        ticks.push({ index: last.index, text: last.label, isToday: last.isToday });
      }
      return ticks;
    }
    // current_year: every 2nd month + Dec
    return points
      .filter(
        (p) =>
          p.dayOfMonth === 1 &&
          (["Jan", "Mar", "May", "Jul", "Sep", "Nov"].includes(p.monthShort))
      )
      .map((p) => ({ index: p.index, text: p.monthShort, isToday: p.isToday }))
      .concat(
        points[points.length - 1]
          ? [
              {
                index: points[points.length - 1].index,
                text: "Dec",
                isToday: points[points.length - 1].isToday,
              },
            ]
          : []
      );
  }, [points, range]);

  const todayPoint = useMemo(
    () => points.find((p) => p.isToday) ?? actualPoints[actualPoints.length - 1] ?? null,
    [points, actualPoints]
  );

  const activePoint =
    hoveredIdx !== null ? points[hoveredIdx] ?? null : null;

  return (
    <div
      className={cn(
        "rounded-xl border p-3.5 sm:p-4 flex flex-col gap-3",
        isDark
          ? "bg-white/[0.02] border-white/[0.07]"
          : "bg-slate-50/60 border-slate-200/70"
      )}
    >
      {/* Header + Filter + Legend */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div
          className={cn(
            "inline-flex p-0.5 rounded-lg border",
            isDark
              ? "bg-white/[0.03] border-white/[0.07]"
              : "bg-slate-100/80 border-slate-200/60"
          )}
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                onRangeChange(opt.id);
              }}
              className={cn(
                "px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap",
                range === opt.id
                  ? "bg-violet-600 text-white"
                  : isDark
                  ? "text-slate-400 hover:text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3.5 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 rounded-full bg-emerald-500" />
            <span className={isDark ? "text-slate-300" : "text-slate-600"}>
              Actual
            </span>
          </span>
          {periodBudget > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  "w-3.5 border-t border-dashed",
                  isDark ? "border-slate-400" : "border-slate-500"
                )}
              />
              <span className={isDark ? "text-slate-400" : "text-slate-500"}>
                Allowed
              </span>
            </span>
          )}
        </div>
      </div>

      {isLoading ? (
        <div
          className={cn(
            "h-[168px] w-full rounded-lg animate-pulse",
            isDark ? "bg-white/[0.03]" : "bg-slate-100"
          )}
        />
      ) : (
        <div className="relative w-full select-none">
          {activePoint && (
            <div
              className={cn(
                "pointer-events-none absolute -top-2 z-20 -translate-x-1/2 rounded-lg border px-2.5 py-2 text-[11px] shadow-lg whitespace-nowrap tabular-nums",
                isDark
                  ? "bg-[#151526] border-white/[0.12] text-slate-200"
                  : "bg-white border-slate-200 text-slate-700"
              )}
              style={{
                left: `${Math.min(82, Math.max(18, (getX(activePoint.index) / W) * 100))}%`,
              }}
            >
              <div className="font-semibold mb-1 flex items-center gap-1.5">
                <span>
                  {range === "current_month"
                    ? `Day ${activePoint.dayOfMonth}`
                    : activePoint.label}
                </span>
                {activePoint.isToday && (
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-emerald-500/15 text-emerald-500">
                    Today
                  </span>
                )}
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-400">Daily spend</span>
                  <span className="font-medium">
                    {!activePoint.isFuture
                      ? formatMoney(activePoint.dailySpend, currencySymbol)
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-400">Cumulative</span>
                  <span className="font-semibold text-emerald-500">
                    {activePoint.actualCumulative !== null
                      ? formatMoney(activePoint.actualCumulative, currencySymbol)
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-400">Remaining</span>
                  <span
                    className={cn(
                      "font-medium",
                      activePoint.remainingAllowance !== null &&
                        activePoint.remainingAllowance < 0
                        ? "text-rose-500"
                        : ""
                    )}
                  >
                    {activePoint.remainingAllowance !== null
                      ? formatMoney(activePoint.remainingAllowance, currencySymbol)
                      : periodBudget > 0
                      ? formatMoney(
                          periodBudget - activePoint.allowedCumulative,
                          currencySymbol
                        )
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          )}

          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-[168px] overflow-visible"
            role="img"
            aria-label="Cumulative daily spending vs allowed budget"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="waznActualCumGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={isDark ? 0.22 : 0.16} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>

            {/* Horizontal Y-Axis Gridlines & Labels */}
            {yTicks.map((tick, idx) => {
              const y = getY(tick);
              return (
                <g key={idx}>
                  <line
                    x1={PAD_LEFT}
                    y1={y}
                    x2={W - PAD_RIGHT}
                    y2={y}
                    stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.07)"}
                    strokeWidth="1"
                  />
                  <text
                    x={PAD_LEFT - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="text-[10px] tabular-nums"
                    fill={isDark ? "#64748b" : "#94a3b8"}
                  >
                    {formatCompactY(tick, currencySymbol)}
                  </text>
                </g>
              );
            })}

            {/* X-Axis Labels */}
            {xTicks.map((t, i) => (
              <text
                key={`${t.index}-${i}`}
                x={getX(t.index)}
                y={H - 6}
                textAnchor="middle"
                className="text-[10px] tabular-nums"
                fontWeight={t.isToday ? 600 : 400}
                fill={t.isToday ? "#10b981" : isDark ? "#64748b" : "#94a3b8"}
              >
                {t.text}
              </text>
            ))}

            {/* Current Day Vertical Highlight */}
            {todayPoint && (
              <line
                x1={getX(todayPoint.index)}
                y1={PAD_TOP}
                x2={getX(todayPoint.index)}
                y2={PAD_TOP + plotH}
                stroke={isDark ? "rgba(16,185,129,0.35)" : "rgba(16,185,129,0.4)"}
                strokeWidth="1"
                strokeDasharray="2 3"
              />
            )}

            {/* Allowed Cumulative Spending (Dashed Grey Line) */}
            {allowedPath && (
              <path
                d={allowedPath}
                fill="none"
                stroke={isDark ? "#64748b" : "#94a3b8"}
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            )}

            {/* Actual Cumulative Area & Green Line */}
            {actualAreaPath && (
              <path d={actualAreaPath} fill="url(#waznActualCumGrad)" />
            )}
            {actualPath && (
              <path
                d={actualPath}
                fill="none"
                stroke="#10b981"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Current Day Highlight Dot */}
            {todayPoint && todayPoint.actualCumulative !== null && (
              <g>
                <circle
                  cx={getX(todayPoint.index)}
                  cy={getY(todayPoint.actualCumulative)}
                  r="6"
                  fill="#10b981"
                  fillOpacity="0.2"
                />
                <circle
                  cx={getX(todayPoint.index)}
                  cy={getY(todayPoint.actualCumulative)}
                  r="3.2"
                  fill="#10b981"
                  stroke={isDark ? "#0e0e1c" : "#ffffff"}
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* Hovered Day Indicator */}
            {activePoint && activePoint.actualCumulative !== null && (
              <circle
                cx={getX(activePoint.index)}
                cy={getY(activePoint.actualCumulative)}
                r="3.5"
                fill="#10b981"
                stroke={isDark ? "#0e0e1c" : "#ffffff"}
                strokeWidth="1.5"
              />
            )}

            {/* Invisible Hover Columns */}
            {points.map((p) => {
              const x = getX(p.index);
              const colW = Math.max(2, plotW / Math.max(1, totalPoints - 1));
              return (
                <rect
                  key={p.dateKey}
                  x={x - colW / 2}
                  y={PAD_TOP}
                  width={colW}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIdx(p.index)}
                />
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
