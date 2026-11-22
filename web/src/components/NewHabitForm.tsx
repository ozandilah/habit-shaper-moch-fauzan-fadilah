import { useState, type FormEvent } from 'react';
import type { HabitType } from '../api/types.ts';
import { useCreateHabit } from '../hooks/queries.ts';
import { recentDays, relativeDayLabel } from '../lib/date.ts';
import { ErrorMessage, fieldError } from './ErrorMessage.tsx';
import { Icon } from './Icon.tsx';

export function NewHabitForm({ initialType, onDone }: { initialType: HabitType; onDone: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<HabitType>(initialType);
  const [startDate, setStartDate] = useState(() => recentDays(1)[0]!);
  const createHabit = useCreateHabit();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    createHabit.mutate({ name, description: description || undefined, type, startDate }, { onSuccess: onDone });
  };

  const nameError = fieldError(createHabit.error, 'name');

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {createHabit.error && !nameError ? <ErrorMessage error={createHabit.error} /> : null}

      <fieldset className="type-picker">
        <legend className="field__label">What do you want to do?</legend>
        {(['build', 'break'] as const).map((option) => (
          <label key={option} className={`type-option type-option--${option}${type === option ? ' is-active' : ''}`}>
            <input type="radio" name="type" value={option} checked={type === option} onChange={() => setType(option)} />
            <span className={`habit-icon habit-icon--${option}`} aria-hidden="true">
              <Icon name={option === 'build' ? 'flame' : 'shield'} size={20} />
            </span>
            <span>
              <strong>{option === 'build' ? 'Build a habit' : 'Break a habit'}</strong>
              <small>{option === 'build' ? 'Meditate, exercise, read…' : 'Smoking, junk food, doomscrolling…'}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="field">
        <span className="field__label">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={type === 'build' ? 'e.g. Meditate 10 minutes' : 'e.g. Smoking'}
          maxLength={100}
          autoFocus
          aria-invalid={Boolean(nameError)}
        />
        {nameError ? <small className="field__error">{nameError}</small> : null}
      </label>

      <label className="field">
        <span className="field__label">
          Description <span className="field__optional">optional</span>
        </span>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={type === 'build' ? 'Why it matters, or when you do it' : 'What triggers it?'}
          maxLength={500}
        />
      </label>

      <label className="field">
        <span className="field__label">{type === 'build' ? 'Started' : 'Stopped since'}</span>
        <select value={startDate} onChange={(e) => setStartDate(e.target.value)}>
          {recentDays(7).map((date) => (
            <option key={date} value={date}>
              {relativeDayLabel(date)}
            </option>
          ))}
        </select>
        <small className="field__hint">
          {type === 'build'
            ? 'Pick an earlier day to fill in the last few days.'
            : 'Your clean streak counts from this day.'}
        </small>
      </label>

      <div className="form__actions">
        <button className="button button--ghost" type="button" onClick={onDone}>
          Cancel
        </button>
        <button className="button button--primary" type="submit" disabled={createHabit.isPending}>
          {createHabit.isPending ? 'Creating…' : 'Create habit'}
        </button>
      </div>
    </form>
  );
}
