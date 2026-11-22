/** Calendar dates are exchanged with the API as local `YYYY-MM-DD` strings. */
export type IsoDate = string;

const pad = (n: number) => String(n).padStart(2, '0');

/** The user's local calendar date. */
export function localToday(now: Date = new Date()): IsoDate {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Parses `YYYY-MM-DD` as a local date (not UTC), for display only. */
function toLocalDate(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/** e.g. "Mon" */
export function weekdayShort(date: IsoDate): string {
  return toLocalDate(date).toLocaleDateString('en-US', { weekday: 'short' });
}

/** e.g. "Nov 16" */
export function monthDay(date: IsoDate): string {
  return toLocalDate(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
