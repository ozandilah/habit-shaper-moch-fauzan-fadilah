import { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { addDays, diffDays, localToday, longDate, monthYear, toLocalDate, weekdayShort, type IsoDate } from '../lib/date.ts';
import { Icon } from './Icon.tsx';

interface Props {
  value: IsoDate;
  onChange: (date: IsoDate) => void;
  /** Earliest selectable date; the latest is today. */
  min: IsoDate;
}

/**
 * Month calendar for picking a start date. Only `min`…today can be chosen; the span from the
 * selected day to today is highlighted like a bar on a project timeline.
 */
export function CalendarPicker({ value, onChange, min }: Props) {
  const { t, locale } = useI18n();
  const today = localToday();
  const selected = toLocalDate(value);
  const [view, setView] = useState({ year: selected.getFullYear(), month: selected.getMonth() });

  const first = new Date(view.year, view.month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday-first grid
  const gridStart = localToday(new Date(view.year, view.month, 1 - offset));
  const weeks = Math.ceil((offset + new Date(view.year, view.month + 1, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));

  const minDate = toLocalDate(min);
  const todayDate = toLocalDate(today);
  const monthIndex = (year: number, month: number) => year * 12 + month;
  const current = monthIndex(view.year, view.month);
  const canGoBack = current > monthIndex(minDate.getFullYear(), minDate.getMonth());
  const canGoForward = current < monthIndex(todayDate.getFullYear(), todayDate.getMonth());
  const shift = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  };

  const trackedDays = diffDays(today, value) + 1;

  return (
    <div className="calendar">
      <div className="calendar__header">
        <button type="button" className="icon-button" onClick={() => shift(-1)} disabled={!canGoBack} aria-label={t('calendar.previous')}>
          <Icon name="chevronLeft" size={16} />
        </button>
        <span className="calendar__month" aria-live="polite">
          {monthYear(view.year, view.month, locale)}
        </span>
        <button type="button" className="icon-button" onClick={() => shift(1)} disabled={!canGoForward} aria-label={t('calendar.next')}>
          <Icon name="chevronRight" size={16} />
        </button>
      </div>

      <div className="calendar__grid">
        {days.slice(0, 7).map((day) => (
          <span key={`h-${day}`} className="calendar__weekday" aria-hidden="true">
            {weekdayShort(day, locale).slice(0, 3)}
          </span>
        ))}
        {days.map((day, index) => {
          const date = toLocalDate(day);
          const outside = date.getMonth() !== view.month;
          const selectable = day >= min && day <= today;
          const inRange = day >= value && day <= today;
          const classes = ['calendar__day'];
          if (outside) classes.push('is-outside');
          if (selectable) classes.push('is-selectable');
          if (inRange) classes.push('is-range');
          if (day === value) classes.push('is-range-start');
          if (day === today) classes.push('is-today');
          if (inRange && (index % 7 === 0 || day === value)) classes.push('is-row-start');
          if (inRange && (index % 7 === 6 || day === today)) classes.push('is-row-end');
          return (
            <button
              key={day}
              type="button"
              className={classes.join(' ')}
              disabled={!selectable}
              aria-pressed={day === value}
              aria-label={longDate(day, locale)}
              onClick={() => onChange(day)}
            >
              <span>{date.getDate()}</span>
            </button>
          );
        })}
      </div>

      <div className="calendar__footer">
        <span className="calendar__legend">
          <span className="calendar__swatch calendar__swatch--available" /> {t('calendar.legendAvailable')}
          <span className="calendar__swatch calendar__swatch--range" /> {t('calendar.legendTracked')}
        </span>
        <strong className="calendar__summary">
          {t('calendar.summary', { date: longDate(value, locale), count: t('common.days', { count: trackedDays }) })}
        </strong>
      </div>
    </div>
  );
}
