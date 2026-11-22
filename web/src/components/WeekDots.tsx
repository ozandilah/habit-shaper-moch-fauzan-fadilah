import type { DayEntry, HabitType } from '../api/types.ts';
import { monthDay, weekdayShort } from '../lib/date.ts';

/** dayState for a tile in the 7-day strip (dashboard dots and detail page tiles). */
export type DayState = 'inactive' | 'done' | 'relapsed' | 'missed' | 'pending' | 'clean';

export function dayState(day: DayEntry, type: HabitType, isToday: boolean): DayState {
  if (!day.editable) return 'inactive';
  if (type === 'build') return day.marked ? 'done' : isToday ? 'pending' : 'missed';
  return day.marked ? 'relapsed' : 'clean';
}

export const DAY_STATE_LABEL: Record<DayState, string> = {
  inactive: 'Not tracked yet',
  done: 'Done',
  relapsed: 'Relapsed',
  missed: 'Missed',
  pending: 'Pending',
  clean: 'Clean',
};

/** Compact read-only week-at-a-glance for habit cards. */
export function WeekDots({ days, type }: { days: DayEntry[]; type: HabitType }) {
  return (
    <ol className="week-dots" aria-label="Last 7 days">
      {days.map((day, index) => {
        const state = dayState(day, type, index === days.length - 1);
        return (
          <li key={day.date} className="week-dots__day" title={`${monthDay(day.date)}: ${DAY_STATE_LABEL[state]}`}>
            <span className={`week-dots__dot week-dots__dot--${state}`} />
            <span className="week-dots__label">{weekdayShort(day.date).charAt(0)}</span>
            <span className="visually-hidden">
              {monthDay(day.date)}: {DAY_STATE_LABEL[state]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
