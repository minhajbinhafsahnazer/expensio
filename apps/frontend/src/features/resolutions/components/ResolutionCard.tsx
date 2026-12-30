import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, CheckCircle2, ChevronRight, Plus } from 'lucide-react';
import { cn } from '@wazn/ui';
import { type Resolution } from '../types';
import {
  CATEGORY_ACCENTS,
  computeResolutionProgress,
  formatShortDate,
} from '../utils';

interface ResolutionCardProps {
  resolution: Resolution;
  onOpenDetails: (resolution: Resolution) => void;
  onQuickAction?: (resolution: Resolution) => void;
  isDark?: boolean;
}

export const ResolutionCard: React.FC<ResolutionCardProps> = ({
  resolution,
  onOpenDetails,
  onQuickAction,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const progress = computeResolutionProgress(resolution);
  const accent = CATEGORY_ACCENTS[resolution.category];
  const isCompleted = resolution.status === 'completed';
  const isArchived = resolution.status === 'archived';

  const showQuickButton =
    !isCompleted &&
    !isArchived &&
    onQuickAction &&
    (resolution.trackingMethod === 'daily' ||
      resolution.trackingMethod === 'weekly' ||
      resolution.trackingMethod === 'one-time');

  const quickLabel =
    resolution.trackingMethod === 'one-time'
      ? 'Done'
      : resolution.trackingMethod === 'daily'
      ? 'Check in'
      : '1 week';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenDetails(resolution)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetails(resolution);
        }
      }}
      aria-label={`Open details for ${resolution.title}`}
      className={cn(
        'group relative w-full text-left rounded-xl border p-4 transition-all duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
        'bg-white border-slate-200/80 hover:border-slate-300 shadow-2xs hover:shadow-xs'
      )}
    >
      <div className="flex flex-col gap-2.5">
        {/* Top Row: Category + Title + Action */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', accent.dot)} />
                <span className={accent.textLight}>
                  {resolution.category}
                </span>
              </span>
              {progress.frequencyBadge && (
                <>
                  <span className="text-slate-300 text-[10px]">·</span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {progress.frequencyBadge}
                  </span>
                </>
              )}
            </div>

            <h3
              className={cn(
                'text-[15px] font-semibold tracking-tight leading-snug truncate text-slate-900',
                isCompleted && 'line-through decoration-slate-400/60'
              )}
            >
              {resolution.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showQuickButton && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAction(resolution);
                }}
                className={cn(
                  'h-7 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
                  'bg-violet-50 text-violet-700 border-violet-200/80 hover:bg-violet-100'
                )}
              >
                {resolution.trackingMethod === 'one-time' ? (
                  <Check size={12} />
                ) : (
                  <Plus size={12} />
                )}
                <span>{quickLabel}</span>
              </button>
            )}

            {isCompleted && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200/70">
                <CheckCircle2 size={12} />
                <span>Done</span>
              </span>
            )}

            <ChevronRight
              size={16}
              className="transition-transform duration-150 group-hover:translate-x-0.5 text-slate-400"
            />
          </div>
        </div>

        {/* Progress Row */}
        {resolution.trackingMethod !== 'one-time' || isCompleted ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
              <span className="text-slate-700 font-medium">
                {isCompleted && resolution.completedAt
                  ? `Done ${formatShortDate(resolution.completedAt)}`
                  : progress.progressLabel}
              </span>
              <span
                className={cn(
                  'font-semibold',
                  isCompleted ? 'text-emerald-600' : 'text-slate-800'
                )}
              >
                {progress.percent}%
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-100">
              <motion.div
                initial={prefersReducedMotion ? false : { width: 0 }}
                animate={{ width: `${progress.percent}%` }}
                transition={
                  prefersReducedMotion ? { duration: 0 } : { duration: 0.55, ease: 'easeOut' }
                }
                className={cn(
                  'h-full rounded-full',
                  isCompleted ? 'bg-emerald-500' : 'bg-violet-600'
                )}
              />
            </div>

            {!isCompleted && progress.remainingLabel && (
              <p className="text-[11px] truncate text-slate-500">
                {progress.remainingLabel}
              </p>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{progress.remainingLabel || 'One-time goal'}</span>
            <span>In progress</span>
          </div>
        )}
      </div>
    </div>
  );
};
