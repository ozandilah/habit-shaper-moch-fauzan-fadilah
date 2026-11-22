import { addDays, diffDays, isoWeekStart, maxDate, minDate, type IsoDate } from './dates.js';

/** Completion statistics for one ISO week (FR-BLD-4). */
export interface WeekRate {
  /** Monday of the week. */
  weekStart: IsoDate;
  eligibleDays: number;
  doneDays: number;
  missedDays: number;
  /** Whole percent, or null when no day is eligible yet. */
  rate: number | null;
}

/**
 * FR-BLD-2: consecutive completed days ending today if today is done, otherwise ending
 * yesterday. A not-yet-completed today does not break the streak.
 */
export function currentStreak(completed: ReadonlySet<IsoDate>, today: IsoDate): number {
  let day = completed.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (completed.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** FR-BLD-3: the longest run of consecutive completed days up to today. */
export function longestStreak(completed: ReadonlySet<IsoDate>, today: IsoDate): number {
  const dates = [...completed].filter((date) => date <= today).sort();
  let longest = 0;
  let run = 0;
  let previous: IsoDate | undefined;
  for (const date of dates) {
    run = previous !== undefined && diffDays(date, previous) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }
  return longest;
}

/**
 * FR-BLD-4: completion stats for the `weeks` most recent ISO weeks, newest first.
 * Eligible days run from the later of the start date and Monday to the earlier of today and
 * Sunday; today only counts once it is completed.
 */
export function weeklyRates(
  completed: ReadonlySet<IsoDate>,
  startDate: IsoDate,
  today: IsoDate,
  weeks = 4,
): WeekRate[] {
  const currentWeekStart = isoWeekStart(today);

  return Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(currentWeekStart, -7 * index);
    const from = maxDate(startDate, weekStart);
    const to = minDate(today, addDays(weekStart, 6));

    let eligibleDays = 0;
    let doneDays = 0;
    for (let day = from; day <= to; day = addDays(day, 1)) {
      const done = completed.has(day);
      if (day === today && !done) continue; // today is pending, not missed
      eligibleDays += 1;
      if (done) doneDays += 1;
    }

    return {
      weekStart,
      eligibleDays,
      doneDays,
      missedDays: eligibleDays - doneDays,
      rate: eligibleDays === 0 ? null : Math.round((doneDays / eligibleDays) * 100),
    };
  });
}
