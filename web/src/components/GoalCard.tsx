import { useState } from 'react';
import { Link } from 'react-router';
import type { Goal } from '../api/types.ts';
import { useDeleteGoal } from '../hooks/queries.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { ErrorMessage } from './ErrorMessage.tsx';
import { GoalForm } from './GoalForm.tsx';
import { Icon } from './Icon.tsx';
import { Modal } from './Modal.tsx';
import { ProgressRing } from './ProgressRing.tsx';

export function GoalCard({ goal, showHabit = false }: { goal: Goal; showHabit?: boolean }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const deleteGoal = useDeleteGoal();
  const { current, target, achieved } = goal.progress;
  const left = target - current;

  const targetText =
    goal.targetType === 'weekly'
      ? t('goal.targetWeekly', { count: goal.targetValue })
      : t(goal.habitType === 'break' ? 'goal.targetClean' : 'goal.targetStreak', { count: goal.targetValue });
  const progressText = achieved
    ? t(goal.targetType === 'weekly' ? 'goal.weeklyHit' : 'goal.reached')
    : t(goal.targetType === 'weekly' ? 'goal.weeklyLeft' : 'goal.left', { count: left });

  return (
    <article className={achieved ? 'goal-card is-achieved' : 'goal-card'}>
      <ProgressRing
        value={current}
        max={target}
        size={72}
        stroke={7}
        tone={achieved ? 'success' : goal.habitType === 'build' ? 'flame' : 'primary'}
        label={goal.title}
      >
        {achieved ? (
          <Icon name="trophy" size={24} />
        ) : (
          <strong className="goal-card__count">{Math.round((Math.min(current, target) / target) * 100)}%</strong>
        )}
      </ProgressRing>

      <div className="goal-card__body">
        <div className="goal-card__heading">
          <h3>{goal.title}</h3>
          {achieved ? <span className="badge badge--success">{t('goal.achieved')}</span> : null}
        </div>
        <p className="goal-card__meta">
          {showHabit ? (
            <Link to={`/habits/${goal.habitId}`} className={`chip chip--${goal.habitType}`}>
              <Icon name={goal.habitType === 'build' ? 'flame' : 'shield'} size={12} />
              {goal.habitName}
            </Link>
          ) : null}
          <span>{targetText}</span>
        </p>
        <p className="goal-card__progress">
          <strong>
            {current}/{target}
          </strong>{' '}
          · {progressText}
        </p>
        {goal.notes ? <p className="goal-card__notes">“{goal.notes}”</p> : null}
        <ErrorMessage error={deleteGoal.error} />
      </div>

      <div className="goal-card__actions">
        <button
          className="icon-button"
          type="button"
          onClick={() => setEditing(true)}
          aria-label={t('goal.editNamed', { title: goal.title })}
          title={t('common.edit')}
        >
          <Icon name="edit" size={16} />
        </button>
        <button
          className="icon-button icon-button--danger"
          type="button"
          disabled={deleteGoal.isPending}
          aria-label={t('goal.deleteNamed', { title: goal.title })}
          title={t('goal.deleteNamed', { title: goal.title })}
          onClick={() => {
            if (window.confirm(t('goal.deleteConfirm', { title: goal.title }))) deleteGoal.mutate(goal.id);
          }}
        >
          <Icon name="trash" size={16} />
        </button>
      </div>

      {editing ? (
        <Modal title={t('goalForm.editTitle')} onClose={() => setEditing(false)}>
          <GoalForm mode="edit" goal={goal} onDone={() => setEditing(false)} />
        </Modal>
      ) : null}
    </article>
  );
}
