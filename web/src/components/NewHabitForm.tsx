import { useState, type FormEvent } from 'react';
import type { HabitType } from '../api/types.ts';
import { useCreateHabit } from '../hooks/queries.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { addDays, localToday } from '../lib/date.ts';
import { CalendarPicker } from './CalendarPicker.tsx';
import { ErrorMessage, useFieldError } from './ErrorMessage.tsx';
import { Icon } from './Icon.tsx';

/** A new habit may start up to 6 days back (the API's edit window). */
const MAX_DAYS_BACK = 6;

export function NewHabitForm({ initialType, onDone }: { initialType: HabitType; onDone: () => void }) {
  const { t } = useI18n();
  const today = localToday();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<HabitType>(initialType);
  const [startDate, setStartDate] = useState(today);
  const createHabit = useCreateHabit();
  const fieldError = useFieldError(createHabit.error);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    createHabit.mutate({ name, description: description || undefined, type, startDate }, { onSuccess: onDone });
  };

  const nameError = fieldError('name');
  const isBuild = type === 'build';

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {createHabit.error && !nameError ? <ErrorMessage error={createHabit.error} /> : null}

      <fieldset className="type-picker">
        <legend className="field__label">{t('habitForm.typeQuestion')}</legend>
        {(['build', 'break'] as const).map((option) => (
          <label key={option} className={`type-option type-option--${option}${type === option ? ' is-active' : ''}`}>
            <input type="radio" name="type" value={option} checked={type === option} onChange={() => setType(option)} />
            <span className={`habit-icon habit-icon--${option}`} aria-hidden="true">
              <Icon name={option === 'build' ? 'flame' : 'shield'} size={20} />
            </span>
            <span>
              <strong>{t(option === 'build' ? 'habit.typeBuild' : 'habit.typeBreak')}</strong>
              <small>{t(option === 'build' ? 'habit.typeBuildHint' : 'habit.typeBreakHint')}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="field">
        <span className="field__label">{t('habitForm.name')}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t(isBuild ? 'habitForm.namePlaceholderBuild' : 'habitForm.namePlaceholderBreak')}
          maxLength={100}
          autoFocus
          aria-invalid={Boolean(nameError)}
        />
        {nameError ? <small className="field__error">{nameError}</small> : null}
      </label>

      <label className="field">
        <span className="field__label">
          {t('habitForm.description')} <span className="field__optional">{t('common.optional')}</span>
        </span>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t(isBuild ? 'habitForm.descriptionPlaceholderBuild' : 'habitForm.descriptionPlaceholderBreak')}
          maxLength={500}
        />
      </label>

      <div className="field">
        <span className="field__label">{t(isBuild ? 'habitForm.started' : 'habitForm.stoppedSince')}</span>
        <CalendarPicker value={startDate} onChange={setStartDate} min={addDays(today, -MAX_DAYS_BACK)} />
        <small className="field__hint">{t(isBuild ? 'habitForm.startedHint' : 'habitForm.stoppedHint')}</small>
      </div>

      <div className="form__actions">
        <button className="button" type="button" onClick={onDone}>
          {t('common.cancel')}
        </button>
        <button className="button button--primary" type="submit" disabled={createHabit.isPending}>
          {createHabit.isPending ? t('habitForm.creating') : t('habitForm.create')}
        </button>
      </div>
    </form>
  );
}
