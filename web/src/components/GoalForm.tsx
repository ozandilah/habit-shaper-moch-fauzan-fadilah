import { useState, type FormEvent } from 'react';
import type { Goal, GoalTargetType, HabitType } from '../api/types.ts';
import { useCreateGoal, useUpdateGoal } from '../hooks/queries.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ErrorMessage, useFieldError } from './ErrorMessage.tsx';

interface HabitOption {
  id: number;
  name: string;
  type: HabitType;
}

type Props =
  | { mode: 'create'; habits: HabitOption[]; onDone: () => void }
  | { mode: 'edit'; goal: Goal; onDone: () => void };

const LIMITS: Record<GoalTargetType, number> = { streak: 365, weekly: 7 };

/** Creates a goal for one of `habits`, or edits title / target / notes of an existing goal. */
export function GoalForm(props: Props) {
  const { t } = useI18n();
  const editing = props.mode === 'edit' ? props.goal : null;
  const habits = props.mode === 'create' ? props.habits : [];

  const [habitId, setHabitId] = useState<number | ''>(editing?.habitId ?? habits[0]?.id ?? '');
  const [title, setTitle] = useState(editing?.title ?? '');
  const [targetType, setTargetType] = useState<GoalTargetType>(editing?.targetType ?? 'streak');
  const [targetValue, setTargetValue] = useState(String(editing?.targetValue ?? 30));
  const [notes, setNotes] = useState(editing?.notes ?? '');

  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const mutation = editing ? updateGoal : createGoal;

  const selectedHabit = habits.find((habit) => habit.id === habitId);
  const weeklyAllowed = editing ? editing.targetType === 'weekly' : selectedHabit?.type === 'build';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const common = { title, targetValue: Number(targetValue), notes: notes || null };
    if (editing) {
      updateGoal.mutate({ id: editing.id, ...common }, { onSuccess: props.onDone });
    } else if (habitId !== '') {
      createGoal.mutate({ habitId, targetType, ...common }, { onSuccess: props.onDone });
    }
  };

  const fieldError = useFieldError(mutation.error);
  const titleError = fieldError('title');
  const targetError = fieldError('targetValue');
  const hasFieldError = Boolean(titleError || targetError);

  if (!editing && habits.length === 0) {
    return <p className="field__hint">{t('goalForm.noHabits')}</p>;
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {mutation.error && !hasFieldError ? <ErrorMessage error={mutation.error} /> : null}

      {!editing && habits.length > 1 ? (
        <label className="field">
          <span className="field__label">{t('goalForm.habit')}</span>
          <select
            value={habitId}
            onChange={(e) => {
              const id = Number(e.target.value);
              setHabitId(id);
              if (habits.find((habit) => habit.id === id)?.type === 'break') setTargetType('streak');
            }}
          >
            {habits.map((habit) => (
              <option key={habit.id} value={habit.id}>
                {habit.name} ({t(habit.type === 'build' ? 'goalForm.habitTypeBuild' : 'goalForm.habitTypeBreak')})
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="field">
        <span className="field__label">{t('goalForm.title')}</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('goalForm.titlePlaceholder')}
          maxLength={100}
          aria-invalid={Boolean(titleError)}
        />
        {titleError ? <small className="field__error">{titleError}</small> : null}
      </label>

      <div className="form-row">
        <label className="field">
          <span className="field__label">{t('goalForm.target')}</span>
          <select
            value={targetType}
            onChange={(e) => {
              const next = e.target.value as GoalTargetType;
              setTargetType(next);
              setTargetValue(next === 'weekly' ? '5' : '30');
            }}
            disabled={Boolean(editing)}
          >
            <option value="streak">{t('goalForm.targetStreak')}</option>
            <option value="weekly" disabled={!weeklyAllowed}>
              {t(weeklyAllowed ? 'goalForm.targetWeekly' : 'goalForm.targetWeeklyDisabled')}
            </option>
          </select>
        </label>
        <label className="field field--narrow">
          <span className="field__label">{t(targetType === 'streak' ? 'goalForm.days' : 'goalForm.daysPerWeek')}</span>
          <input
            type="number"
            min={1}
            max={LIMITS[targetType]}
            value={targetValue}
            onChange={(e) => setTargetValue(e.target.value)}
            aria-invalid={Boolean(targetError)}
          />
        </label>
      </div>
      {targetError ? <small className="field__error">{targetError}</small> : null}

      <label className="field">
        <span className="field__label">
          {t('goalForm.notes')} <span className="field__optional">{t('common.optional')}</span>
        </span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
      </label>

      <div className="form__actions">
        <button className="button" type="button" onClick={props.onDone}>
          {t('common.cancel')}
        </button>
        <button className="button button--primary" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? t('common.saving') : t(editing ? 'goalForm.save' : 'goalForm.create')}
        </button>
      </div>
    </form>
  );
}
