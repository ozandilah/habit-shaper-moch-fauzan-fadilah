/**
 * Calendar-date helpers. Dates are `YYYY-MM-DD` strings in the user's local calendar
 * (see docs/requirements.md §3). Arithmetic is done on UTC midnights so the server's own
 * timezone never affects results.
 */

export type IsoDate = string;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

/** Number of dates in the edit window: today and the six days before it. */
export const EDIT_WINDOW_DAYS = 7;

/** Converts a `YYYY-MM-DD` string into the UTC-midnight timestamp of that date. */
function toUtcMs(date: IsoDate): number {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, day);
}

function fromUtcMs(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

/** True for a well-formed `YYYY-MM-DD` string that names a real calendar date. */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  return fromUtcMs(toUtcMs(value)) === value;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtcMs(toUtcMs(date) + days * MS_PER_DAY);
}

/** Signed number of days from `b` to `a` (`a − b`). */
export function diffDays(a: IsoDate, b: IsoDate): number {
  return Math.round((toUtcMs(a) - toUtcMs(b)) / MS_PER_DAY);
}

/** Monday of the ISO week (Monday–Sunday) containing `date`. */
export function isoWeekStart(date: IsoDate): IsoDate {
  const weekday = new Date(toUtcMs(date)).getUTCDay(); // 0 = Sunday
  const daysSinceMonday = (weekday + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

/** ISO weekday of `date`: 1 = Monday … 7 = Sunday. */
export function isoWeekday(date: IsoDate): number {
  return ((new Date(toUtcMs(date)).getUTCDay() + 6) % 7) + 1;
}

export function minDate(a: IsoDate, b: IsoDate): IsoDate {
  return a <= b ? a : b;
}

export function maxDate(a: IsoDate, b: IsoDate): IsoDate {
  return a >= b ? a : b;
}

/** Today's UTC calendar date on the server. */
export function serverUtcToday(now: Date = new Date()): IsoDate {
  return now.toISOString().slice(0, 10);
}

/**
 * A client-supplied "today" must be within one day of the server's UTC date, which covers every
 * real timezone (UTC−12 … UTC+14). DR-3.
 */
export function isValidToday(today: string, serverToday: IsoDate): boolean {
  return isIsoDate(today) && Math.abs(diffDays(today, serverToday)) <= 1;
}

/** The dates an entry may be added to or removed from, oldest first. */
export function editWindow(today: IsoDate): IsoDate[] {
  return Array.from({ length: EDIT_WINDOW_DAYS }, (_, i) => addDays(today, i - (EDIT_WINDOW_DAYS - 1)));
}

/** True if `date` is today or one of the six days before it. Also bounds a new habit's start date. */
export function isWithinEditWindow(date: IsoDate, today: IsoDate): boolean {
  const age = diffDays(today, date);
  return age >= 0 && age < EDIT_WINDOW_DAYS;
}

/** DR-4: an entry date must be in the edit window and not before the habit's start date. */
export function isInEditWindow(date: IsoDate, today: IsoDate, startDate: IsoDate): boolean {
  return isWithinEditWindow(date, today) && date >= startDate;
}

/** Prisma maps MySQL `DATE` columns to `Date` objects at UTC midnight. */
export function toDbDate(date: IsoDate): Date {
  return new Date(toUtcMs(date));
}

export function fromDbDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}
