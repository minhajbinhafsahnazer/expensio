import { useState, useEffect, useCallback } from 'react';
import { ulid } from 'ulid';
import {
  type Resolution,
  type CreateResolutionInput,
  type ResolutionCheckIn,
  type ShackSize,
} from './types';
import { computeResolutionProgress } from './utils';

const STORAGE_KEY = 'wazn_resolutions_v1';

function loadInitialResolutions(): Resolution[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Preserve clean empty state on corrupted storage
  }
  return [];
}

export interface ResolutionCelebrationEvent {
  type: 'milestone' | 'resolution';
  resolution: Resolution;
  milestoneTitle?: string;
}

export function useResolutions() {
  const [resolutions, setResolutions] = useState<Resolution[]>(loadInitialResolutions);
  const [celebration, setCelebration] = useState<ResolutionCelebrationEvent | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resolutions));
    } catch {
      // Ignore storage quota errors
    }
  }, [resolutions]);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const addResolution = useCallback((input: CreateResolutionInput): Resolution => {
    const now = new Date().toISOString();
    const newRes: Resolution = {
      id: `res-${ulid()}`,
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      category: input.category,
      trackingMethod: input.trackingMethod,
      status: 'active',
      year: input.year ?? new Date().getFullYear(),
      createdAt: now,
      currentValue: input.trackingMethod === 'numeric' ? (input.currentValue ?? 0) : undefined,
      targetValue: input.trackingMethod === 'numeric' ? Math.max(1, input.targetValue ?? 100) : undefined,
      unit: input.trackingMethod === 'numeric' ? (input.unit?.trim() || '') : undefined,
      completedPeriods:
        input.trackingMethod === 'daily' || input.trackingMethod === 'weekly' ? 0 : undefined,
      targetPeriods:
        input.trackingMethod === 'daily' || input.trackingMethod === 'weekly'
          ? Math.max(1, input.targetPeriods ?? (input.trackingMethod === 'weekly' ? 52 : 30))
          : undefined,
      frequencyLabel: input.frequencyLabel?.trim() || undefined,
      currentStreak:
        input.trackingMethod === 'daily' || input.trackingMethod === 'weekly' ? 0 : undefined,
      milestones: (input.milestones ?? [])
        .map((m) => m.trim())
        .filter(Boolean)
        .map((title) => ({
          id: `ms-${ulid()}`,
          title,
          completed: false,
        })),
      checkIns: [],
    };

    setResolutions((prev) => [newRes, ...prev]);
    return newRes;
  }, []);

  const logProgress = useCallback(
    (id: string, options: { delta?: number; note?: string }) => {
      const now = new Date().toISOString();
      let triggeredEvent: ResolutionCelebrationEvent | null = null;

      setResolutions((prev) =>
        prev.map((r) => {
          if (r.id !== id || r.status !== 'active') return r;

          const updated: Resolution = { ...r, checkIns: [...r.checkIns] };

          if (r.trackingMethod === 'numeric') {
            const delta = options.delta ?? 1;
            const nextVal = Math.max(0, (r.currentValue ?? 0) + delta);
            updated.currentValue = nextVal;
            updated.checkIns.unshift({
              id: `ci-${ulid()}`,
              date: now,
              type: 'progress',
              valueDelta: delta,
              note: options.note?.trim() || undefined,
            });
          } else if (r.trackingMethod === 'daily' || r.trackingMethod === 'weekly') {
            const delta = options.delta ?? 1;
            updated.completedPeriods = Math.max(0, (r.completedPeriods ?? 0) + delta);
            updated.currentStreak = (r.currentStreak ?? 0) + 1;
            updated.lastCheckInDate = now;
            updated.checkIns.unshift({
              id: `ci-${ulid()}`,
              date: now,
              type: 'check-in',
              valueDelta: delta,
              note: options.note?.trim() || undefined,
            });
          } else if (r.trackingMethod === 'one-time') {
            updated.status = 'completed';
            updated.completedAt = now;
            updated.checkIns.unshift({
              id: `ci-${ulid()}`,
              date: now,
              type: 'completion',
              note: options.note?.trim() || 'Completed',
            });
            triggeredEvent = { type: 'resolution', resolution: updated };
            return updated;
          }

          const progress = computeResolutionProgress(updated);
          if (progress.isComplete) {
            updated.status = 'completed';
            updated.completedAt = now;
            updated.checkIns.unshift({
              id: `ci-${ulid()}`,
              date: now,
              type: 'completion',
              note: 'Target reached',
            });
            triggeredEvent = { type: 'resolution', resolution: updated };
          }

          return updated;
        })
      );

      if (triggeredEvent) {
        setCelebration(triggeredEvent);
      }
    },
    []
  );

  const toggleMilestone = useCallback((resolutionId: string, milestoneId: string) => {
    const now = new Date().toISOString();
    let triggeredEvent: ResolutionCelebrationEvent | null = null;

    setResolutions((prev) =>
      prev.map((r) => {
        if (r.id !== resolutionId) return r;

        let justCompletedTitle: string | undefined;
        const nextMilestones = r.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          const nextCompleted = !m.completed;
          if (nextCompleted) justCompletedTitle = m.title;
          return {
            ...m,
            completed: nextCompleted,
            completedAt: nextCompleted ? now : undefined,
          };
        });

        const nextCheckIns: ResolutionCheckIn[] = justCompletedTitle
          ? [
              {
                id: `ci-${ulid()}`,
                date: now,
                type: 'milestone',
                note: `Milestone reached: ${justCompletedTitle}`,
              },
              ...r.checkIns,
            ]
          : r.checkIns;

        const updated: Resolution = {
          ...r,
          milestones: nextMilestones,
          checkIns: nextCheckIns,
        };

        const allDone =
          nextMilestones.length > 0 && nextMilestones.every((m) => m.completed);

        if (r.trackingMethod === 'milestone' && allDone && r.status === 'active') {
          updated.status = 'completed';
          updated.completedAt = now;
          updated.checkIns = [
            {
              id: `ci-${ulid()}`,
              date: now,
              type: 'completion',
              note: 'All milestones completed',
            },
            ...nextCheckIns,
          ];
          triggeredEvent = { type: 'resolution', resolution: updated };
        } else if (justCompletedTitle) {
          triggeredEvent = {
            type: 'milestone',
            resolution: updated,
            milestoneTitle: justCompletedTitle,
          };
        }

        return updated;
      })
    );

    if (triggeredEvent) {
      setCelebration(triggeredEvent);
    }
  }, []);

  const addMilestone = useCallback((resolutionId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setResolutions((prev) =>
      prev.map((r) =>
        r.id === resolutionId
          ? {
              ...r,
              milestones: [
                ...r.milestones,
                { id: `ms-${ulid()}`, title: clean, completed: false },
              ],
            }
          : r
      )
    );
  }, []);

  const completeResolution = useCallback((id: string) => {
    const now = new Date().toISOString();
    let triggeredEvent: ResolutionCelebrationEvent | null = null;

    setResolutions((prev) =>
      prev.map((r) => {
        if (r.id !== id || r.status === 'completed') return r;
        const updated: Resolution = {
          ...r,
          status: 'completed',
          completedAt: now,
          checkIns: [
            {
              id: `ci-${ulid()}`,
              date: now,
              type: 'completion',
              note: 'Resolution completed',
            },
            ...r.checkIns,
          ],
        };
        triggeredEvent = { type: 'resolution', resolution: updated };
        return updated;
      })
    );

    if (triggeredEvent) {
      setCelebration(triggeredEvent);
    }
  }, []);

  const archiveResolution = useCallback((id: string) => {
    const now = new Date().toISOString();
    setResolutions((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'archived', archivedAt: now } : r
      )
    );
  }, []);

  const restoreResolution = useCallback((id: string) => {
    setResolutions((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: 'active', archivedAt: undefined, completedAt: undefined }
          : r
      )
    );
  }, []);

  const deleteResolution = useCallback((id: string) => {
    setResolutions((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateResolutionSize = useCallback((id: string, delta: 1 | -1) => {
    setResolutions((prev) =>
      prev.map((r, idx) => {
        if (r.id !== id) return r;
        const current: ShackSize = r.importanceSize ?? (idx === 0 ? 3 : idx === 1 ? 2 : 1);
        const next = Math.min(4, Math.max(1, current + delta)) as ShackSize;
        return { ...r, importanceSize: next };
      })
    );
  }, []);

  return {
    resolutions,
    celebration,
    dismissCelebration,
    addResolution,
    logProgress,
    toggleMilestone,
    addMilestone,
    completeResolution,
    archiveResolution,
    restoreResolution,
    deleteResolution,
    updateResolutionSize,
  };
}
