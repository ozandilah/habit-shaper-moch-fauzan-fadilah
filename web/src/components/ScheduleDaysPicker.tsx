import { useI18n } from '../i18n/I18nProvider.tsx';
import { ISO_WEEKDAYS, isoWeekdayShort } from '../lib/date.ts';

/**
 * Weekday toggles for a build habit's schedule (FR-SCH-1). At least one day stays selected:
 * the last selected day cannot be switched off.
 */
export function ScheduleDaysPicker({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  const { t, locale } = useI18n();

  const toggle = (day: number) => {
    if (value.includes(day)) {
      if (value.length > 1) onChange(value.filter((d) => d !== day));
    } else {
      onChange([...value, day].sort((a, b) => a - b));
    }
  };

  return (
    <fieldset className="field schedule-picker">
      <legend className="field__label">{t('schedule.label')}</legend>
      <div className="schedule-picker__days">
        {ISO_WEEKDAYS.map((day) => {
          const active = value.includes(day);
          return (
            <button
              key={day}
              type="button"
              className={active ? 'schedule-picker__day is-active' : 'schedule-picker__day'}
              aria-pressed={active}
              onClick={() => toggle(day)}
            >
              {isoWeekdayShort(day, locale)}
            </button>
          );
        })}
      </div>
      <small className="field__hint">{t('schedule.hint')}</small>
    </fieldset>
  );
}
