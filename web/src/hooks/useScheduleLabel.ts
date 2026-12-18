import { useI18n } from '../i18n/I18nProvider.tsx';
import { isEveryDay, isoWeekdayShort } from '../lib/date.ts';

/** Short schedule label, e.g. "Sat, Sun"; null for every day. */
export function useScheduleLabel(days: readonly number[]): string | null {
  const { locale } = useI18n();
  if (isEveryDay(days)) return null;
  return days.map((day) => isoWeekdayShort(day, locale)).join(', ');
}
