/** Calendar dates are exchanged with the API as local `YYYY-MM-DD` strings. */
export type IsoDate = string;

const pad = (n: number) => String(n).padStart(2, '0');

/** The user's local calendar date. */
export function localToday(now: Date = new Date()): IsoDate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Parses `YYYY-MM-DD` as a local date (not UTC). */
export function toLocalDate(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const local = toLocalDate(date);
  local.setDate(local.getDate() + days);
  return localToday(local);
}

/** Whole days from `b` to `a`. */
export function diffDays(a: IsoDate, b: IsoDate): number {
  return Math.round((toLocalDate(a).getTime() - toLocalDate(b).getTime()) / 86_400_000);
}

/** Today and the `count - 1` days before it, newest first. */
export function recentDays(count: number, now: Date = new Date()): IsoDate[] {
  const today = localToday(now);
  return Array.from({ length: count }, (_, i) => addDays(today, -i));
}

const format = (date: IsoDate, locale: string, options: Intl.DateTimeFormatOptions) =>
  toLocalDate(date).toLocaleDateString(locale, options);

/** e.g. "Mon" / "Sen" */
export const weekdayShort = (date: IsoDate, locale: string) => format(date, locale, { weekday: 'short' });

/** e.g. "M" / "S" */
export const weekdayNarrow = (date: IsoDate, locale: string) => format(date, locale, { weekday: 'narrow' });

/** e.g. "Nov 16" / "16 Nov" */
export const monthDay = (date: IsoDate, locale: string) => format(date, locale, { month: 'short', day: 'numeric' });

/** e.g. "Sunday, November 22" / "Minggu, 22 November" */
export const longDate = (date: IsoDate, locale: string) =>
  format(date, locale, { weekday: 'long', month: 'long', day: 'numeric' });

/** e.g. "Sat, Nov 21" */
export const shortDate = (date: IsoDate, locale: string) =>
  format(date, locale, { weekday: 'short', month: 'short', day: 'numeric' });

/** e.g. "November 2026" */
export const monthYear = (year: number, month: number, locale: string) =>
  new Date(year, month, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });

/** ISO weekday of a date: 1 = Monday … 7 = Sunday. */
export function isoWeekday(date: IsoDate): number {
  return ((toLocalDate(date).getDay() + 6) % 7) + 1;
}

/** ISO weekdays in order, Monday first. */
export const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

// 2024-01-01 was a Monday, so adding (weekday − 1) days gives a date on that weekday.
const weekdayReference = (weekday: number): IsoDate => addDays('2024-01-01', weekday - 1);

/** Name of an ISO weekday, e.g. "Sat" / "Sab". */
export const isoWeekdayShort = (weekday: number, locale: string) => weekdayShort(weekdayReference(weekday), locale);

/** True when every weekday is scheduled. */
export const isEveryDay = (days: readonly number[]) => ISO_WEEKDAYS.every((day) => days.includes(day));
