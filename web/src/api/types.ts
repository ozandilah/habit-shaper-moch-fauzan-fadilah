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
  /** False on a rest day (today is outside the habit's schedule). */
  scheduledToday: boolean;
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
  /** ISO weekdays, 1 = Monday … 7 = Sunday. All seven for break habits. */
  scheduleDays: number[];
  createdAt: string;
}

export type HabitSummary =
  | (HabitBase & { type: 'build'; stats: BuildSummary; last7: DayEntry[] })
  | (HabitBase & { type: 'break'; stats: BreakSummary; last7: DayEntry[] });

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
  /** False on a build habit's rest days. */
  scheduled: boolean;
  note: string | null;
}

export interface EntryNote {
  date: IsoDate;
  note: string;
}

export type HabitDetail = HabitSummary & {
  weekly: WeekRate[] | null;
  /** Every day with a note, newest first. */
  notes: EntryNote[];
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
