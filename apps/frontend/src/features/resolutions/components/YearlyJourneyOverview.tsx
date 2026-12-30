import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Plus, Share2 } from 'lucide-react';
import { cn } from '@wazn/ui';
import { type YearlySummary } from '../utils';

interface YearlyJourneyOverviewProps {
  summary: YearlySummary;
  availableYears: number[];
  selectedYear: number;
  onSelectYear: (year: number) => void;
  onShareYearly?: () => void;
  onAddResolution?: () => void;
  isDark?: boolean;
}

export const YearlyJourneyOverview: React.FC<YearlyJourneyOverviewProps> = ({
  summary,
  availableYears,
  selectedYear,
  onSelectYear,
  onShareYearly,
  onAddResolution,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-label="Yearly Progress"
      className="rounded-2xl border border-slate-800/80 p-4 sm:p-5 text-white shadow-lg transition-all"
      style={{
        background: 'linear-gradient(135deg, #020617 0%, #0f172a 45%, #1e1b4b 100%)',
      }}
    >
      <div className="flex flex-col gap-3.5">
        {/* Top Row: Label + Year Switcher + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Yearly progress
            </span>
            {availableYears.length > 1 ? (
              <div
                className="inline-flex items-center rounded-lg p-0.5 border bg-white/[0.06] border-white/10"
                role="tablist"
                aria-label="Select year"
              >
                {availableYears.map((yr) => {
                  const active = yr === selectedYear;
                  return (
                    <button
                      key={yr}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectYear(yr)}
                      className={cn(
                        'px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
                        active
                          ? 'bg-white/15 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      )}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums border bg-white/[0.06] text-slate-300 border-white/10">
                {selectedYear}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            {summary.completedCount > 0 && onShareYearly && (
              <button
                type="button"
                onClick={onShareYearly}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-slate-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <Share2 size={12} />
                <span>Share</span>
              </button>
            )}

            {onAddResolution && (
              <button
                type="button"
                onClick={onAddResolution}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <Plus size={13} />
                <span>Add</span>
              </button>
            )}
          </div>
        </div>

        {/* Middle Row: Key Metrics */}
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-bold tracking-tight leading-none text-white">
              {summary.overallPercent}%
            </span>
            <span className="text-sm font-medium text-slate-400">
              done
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-medium tabular-nums text-slate-300">
            <span>
              <strong className="text-white">{summary.activeCount}</strong> active
            </span>
            {summary.completedCount > 0 && (
              <>
                <span className="text-slate-500">·</span>
                <span className="text-emerald-400 font-semibold">
                  {summary.completedCount} done
                </span>
              </>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex flex-col gap-1.5">
          <div
            className="w-full h-2 rounded-full overflow-hidden bg-white/10"
            role="progressbar"
            aria-valuenow={summary.overallPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Yearly progress"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { width: 0 }}
              animate={{ width: `${summary.overallPercent}%` }}
              transition={
                prefersReducedMotion ? { duration: 0 } : { duration: 0.65, ease: 'easeOut' }
              }
              className="h-full rounded-full bg-violet-500"
            />
          </div>

          <p className="text-xs text-slate-300">
            {summary.motivationalMessage}
          </p>
        </div>
      </div>
    </section>
  );
};
