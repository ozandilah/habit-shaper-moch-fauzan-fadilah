import { isoWeekday, type IsoDate } from './dates.js';

/**
 * The weekdays a build habit is planned for (FR-SCH-1), as ISO weekday numbers
 * (1 = Monday … 7 = Sunday). Days outside the schedule are rest days: they are never "missed".
 */
export type ScheduleDays = ReadonlySet<number>;

export const ALL_WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5, 6, 7];

/** Every day of the week: the default schedule, which behaves exactly like daily tracking. */
export const EVERY_DAY: ScheduleDays = new Set(ALL_WEEKDAYS);

/** Bitmask stored in `habits.schedule_mask`: bit 0 = Monday … bit 6 = Sunday. */
export const EVERY_DAY_MASK = 0b111_1111;

export function isScheduled(date: IsoDate, schedule: ScheduleDays): boolean {
  return schedule.has(isoWeekday(date));
}

export function isEveryDay(schedule: ScheduleDays): boolean {
  return ALL_WEEKDAYS.every((day) => schedule.has(day));
}

/** True for a non-empty list of distinct ISO weekday numbers. */
export function isValidScheduleDays(days: readonly number[]): boolean {
  return (
    days.length > 0 &&
    new Set(days).size === days.length &&
    days.every((day) => Number.isInteger(day) && day >= 1 && day <= 7)
  );
}

export function scheduleToMask(days: Iterable<number>): number {
  let mask = 0;
  for (const day of days) mask |= 1 << (day - 1);
  return mask;
}

/** Weekdays in a mask, ascending. A mask with no valid day falls back to every day. */
export function maskToScheduleDays(mask: number): number[] {
  const days = ALL_WEEKDAYS.filter((day) => (mask & (1 << (day - 1))) !== 0);
  return days.length > 0 ? days : [...ALL_WEEKDAYS];
}
