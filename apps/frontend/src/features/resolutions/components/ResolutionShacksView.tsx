import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Minus, Plus } from 'lucide-react';
import { cn } from '@wazn/ui';
import { type Resolution, type ShackSize } from '../types';
import { computeResolutionProgress } from '../utils';

interface ResolutionShacksViewProps {
  resolutions: Resolution[];
  onOpenDetails: (resolution: Resolution) => void;
  onResize: (id: string, delta: 1 | -1) => void;
}

const SIZE_CLASSES: Record<ShackSize, string> = {
  1: 'col-span-1 row-span-1',
  2: 'col-span-2 row-span-1',
  3: 'col-span-2 row-span-2',
  4: 'col-span-2 sm:col-span-3 row-span-2',
};

interface ShackColorTheme {
  name: string;
  gradient: string;
  borderColor: string;
  barColor: string;
}

const SHACK_THEMES: ShackColorTheme[] = [
  {
    name: 'blue',
    gradient: 'linear-gradient(135deg, #020617 0%, #0f172a 45%, #1e1b4b 100%)',
    borderColor: 'rgba(59, 130, 246, 0.28)',
    barColor: '#38bdf8',
  },
  {
    name: 'violet',
    gradient: 'linear-gradient(135deg, #2e1065 0%, #5b21b6 55%, #3730a3 100%)',
    borderColor: 'rgba(167, 139, 250, 0.3)',
    barColor: '#c4b5fd',
  },
  {
    name: 'green',
    gradient: 'linear-gradient(135deg, #022c22 0%, #065f46 55%, #0f766e 100%)',
    borderColor: 'rgba(52, 211, 153, 0.28)',
    barColor: '#6ee7b7',
  },
  {
    name: 'peach',
    gradient: 'linear-gradient(135deg, #881337 0%, #be123c 50%, #e11d48 100%)',
    borderColor: 'rgba(251, 113, 133, 0.32)',
    barColor: '#fda4af',
  },
  {
    name: 'orange',
    gradient: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 55%, #ea580c 100%)',
    borderColor: 'rgba(251, 146, 60, 0.32)',
    barColor: '#fdba74',
  },
  {
    name: 'gold',
    gradient: 'linear-gradient(135deg, #713f12 0%, #a16207 55%, #ca8a04 100%)',
    borderColor: 'rgba(250, 204, 21, 0.3)',
    barColor: '#fde047',
  },
  {
    name: 'red',
    gradient: 'linear-gradient(135deg, #450a0a 0%, #991b1b 55%, #dc2626 100%)',
    borderColor: 'rgba(248, 113, 113, 0.3)',
    barColor: '#fca5a5',
  },
  {
    name: 'yellow',
    gradient: 'linear-gradient(135deg, #78350f 0%, #b45309 55%, #d97706 100%)',
    borderColor: 'rgba(251, 191, 36, 0.3)',
    barColor: '#fcd34d',
  },
  {
    name: 'black',
    gradient: 'linear-gradient(135deg, #09090b 0%, #18181b 55%, #27272a 100%)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
    barColor: '#e4e4e7',
  },
];

export const ResolutionShacksView: React.FC<ResolutionShacksViewProps> = ({
  resolutions,
  onOpenDetails,
  onResize,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5">
        <span>Use + and - on each box to set its importance size</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 auto-rows-[112px] grid-flow-dense gap-3">
        {resolutions.map((res, idx) => {
          const size: ShackSize = res.importanceSize ?? (idx === 0 ? 3 : idx === 1 ? 2 : 1);
          const theme = SHACK_THEMES[idx % SHACK_THEMES.length];
          const progress = computeResolutionProgress(res);
          const isCompleted = res.status === 'completed';
          const isLarge = size >= 3;

          return (
            <motion.div
              key={res.id}
              layout={!prefersReducedMotion}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 32 }
              }
              role="button"
              tabIndex={0}
              onClick={() => onOpenDetails(res)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenDetails(res);
                }
              }}
              aria-label={`${res.title} (${progress.percent}%)`}
              className={cn(
                SIZE_CLASSES[size],
                'group relative rounded-2xl border p-3.5 flex flex-col justify-between text-left cursor-pointer shadow-sm hover:shadow-md transition-shadow overflow-hidden',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400'
              )}
              style={{
                background: theme.gradient,
                borderColor: theme.borderColor,
                color: '#ffffff',
              }}
            >
              {/* Top Row: Category + Size controls */}
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className="text-[11px] font-medium truncate"
                  style={{ color: 'rgba(255, 255, 255, 0.78)' }}
                >
                  {size >= 2 ? res.category : ''}
                </span>

                {/* Resize - / + controls */}
                <div
                  className="inline-flex items-center rounded-lg border shrink-0"
                  style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.25)',
                    borderColor: 'rgba(255, 255, 255, 0.16)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={size <= 1}
                    onClick={() => onResize(res.id, -1)}
                    aria-label={`Decrease size of ${res.title}`}
                    className="w-6 h-6 flex items-center justify-center rounded-l-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/15"
                    style={{ color: '#ffffff' }}
                  >
                    <Minus size={11} />
                  </button>
                  <button
                    type="button"
                    disabled={size >= 4}
                    onClick={() => onResize(res.id, 1)}
                    aria-label={`Increase size of ${res.title}`}
                    className="w-6 h-6 flex items-center justify-center rounded-r-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/15"
                    style={{ color: '#ffffff' }}
                  >
                    <Plus size={11} />
                  </button>
                </div>
              </div>

              {/* Middle: Title (scales with importance size) */}
              <div className="my-auto py-1 min-w-0">
                <h3
                  className={cn(
                    'font-semibold tracking-tight leading-snug',
                    size === 1 && 'text-xs line-clamp-2',
                    size === 2 && 'text-sm line-clamp-2',
                    size === 3 && 'text-base sm:text-lg line-clamp-3',
                    size === 4 && 'text-lg sm:text-xl font-bold line-clamp-3',
                    isCompleted && 'line-through opacity-75'
                  )}
                  style={{ color: '#ffffff' }}
                >
                  {res.title}
                </h3>

                {isLarge && progress.remainingLabel && !isCompleted && (
                  <p
                    className="text-xs mt-1 truncate"
                    style={{ color: 'rgba(255, 255, 255, 0.78)' }}
                  >
                    {progress.remainingLabel}
                  </p>
                )}
              </div>

              {/* Bottom: Progress & % */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                  <span style={{ color: 'rgba(255, 255, 255, 0.78)' }}>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <CheckCircle2 size={11} />
                        Done
                      </span>
                    ) : size >= 2 ? (
                      progress.progressLabel
                    ) : (
                      'Progress'
                    )}
                  </span>
                  <span className="font-semibold" style={{ color: '#ffffff' }}>
                    {progress.percent}%
                  </span>
                </div>

                <div
                  className="w-full h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.16)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progress.percent}%`,
                      backgroundColor: theme.barColor,
                    }}
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
