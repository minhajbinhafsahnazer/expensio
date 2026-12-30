import React, { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@wazn/ui';
import { type Resolution } from '../types';
import {
  CATEGORY_ACCENTS,
  computeResolutionProgress,
  formatNumericValue,
  formatShortDate,
} from '../utils';

interface ResolutionDetailModalProps {
  resolution: Resolution | null;
  onClose: () => void;
  onLogProgress: (id: string, options: { delta?: number; note?: string }) => void;
  onToggleMilestone: (resolutionId: string, milestoneId: string) => void;
  onAddMilestone: (resolutionId: string, title: string) => void;
  onComplete: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onShare: (resolution: Resolution) => void;
  isDark?: boolean;
}

export const ResolutionDetailModal: React.FC<ResolutionDetailModalProps> = ({
  resolution,
  onClose,
  onLogProgress,
  onToggleMilestone,
  onAddMilestone,
  onComplete,
  onArchive,
  onRestore,
  onDelete,
  onShare,
  isDark = false,
}) => {
  const [deltaInput, setDeltaInput] = useState('1');
  const [noteInput, setNoteInput] = useState('');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    setNoteInput('');
    setNewMilestoneTitle('');
    if (resolution?.trackingMethod === 'numeric') {
      const target = resolution.targetValue ?? 100;
      setDeltaInput(target >= 1000 ? '500' : '1');
    } else {
      setDeltaInput('1');
    }
  }, [resolution?.id, resolution?.trackingMethod, resolution?.targetValue]);

  useEffect(() => {
    if (!resolution) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [resolution, onClose]);

  if (!resolution) return null;

  const progress = computeResolutionProgress(resolution);
  const accent = CATEGORY_ACCENTS[resolution.category];
  const isCompleted = resolution.status === 'completed';
  const isArchived = resolution.status === 'archived';
  const isActive = resolution.status === 'active';

  const handleProgressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericDelta =
      resolution.trackingMethod === 'numeric' ? Math.max(0.01, Number(deltaInput) || 0) : 1;
    onLogProgress(resolution.id, {
      delta: numericDelta,
      note: noteInput.trim() || undefined,
    });
    setNoteInput('');
  };

  const handleAddMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    onAddMilestone(resolution.id, newMilestoneTitle);
    setNewMilestoneTitle('');
  };

  const inputClass = cn(
    'h-9 px-3 rounded-lg border text-xs sm:text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500',
    isDark
      ? 'bg-white/[0.04] border-white/[0.1] text-white placeholder:text-slate-500'
      : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-resolution-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border p-5 sm:p-6 shadow-xl flex flex-col gap-5',
          isDark
            ? 'bg-[#0e0e1c] border-white/[0.1] text-white'
            : 'bg-white border-slate-200 text-slate-900'
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border',
                  isDark ? accent.badgeDark : accent.badgeLight
                )}
              >
                <span className={cn('w-1.5 h-1.5 rounded-full', accent.dot)} />
                {resolution.category}
              </span>
              <span
                className={cn(
                  'text-[11px] font-medium tabular-nums',
                  isDark ? 'text-slate-400' : 'text-slate-500'
                )}
              >
                {resolution.year}
              </span>
              {isCompleted && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border',
                    isDark
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                  )}
                >
                  <CheckCircle2 size={11} />
                  Completed
                </span>
              )}
              {isArchived && (
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[11px] font-medium border',
                    isDark
                      ? 'bg-white/[0.05] text-slate-400 border-white/[0.1]'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  )}
                >
                  Archived
                </span>
              )}
            </div>

            <h2
              id="detail-resolution-title"
              className="text-lg sm:text-xl font-bold tracking-tight"
            >
              {resolution.title}
            </h2>
            {resolution.description && (
              <p
                className={cn(
                  'text-xs sm:text-sm mt-1 leading-relaxed',
                  isDark ? 'text-slate-400' : 'text-slate-500'
                )}
              >
                {resolution.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer',
              isDark ? 'text-slate-400 hover:bg-white/[0.08]' : 'text-slate-400 hover:bg-slate-100'
            )}
          >
            <X size={16} />
          </button>
        </div>

        {/* Progress Summary */}
        <div
          className={cn(
            'rounded-xl border p-4 flex flex-col gap-2.5',
            isDark
              ? 'bg-white/[0.02] border-white/[0.07]'
              : 'bg-slate-50/70 border-slate-200/70'
          )}
        >
          <div className="flex items-baseline justify-between gap-2 tabular-nums">
            <span className="text-sm font-semibold">{progress.progressLabel}</span>
            <span
              className={cn(
                'text-sm font-bold',
                isCompleted
                  ? isDark
                    ? 'text-emerald-400'
                    : 'text-emerald-600'
                  : 'text-violet-600'
              )}
            >
              {progress.percent}%
            </span>
          </div>

          <div
            className={cn(
              'w-full h-2 rounded-full overflow-hidden',
              isDark ? 'bg-white/[0.07]' : 'bg-slate-200/70'
            )}
          >
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                isCompleted ? 'bg-emerald-500' : 'bg-violet-600'
              )}
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-2 text-xs',
              isDark ? 'text-slate-400' : 'text-slate-500'
            )}
          >
            <span>
              {isCompleted && resolution.completedAt
                ? `Completed on ${formatShortDate(resolution.completedAt)}`
                : progress.remainingLabel || 'Active'}
            </span>
            {resolution.currentStreak !== undefined && resolution.currentStreak > 0 && (
              <span className="font-medium tabular-nums">
                {resolution.currentStreak} check-in streak
              </span>
            )}
          </div>
        </div>

        {/* Update Progress Form (when active) */}
        {isActive && (
          <form onSubmit={handleProgressSubmit} className="flex flex-col gap-2.5">
            <span
              className={cn(
                'text-xs font-semibold',
                isDark ? 'text-slate-300' : 'text-slate-700'
              )}
            >
              Log progress
            </span>

            {resolution.trackingMethod === 'one-time' ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Optional reflection note..."
                  className={cn(inputClass, 'flex-1')}
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <CheckCircle2 size={14} />
                  <span>Mark completed</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                {resolution.trackingMethod === 'numeric' && (
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={deltaInput}
                    onChange={(e) => setDeltaInput(e.target.value)}
                    aria-label="Progress amount"
                    className={cn(inputClass, 'w-full sm:w-28 tabular-nums')}
                  />
                )}
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add a brief note (optional)..."
                  className={cn(inputClass, 'flex-1')}
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Plus size={14} />
                  <span>
                    {resolution.trackingMethod === 'numeric'
                      ? 'Add progress'
                      : 'Check in'}
                  </span>
                </button>
              </div>
            )}
          </form>
        )}

        {/* Milestones Section */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span
              className={cn(
                'text-xs font-semibold',
                isDark ? 'text-slate-300' : 'text-slate-700'
              )}
            >
              Milestones
            </span>
            <span className={cn('text-[11px] tabular-nums', isDark ? 'text-slate-400' : 'text-slate-500')}>
              {resolution.milestones.filter((m) => m.completed).length} / {resolution.milestones.length}
            </span>
          </div>

          {resolution.milestones.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {resolution.milestones.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onToggleMilestone(resolution.id, m.id)}
                  className={cn(
                    'flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
                    isDark
                      ? 'bg-white/[0.02] border-white/[0.07] hover:border-white/[0.15]'
                      : 'bg-white border-slate-200/80 hover:border-slate-300'
                  )}
                >
                  <span
                    className={cn(
                      'w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors',
                      m.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : isDark
                        ? 'border-white/25'
                        : 'border-slate-300'
                    )}
                  >
                    {m.completed && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span
                    className={cn(
                      'flex-1 truncate',
                      m.completed && 'line-through opacity-60'
                    )}
                  >
                    {m.title}
                  </span>
                  {m.completedAt && (
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {formatShortDate(m.completedAt)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {isActive && (
            <form onSubmit={handleAddMilestoneSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                placeholder="Add a milestone..."
                className={cn(inputClass, 'flex-1')}
              />
              <button
                type="submit"
                disabled={!newMilestoneTitle.trim()}
                className={cn(
                  'h-9 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40',
                  isDark
                    ? 'bg-white/[0.05] border-white/[0.1] text-slate-200 hover:bg-white/[0.1]'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                )}
              >
                Add
              </button>
            </form>
          )}
        </div>

        {/* Check-in History */}
        <div className="flex flex-col gap-2">
          <span
            className={cn(
              'text-xs font-semibold',
              isDark ? 'text-slate-300' : 'text-slate-700'
            )}
          >
            Check-in history
          </span>

          {resolution.checkIns.length === 0 ? (
            <p className={cn('text-xs', isDark ? 'text-slate-500' : 'text-slate-400')}>
              No check-ins recorded yet.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
              {resolution.checkIns.map((ci) => (
                <div
                  key={ci.id}
                  className={cn(
                    'flex items-center justify-between gap-3 px-3 py-2 rounded-lg border text-xs',
                    isDark
                      ? 'bg-white/[0.02] border-white/[0.06]'
                      : 'bg-slate-50/60 border-slate-200/60'
                  )}
                >
                  <div className="min-w-0">
                    <span className="font-medium">
                      {ci.note ||
                        (ci.type === 'completion'
                          ? 'Completed resolution'
                          : ci.type === 'milestone'
                          ? 'Milestone reached'
                          : 'Progress logged')}
                    </span>
                    {ci.valueDelta !== undefined && resolution.trackingMethod === 'numeric' && (
                      <span className="ml-2 text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                        +{formatNumericValue(ci.valueDelta, resolution.unit)}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {formatShortDate(ci.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-white/[0.08]">
          <div className="flex items-center gap-2">
            {!isArchived ? (
              <button
                type="button"
                onClick={() => {
                  onArchive(resolution.id);
                  onClose();
                }}
                className={cn(
                  'h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                  isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                )}
              >
                <Archive size={13} />
                <span>Archive</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onRestore(resolution.id);
                  onClose();
                }}
                className={cn(
                  'h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                  isDark
                    ? 'text-slate-300 hover:bg-white/[0.08]'
                    : 'text-slate-700 hover:bg-slate-100'
                )}
              >
                <RotateCcw size={13} />
                <span>Restore</span>
              </button>
            )}

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="h-8 px-2.5 rounded-lg text-xs font-medium text-rose-500 hover:bg-rose-500/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onDelete(resolution.id);
                  onClose();
                }}
                className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
              >
                Confirm delete
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isActive && (
              <button
                type="button"
                onClick={() => onComplete(resolution.id)}
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <CheckCircle2 size={13} />
                <span>Complete</span>
              </button>
            )}

            {isCompleted && (
              <button
                type="button"
                onClick={() => onShare(resolution)}
                className="h-8 px-3 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 size={13} />
                <span>Share on LinkedIn</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
