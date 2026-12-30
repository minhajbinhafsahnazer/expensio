import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '@wazn/ui';
import { type Resolution } from '../types';
import { CATEGORY_ACCENTS, computeResolutionProgress } from '../utils';

interface ResolutionBulletListProps {
  resolutions: Resolution[];
  onOpenDetails: (resolution: Resolution) => void;
  onToggleComplete: (resolution: Resolution) => void;
}

export const ResolutionBulletList: React.FC<ResolutionBulletListProps> = ({
  resolutions,
  onOpenDetails,
  onToggleComplete,
}) => {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs divide-y divide-slate-100 overflow-hidden">
      {resolutions.map((res) => {
        const isCompleted = res.status === 'completed';
        const progress = computeResolutionProgress(res);
        const accent = CATEGORY_ACCENTS[res.category];

        return (
          <div
            key={res.id}
            className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50/70 transition-colors group"
          >
            {/* Checkable Dotted Bullet */}
            <button
              type="button"
              onClick={() => onToggleComplete(res)}
              aria-label={isCompleted ? `Mark ${res.title} active` : `Mark ${res.title} done`}
              className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
                isCompleted
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : 'border-slate-300 hover:border-violet-500 bg-white'
              )}
            >
              {isCompleted ? (
                <Check size={11} strokeWidth={3} />
              ) : (
                <span className={cn('w-1.5 h-1.5 rounded-full', accent.dot)} />
              )}
            </button>

            {/* Single-row clickable title + progress */}
            <button
              type="button"
              onClick={() => onOpenDetails(res)}
              className="flex-1 min-w-0 flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md py-0.5"
            >
              <span
                className={cn(
                  'text-sm font-medium truncate',
                  isCompleted
                    ? 'line-through text-slate-400'
                    : 'text-slate-900'
                )}
              >
                {res.title}
              </span>

              <span className="flex items-center gap-2 shrink-0">
                <span
                  className={cn(
                    'text-xs font-semibold tabular-nums',
                    isCompleted ? 'text-emerald-600' : 'text-slate-500'
                  )}
                >
                  {progress.percent}%
                </span>
                <ChevronRight
                  size={14}
                  className="text-slate-300 group-hover:text-slate-500 transition-colors"
                />
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
