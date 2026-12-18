import { cleanStreak, longestCleanStreak } from '../domain/breakStats.js';
import { currentStreak, longestStreak, weeklyRates, type WeekRate } from '../domain/buildStats.js';
import { editWindow, fromDbDate, type IsoDate } from '../domain/dates.js';
import type { GoalStats, HabitType } from '../domain/goalProgress.js';
import { isScheduled, maskToScheduleDays } from '../domain/schedule.js';

/** The subset of a habit row needed to compute statistics. */
export interface HabitForStats {
  type: HabitType;
  startDate: Date;
  scheduleMask: number;
  entries: { date: Date; note?: string | null }[];
}

/** One day of the edit window. `scheduled` is false on a build habit's rest days. */
export interface DayStatus {
  date: IsoDate;
  marked: boolean;
  editable: boolean;
  scheduled: boolean;
  note: string | null;
}

/** A dated entry note (FR-NOTE-2). */
export interface EntryNote {
  date: IsoDate;
  note: string;
}

export type BuildSummary = {
  currentStreak: number;
  longestStreak: number;
  doneToday: boolean;
  scheduledToday: boolean;
};
export type BreakSummary = {
  cleanStreak: number;
  longestCleanStreak: number;
  relapseCount: number;
  relapsedToday: boolean;
};

export interface HabitStats {
  summary: BuildSummary | BreakSummary;
  goalStats: GoalStats;
  /** ISO weekdays (1 = Monday … 7 = Sunday). Always all seven for break habits. */
  scheduleDays: number[];
  last7: DayStatus[];
  /** Every entry with a note, newest first. */
  notes: EntryNote[];
  /** Build habits only. */
  weekly: WeekRate[] | null;
}

/** Composes the pure domain functions into everything the API reports about one habit. */
export function computeHabitStats(habit: HabitForStats, today: IsoDate): HabitStats {
  const startDate = fromDbDate(habit.startDate);
  const noteByDate = new Map(habit.entries.map((entry) => [fromDbDate(entry.date), entry.note ?? null]));
  const marked = new Set(noteByDate.keys());
  const notes = [...noteByDate]
    .filter((pair): pair is [IsoDate, string] => pair[1] !== null && pair[0] <= today)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, note]) => ({ date, note }));
  // Schedules only apply to build habits (FR-SCH-1); a break habit is tracked every day.
  const scheduleDays = habit.type === 'build' ? maskToScheduleDays(habit.scheduleMask) : maskToScheduleDays(0);
  const schedule = new Set(scheduleDays);
  const last7 = editWindow(today).map((date) => ({
    date,
    marked: marked.has(date),
    editable: date >= startDate,
    scheduled: isScheduled(date, schedule),
    note: noteByDate.get(date) ?? null,
  }));

  if (habit.type === 'build') {
    const weekly = weeklyRates(marked, startDate, today, 4, schedule);
    const streak = currentStreak(marked, today, schedule);
    return {
      summary: {
        currentStreak: streak,
        longestStreak: longestStreak(marked, today, schedule),
        doneToday: marked.has(today),
        scheduledToday: isScheduled(today, schedule),
      },
      goalStats: { streak, doneThisWeek: weekly[0]?.doneDays ?? 0 },
      scheduleDays,
      last7,
      notes,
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
    scheduleDays,
    last7,
    notes,
    weekly: null,
  };
}
