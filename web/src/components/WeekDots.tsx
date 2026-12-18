import type { DayEntry, HabitType } from '../api/types.ts';
import type { MessageKey } from '../i18n/en.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { monthDay, weekdayNarrow } from '../lib/date.ts';

/** State of a day in the 7-day strip (dashboard dots and detail page tiles). */
export type DayState = 'inactive' | 'done' | 'relapsed' | 'missed' | 'pending' | 'clean' | 'rest';

export function dayState(day: DayEntry, type: HabitType, isToday: boolean): DayState {
  if (!day.editable) return 'inactive';
  if (type === 'build') {
    if (day.marked) return 'done';
    if (!day.scheduled) return 'rest'; // outside the schedule: never missed (FR-SCH-4)
    return isToday ? 'pending' : 'missed';
  }
  return day.marked ? 'relapsed' : 'clean';
}

export const dayStateKey = (state: DayState): MessageKey => `day.${state}`;

/** Compact read-only week-at-a-glance for habit cards. */
export function WeekDots({ days, type }: { days: DayEntry[]; type: HabitType }) {
  const { t, locale } = useI18n();
  return (
    <ol className="week-dots" aria-label={t('day.last7')}>
      {days.map((day, index) => {
        const state = dayState(day, type, index === days.length - 1);
        const label = `${monthDay(day.date, locale)}: ${t(dayStateKey(state))}`;
        return (
          <li key={day.date} className="week-dots__day" title={label}>
            <span className={`week-dots__dot week-dots__dot--${state}`} />
            <span className="week-dots__label" aria-hidden="true">
              {weekdayNarrow(day.date, locale)}
            </span>
            <span className="visually-hidden">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
