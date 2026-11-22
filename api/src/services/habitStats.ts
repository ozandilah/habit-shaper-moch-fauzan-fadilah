import { cleanStreak, longestCleanStreak } from '../domain/breakStats.js';
import { currentStreak, longestStreak, weeklyRates, type WeekRate } from '../domain/buildStats.js';
import { editWindow, fromDbDate, type IsoDate } from '../domain/dates.js';
import type { GoalStats, HabitType } from '../domain/goalProgress.js';

/** The subset of a habit row needed to compute statistics. */
export interface HabitForStats {
  type: HabitType;
  startDate: Date;
  entries: { date: Date }[];
}

export type BuildSummary = { currentStreak: number; longestStreak: number; doneToday: boolean };
export type BreakSummary = {
  cleanStreak: number;
  longestCleanStreak: number;
  relapseCount: number;
  relapsedToday: boolean;
};

export interface HabitStats {
  summary: BuildSummary | BreakSummary;
  goalStats: GoalStats;
  last7: { date: IsoDate; marked: boolean; editable: boolean }[];
  /** Build habits only. */
  weekly: WeekRate[] | null;
}

/** Composes the pure domain functions into everything the API reports about one habit. */
export function computeHabitStats(habit: HabitForStats, today: IsoDate): HabitStats {
  const startDate = fromDbDate(habit.startDate);
  const marked = new Set(habit.entries.map((entry) => fromDbDate(entry.date)));
  const last7 = editWindow(today).map((date) => ({ date, marked: marked.has(date), editable: date >= startDate }));

  if (habit.type === 'build') {
    const weekly = weeklyRates(marked, startDate, today);
    const streak = currentStreak(marked, today);
    return {
      summary: { currentStreak: streak, longestStreak: longestStreak(marked, today), doneToday: marked.has(today) },
      goalStats: { streak, doneThisWeek: weekly[0]?.doneDays ?? 0 },
      last7,
      weekly,
    };
  }

  const streak = cleanStreak(marked, startDate, today);
  return {
    summary: {
      cleanStreak: streak,
      longestCleanStreak: longestCleanStreak(marked, startDate, today),
      relapseCount: marked.size,
      relapsedToday: marked.has(today),
    },
    goalStats: { streak, doneThisWeek: 0 },
    last7,
    weekly: null,
  };
}
