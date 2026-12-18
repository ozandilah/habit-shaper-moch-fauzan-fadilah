import { addDays, isoWeekStart, maxDate, minDate, type IsoDate } from './dates.js';
import { EVERY_DAY, isScheduled, type ScheduleDays } from './schedule.js';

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

/** The earliest completion on or before today, or undefined when there is none. */
function earliestCompletion(completed: ReadonlySet<IsoDate>, today: IsoDate): IsoDate | undefined {
  let earliest: IsoDate | undefined;
  for (const date of completed) {
    if (date <= today && (earliest === undefined || date < earliest)) earliest = date;
  }
  return earliest;
}

/**
 * FR-BLD-2 / FR-SCH-2: consecutive completed days ending today if today is done, otherwise ending
 * yesterday. A not-yet-completed today does not break the streak. Rest days (outside the
 * schedule) are skipped rather than breaking it; a completion on a rest day still counts.
 * With the default every-day schedule this is a plain run of consecutive days.
 */
export function currentStreak(
  completed: ReadonlySet<IsoDate>,
  today: IsoDate,
  schedule: ScheduleDays = EVERY_DAY,
): number {
  const earliest = earliestCompletion(completed, today);
  if (earliest === undefined) return 0;

  let streak = 0;
  for (let day = today; day >= earliest; day = addDays(day, -1)) {
    if (completed.has(day)) streak += 1;
    else if (day !== today && isScheduled(day, schedule)) break; // a missed scheduled day
  }
  return streak;
}

/** FR-BLD-3 / FR-SCH-2: the longest run of completed days up to today, skipping rest days. */
export function longestStreak(
  completed: ReadonlySet<IsoDate>,
  today: IsoDate,
  schedule: ScheduleDays = EVERY_DAY,
): number {
  const earliest = earliestCompletion(completed, today);
  if (earliest === undefined) return 0;

  let longest = 0;
  let run = 0;
  for (let day = earliest; day <= today; day = addDays(day, 1)) {
    if (completed.has(day)) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (day !== today && isScheduled(day, schedule)) {
      run = 0;
    }
  }
  return longest;
}

/**
 * FR-BLD-4 / FR-SCH-3: completion stats for the `weeks` most recent ISO weeks, newest first.
 * Eligible days run from the later of the start date and Monday to the earlier of today and
 * Sunday; today only counts once it is completed. Only scheduled days are eligible, except that
 * a completed rest day counts as both eligible and done (so the rate never exceeds 100%).
 */
export function weeklyRates(
  completed: ReadonlySet<IsoDate>,
  startDate: IsoDate,
  today: IsoDate,
  weeks = 4,
  schedule: ScheduleDays = EVERY_DAY,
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
      if (!done && !isScheduled(day, schedule)) continue; // a rest day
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
