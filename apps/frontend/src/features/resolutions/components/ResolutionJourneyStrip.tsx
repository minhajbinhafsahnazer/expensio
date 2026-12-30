import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChevronDown, Sparkles } from 'lucide-react';
import { cn } from '@wazn/ui';
import { useResolutions } from '../useResolutions';
import { computeYearlySummary } from '../utils';

export const ResolutionJourneyStrip: React.FC<{ className?: string }> = ({
  className,
}) => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [isExpanded, setIsExpanded] = useState(false);
  const { resolutions } = useResolutions();

  const currentYear = new Date().getFullYear();
  const summary = useMemo(
    () => computeYearlySummary(resolutions, currentYear),
    [resolutions, currentYear]
  );

  const isEmpty = summary.totalCount === 0;
  const allCompleted = summary.totalCount > 0 && summary.activeCount === 0;

  return (
    <div
      className={cn(
        'w-full rounded-xl border border-slate-800/80 overflow-hidden shadow-md text-white transition-all',
        className
      )}
      style={{
        background: 'linear-gradient(135deg, #020617 0%, #0f172a 45%, #1e1b4b 100%)',
      }}
    >
      {/* Collapsed / Header Strip — main bar navigates to /resolutions, right chevron toggles expand */}
      <div className="relative w-full h-9 flex items-center">
        <button
          type="button"
          onClick={() => navigate('/resolutions')}
          className={cn(
            'relative flex-1 h-full pl-11 pr-3 flex items-center justify-center text-center transition-colors cursor-pointer',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400',
            'hover:bg-white/[0.04]'
          )}
        >
          {/* Sleek golden circular badge */}
          <span
            aria-hidden="true"
            className="absolute left-3 w-6 h-6 rounded-full bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(251,191,36,0.18)]"
          >
            <Sparkles size={12} />
          </span>

          <span className="text-xs font-semibold tracking-tight text-white truncate">
            Track your resolutions
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-controls="resolution-journey-panel"
          aria-label={isExpanded ? 'Collapse resolutions summary' : 'Expand resolutions summary'}
          className={cn(
            'w-10 h-full flex items-center justify-center shrink-0 transition-colors cursor-pointer border-l border-white/[0.07]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400',
            'hover:bg-white/[0.06]'
          )}
        >
          <ChevronDown
            size={14}
            className={cn(
              'transition-transform duration-200 text-slate-300',
              isExpanded && 'rotate-180'
            )}
          />
        </button>
      </div>

      {/* Expanded Summary Panel */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            id="resolution-journey-panel"
            initial={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
            className="overflow-hidden"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => navigate('/resolutions')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate('/resolutions');
                }
              }}
              className={cn(
                'px-4 sm:px-5 pb-4 pt-3 border-t border-white/10 flex flex-col gap-3 cursor-pointer transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400',
                'hover:bg-white/[0.03]'
              )}
            >
              {isEmpty ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-300">No resolutions yet</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 shrink-0">
                    <span>Add one</span>
                    <ArrowRight size={13} />
                  </span>
                </div>
              ) : (
                <>
                  {/* Simple single-line stats */}
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="text-slate-300">
                      {allCompleted ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                          <CheckCircle2 size={13} />
                          <span>{summary.completedCount} done</span>
                        </span>
                      ) : (
                        <>
                          <strong className="text-white">{summary.activeCount}/{summary.totalCount}</strong> active
                        </>
                      )}
                    </span>

                    <strong className={allCompleted ? 'text-emerald-400' : 'text-white'}>
                      {summary.overallPercent}%
                    </strong>
                  </div>

                  {/* Progress Bar */}
                  <div
                    className="w-full h-1.5 rounded-full overflow-hidden bg-white/10"
                    role="progressbar"
                    aria-valuenow={summary.overallPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Yearly resolution progress"
                  >
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        allCompleted ? 'bg-emerald-400' : 'bg-violet-500'
                      )}
                      style={{ width: `${summary.overallPercent}%` }}
                    />
                  </div>

                  {/* Short note + CTA */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-xs text-slate-400">
                      {allCompleted ? `All done for ${summary.year}` : 'Keep going'}
                    </span>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 shrink-0">
                      <span>View all</span>
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
