export type ResolutionCategory =
  | 'Financial'
  | 'Health & Fitness'
  | 'Career'
  | 'Learning'
  | 'Lifestyle'
  | 'Personal Growth'
  | 'Other';

export const RESOLUTION_CATEGORIES: ResolutionCategory[] = [
  'Financial',
  'Health & Fitness',
  'Career',
  'Learning',
  'Lifestyle',
  'Personal Growth',
  'Other',
];

export type TrackingMethod =
  | 'numeric'
  | 'daily'
  | 'weekly'
  | 'milestone'
  | 'one-time';

export const TRACKING_METHODS: {
  id: TrackingMethod;
  label: string;
  description: string;
}[] = [
  {
    id: 'numeric',
    label: 'Numeric target',
    description: 'Track progress toward a specific number or amount.',
  },
  {
    id: 'daily',
    label: 'Daily check-ins',
    description: 'Build consistency with daily habit check-ins.',
  },
  {
    id: 'weekly',
    label: 'Weekly check-ins',
    description: 'Stay on rhythm with weekly progress check-ins.',
  },
  {
    id: 'milestone',
    label: 'Milestones',
    description: 'Break a goal into clear, sequential steps.',
  },
  {
    id: 'one-time',
    label: 'One-time completion',
    description: 'A single meaningful promise to complete.',
  },
];

export type ResolutionStatus = 'active' | 'completed' | 'archived';

export type ResolutionViewMode = 'cards' | 'bullets' | 'shacks';

export type ShackSize = 1 | 2 | 3 | 4;

export interface ResolutionMilestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface ResolutionCheckIn {
  id: string;
  date: string;
  note?: string;
  valueDelta?: number;
  type: 'check-in' | 'progress' | 'milestone' | 'completion';
}

export interface Resolution {
  id: string;
  title: string;
  description?: string;
  category: ResolutionCategory;
  trackingMethod: TrackingMethod;
  status: ResolutionStatus;
  year: number;
  createdAt: string;
  completedAt?: string;
  archivedAt?: string;

  // Numeric tracking
  currentValue?: number;
  targetValue?: number;
  unit?: string;

  // Daily / Weekly tracking
  completedPeriods?: number;
  targetPeriods?: number;
  frequencyLabel?: string; // e.g., "4x / week" or "Daily"
  currentStreak?: number;
  lastCheckInDate?: string;

  // Milestones & History
  milestones: ResolutionMilestone[];
  checkIns: ResolutionCheckIn[];

  // Shacks view hierarchical size (1 = S, 2 = M, 3 = L, 4 = XL)
  importanceSize?: ShackSize;
}

export interface CreateResolutionInput {
  title: string;
  description?: string;
  category: ResolutionCategory;
  trackingMethod: TrackingMethod;
  year?: number;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  targetPeriods?: number;
  frequencyLabel?: string;
  milestones?: string[];
}
