import {
  type Resolution,
  type ResolutionCategory,
  type TrackingMethod,
} from './types';

export interface ResolutionProgressInfo {
  percent: number;
  isComplete: boolean;
  progressLabel: string;
  remainingLabel?: string;
  nextMilestone?: string;
  frequencyBadge?: string;
}

export const CATEGORY_ACCENTS: Record<
  ResolutionCategory,
  { dot: string; textLight: string; textDark: string; badgeLight: string; badgeDark: string }
> = {
  Financial: {
    dot: 'bg-emerald-500',
    textLight: 'text-emerald-700',
    textDark: 'text-emerald-400',
    badgeLight: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    badgeDark: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
  },
  'Health & Fitness': {
    dot: 'bg-sky-500',
    textLight: 'text-sky-700',
    textDark: 'text-sky-400',
    badgeLight: 'bg-sky-50 text-sky-700 border-sky-200/70',
    badgeDark: 'bg-sky-500/10 text-sky-300 border-sky-500/20',
  },
  Career: {
    dot: 'bg-violet-500',
    textLight: 'text-violet-700',
    textDark: 'text-violet-400',
    badgeLight: 'bg-violet-50 text-violet-700 border-violet-200/70',
    badgeDark: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
  },
  Learning: {
    dot: 'bg-indigo-500',
    textLight: 'text-indigo-700',
    textDark: 'text-indigo-400',
    badgeLight: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
    badgeDark: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
  },
  Lifestyle: {
    dot: 'bg-amber-500',
    textLight: 'text-amber-700',
    textDark: 'text-amber-400',
    badgeLight: 'bg-amber-50 text-amber-700 border-amber-200/70',
    badgeDark: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
  },
  'Personal Growth': {
    dot: 'bg-teal-500',
    textLight: 'text-teal-700',
    textDark: 'text-teal-400',
    badgeLight: 'bg-teal-50 text-teal-700 border-teal-200/70',
    badgeDark: 'bg-teal-500/10 text-teal-300 border-teal-500/20',
  },
  Other: {
    dot: 'bg-slate-400',
    textLight: 'text-slate-600',
    textDark: 'text-slate-400',
    badgeLight: 'bg-slate-100 text-slate-700 border-slate-200/80',
    badgeDark: 'bg-white/[0.06] text-slate-300 border-white/[0.1]',
  },
};

export const TRACKING_METHOD_LABELS: Record<TrackingMethod, string> = {
  numeric: 'Target',
  daily: 'Daily',
  weekly: 'Weekly',
  milestone: 'Milestones',
  'one-time': 'One-time',
};

export function formatNumericValue(value: number, unit?: string): string {
  const rounded = Number.isInteger(value)
    ? value.toLocaleString('en-US')
    : value.toLocaleString('en-US', { maximumFractionDigits: 1 });
  if (!unit) return rounded;
  // Currency-like prefix vs suffix
  const prefixUnits = ['AED', 'USD', 'EUR', 'GBP', 'SAR', 'INR', '$', '€', '£', '₹'];
  if (prefixUnits.includes(unit.toUpperCase()) || prefixUnits.includes(unit)) {
    return `${unit} ${rounded}`;
  }
  return `${rounded} ${unit}`;
}

export function computeResolutionProgress(res: Resolution): ResolutionProgressInfo {
  const nextUnfinishedMilestone = res.milestones.find((m) => !m.completed)?.title;

  if (res.status === 'completed') {
    return {
      percent: 100,
      isComplete: true,
      progressLabel: 'Completed',
      frequencyBadge: res.frequencyLabel || TRACKING_METHOD_LABELS[res.trackingMethod],
    };
  }

  switch (res.trackingMethod) {
    case 'numeric': {
      const current = Math.max(0, res.currentValue ?? 0);
      const target = Math.max(1, res.targetValue ?? 1);
      const percent = Math.min(100, Math.round((current / target) * 100));
      const remaining = Math.max(0, target - current);
      return {
        percent,
        isComplete: current >= target,
        progressLabel: `${formatNumericValue(current, res.unit)} / ${formatNumericValue(target, res.unit)}`,
        remainingLabel:
          remaining > 0 ? `${formatNumericValue(remaining, res.unit)} left` : 'Done',
        nextMilestone: nextUnfinishedMilestone,
        frequencyBadge: 'Target',
      };
    }

    case 'daily':
    case 'weekly': {
      const completed = Math.max(0, res.completedPeriods ?? 0);
      const target = Math.max(1, res.targetPeriods ?? (res.trackingMethod === 'weekly' ? 52 : 30));
      const percent = Math.min(100, Math.round((completed / target) * 100));
      const unitWord = res.trackingMethod === 'weekly' ? 'weeks' : 'days';
      const remaining = Math.max(0, target - completed);
      return {
        percent,
        isComplete: completed >= target,
        progressLabel: `${completed} / ${target} ${unitWord}`,
        remainingLabel: remaining > 0 ? `${remaining} ${unitWord} left` : 'Done',
        nextMilestone: nextUnfinishedMilestone,
        frequencyBadge: res.frequencyLabel || (res.trackingMethod === 'weekly' ? 'Weekly' : 'Daily'),
      };
    }

    case 'milestone': {
      const total = res.milestones.length;
      const done = res.milestones.filter((m) => m.completed).length;
      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      return {
        percent,
        isComplete: total > 0 && done === total,
        progressLabel: total > 0 ? `${done} of ${total} milestones` : 'No milestones yet',
        remainingLabel: nextUnfinishedMilestone ? `Next: ${nextUnfinishedMilestone}` : undefined,
        nextMilestone: nextUnfinishedMilestone,
        frequencyBadge: 'Milestones',
      };
    }

    case 'one-time':
    default: {
      return {
        percent: 0,
        isComplete: false,
        progressLabel: 'In progress',
        remainingLabel: nextUnfinishedMilestone ? `Next: ${nextUnfinishedMilestone}` : 'Single commitment',
        nextMilestone: nextUnfinishedMilestone,
        frequencyBadge: 'One-time',
      };
    }
  }
}

export interface YearlySummary {
  year: number;
  activeCount: number;
  completedCount: number;
  totalCount: number;
  overallPercent: number;
  motivationalMessage: string;
}

export function computeYearlySummary(resolutions: Resolution[], year: number): YearlySummary {
  const yearResolutions = resolutions.filter((r) => r.year === year && r.status !== 'archived');
  const active = yearResolutions.filter((r) => r.status === 'active');
  const completed = yearResolutions.filter((r) => r.status === 'completed');

  const totalCount = yearResolutions.length;
  const activeCount = active.length;
  const completedCount = completed.length;

  const overallPercent =
    totalCount > 0
      ? Math.round(
          yearResolutions.reduce((sum, r) => sum + computeResolutionProgress(r).percent, 0) /
            totalCount
        )
      : 0;

  let motivationalMessage = 'Add a goal to get started.';
  if (totalCount === 0) {
    motivationalMessage = 'Add a goal whenever you are ready.';
  } else if (overallPercent === 100) {
    motivationalMessage = 'All done for the year!';
  } else if (overallPercent >= 75) {
    motivationalMessage = 'Almost there. Keep going!';
  } else if (overallPercent >= 45) {
    motivationalMessage = 'Good progress. Keep it up!';
  } else if (overallPercent > 0) {
    motivationalMessage = 'Nice start. One step at a time.';
  }

  return {
    year,
    activeCount,
    completedCount,
    totalCount,
    overallPercent,
    motivationalMessage,
  };
}

export function formatShortDate(isoDate?: string): string {
  if (!isoDate) return '';
  try {
    return new Date(isoDate).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}
