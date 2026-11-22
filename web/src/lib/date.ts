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

/** `monthDay` of the date `days` after `date`, e.g. the Sunday that ends a week. */
export function addDaysLabel(date: IsoDate, days: number): string {
  const local = toLocalDate(date);
  local.setDate(local.getDate() + days);
  return local.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Today and the `count - 1` days before it, newest first. */
export function recentDays(count: number, now: Date = new Date()): IsoDate[] {
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    return localToday(day);
  });
}

/** "Today", "Yesterday", or e.g. "Mon, Nov 17". */
export function relativeDayLabel(date: IsoDate, now: Date = new Date()): string {
  const [today, yesterday] = recentDays(2, now);
  if (date === today) return 'Today';
  if (date === yesterday) return 'Yesterday';
  return `${weekdayShort(date)}, ${monthDay(date)}`;
}
