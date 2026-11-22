// Mirrors the API contract in docs/design.md §4.
import type { IsoDate } from '../lib/date.ts';

export type HabitType = 'build' | 'break';
export type GoalTargetType = 'streak' | 'weekly';

export interface User {
  id: number;
  email: string;
}

export interface BuildSummary {
  currentStreak: number;
  longestStreak: number;
  doneToday: boolean;
}

export interface BreakSummary {
  cleanStreak: number;
  longestCleanStreak: number;
  relapseCount: number;
  relapsedToday: boolean;
}

interface HabitBase {
  id: number;
  name: string;
  description: string | null;
  startDate: IsoDate;
  createdAt: string;
}

export type HabitSummary =
  | (HabitBase & { type: 'build'; stats: BuildSummary })
  | (HabitBase & { type: 'break'; stats: BreakSummary });

export interface WeekRate {
  weekStart: IsoDate;
  eligibleDays: number;
  doneDays: number;
  missedDays: number;
  rate: number | null;
}

export interface DayEntry {
  date: IsoDate;
  /** Completed (build) or relapsed (break). */
  marked: boolean;
  editable: boolean;
}

export type HabitDetail = HabitSummary & {
  last7: DayEntry[];
  weekly: WeekRate[] | null;
  goals: Goal[];
};

export interface Goal {
  id: number;
  habitId: number;
  habitName: string;
  habitType: HabitType;
  title: string;
  targetType: GoalTargetType;
  targetValue: number;
  notes: string | null;
  progress: { current: number; target: number; achieved: boolean };
}
