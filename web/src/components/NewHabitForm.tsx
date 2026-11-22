import { useState, type FormEvent } from 'react';
import type { HabitType } from '../api/types.ts';
import { useCreateHabit } from '../hooks/queries.ts';
import { ErrorMessage, fieldError } from './ErrorMessage.tsx';
import { recentDays, relativeDayLabel } from '../lib/date.ts';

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
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>New habit</h2>
      {createHabit.error && !nameError ? <ErrorMessage error={createHabit.error} /> : null}
      <fieldset className="segmented">
        <legend className="visually-hidden">Habit type</legend>
        {(['build', 'break'] as const).map((option) => (
          <label key={option} className={type === option ? 'segmented__option is-active' : 'segmented__option'}>
            <input type="radio" name="type" value={option} checked={type === option} onChange={() => setType(option)} />
            {option === 'build' ? 'Build a habit' : 'Break a habit'}
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={type === 'build' ? 'e.g. Meditate' : 'e.g. Smoking'}
          maxLength={100}
          autoFocus
          aria-invalid={Boolean(nameError)}
        />
        {nameError ? <small className="field__error">{nameError}</small> : null}
      </label>
      <label className="field">
        <span>
          Description <span className="muted">(optional)</span>
        </span>
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
      </label>
      <label className="field field--narrow-select">
        <span>{type === 'build' ? 'Started' : 'Stopped since'}</span>
        <select value={startDate} onChange={(e) => setStartDate(e.target.value)}>
          {recentDays(7).map((date) => (
            <option key={date} value={date}>
              {relativeDayLabel(date)}
            </option>
          ))}
        </select>
        <small className="muted">
          {type === 'build'
            ? 'Pick an earlier day to fill in the last few days.'
            : 'Your clean streak counts from this day.'}
        </small>
      </label>
      <div className="actions">
        <button className="button button--primary" type="submit" disabled={createHabit.isPending}>
          {createHabit.isPending ? 'Saving…' : 'Create habit'}
        </button>
        <button className="button button--ghost" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
