import { useState } from 'react';
import { Link } from 'react-router';
import type { Goal } from '../api/types.ts';
import { useDeleteGoal } from '../hooks/queries.ts';
import { ErrorMessage } from './ErrorMessage.tsx';
import { GoalForm } from './GoalForm.tsx';
import { Icon } from './Icon.tsx';
import { Modal } from './Modal.tsx';
import { ProgressRing } from './ProgressRing.tsx';

function describeTarget(goal: Goal): string {
  if (goal.targetType === 'weekly') return `${goal.targetValue} days a week`;
  return `${goal.targetValue}-day ${goal.habitType === 'break' ? 'clean streak' : 'streak'}`;
}

function describeProgress(goal: Goal): string {
  const { current, target, achieved } = goal.progress;
  if (achieved) return goal.targetType === 'weekly' ? 'Target hit this week' : 'Target reached';
  const left = target - current;
  if (goal.targetType === 'weekly') return `${left} more ${left === 1 ? 'day' : 'days'} this week`;
  return `${left} ${left === 1 ? 'day' : 'days'} to go`;
}

export function GoalCard({ goal, showHabit = false }: { goal: Goal; showHabit?: boolean }) {
  const [editing, setEditing] = useState(false);
  const deleteGoal = useDeleteGoal();
  const { current, target, achieved } = goal.progress;

  return (
    <article className={achieved ? 'goal-card is-achieved' : 'goal-card'}>
      <ProgressRing value={current} max={target} size={72} stroke={7} tone={achieved ? 'success' : goal.habitType === 'build' ? 'flame' : 'primary'} label={goal.title}>
        {achieved ? <Icon name="trophy" size={24} /> : <strong className="goal-card__count">{Math.round((Math.min(current, target) / target) * 100)}%</strong>}
      </ProgressRing>

      <div className="goal-card__body">
        <div className="goal-card__heading">
          <h3>{goal.title}</h3>
          {achieved ? <span className="badge badge--success">Achieved</span> : null}
        </div>
        <p className="goal-card__meta">
          {showHabit ? (
            <>
              <Link to={`/habits/${goal.habitId}`} className={`chip chip--${goal.habitType}`}>
                <Icon name={goal.habitType === 'build' ? 'flame' : 'shield'} size={12} />
                {goal.habitName}
              </Link>{' '}
            </>
          ) : null}
          {describeTarget(goal)}
        </p>
        <p className="goal-card__progress">
          <strong>
            {current}/{target}
          </strong>{' '}
          · {describeProgress(goal)}
        </p>
        {goal.notes ? <p className="goal-card__notes">“{goal.notes}”</p> : null}
        <ErrorMessage error={deleteGoal.error} />
      </div>

      <div className="goal-card__actions">
        <button className="icon-button" type="button" onClick={() => setEditing(true)} aria-label={`Edit goal ${goal.title}`} title="Edit">
          <Icon name="edit" size={17} />
        </button>
        <button
          className="icon-button icon-button--danger"
          type="button"
          disabled={deleteGoal.isPending}
          aria-label={`Delete goal ${goal.title}`}
          title="Delete"
          onClick={() => {
            if (window.confirm(`Delete the goal "${goal.title}"?`)) deleteGoal.mutate(goal.id);
          }}
        >
          <Icon name="trash" size={17} />
        </button>
      </div>

      {editing ? (
        <Modal title="Edit goal" onClose={() => setEditing(false)}>
          <GoalForm mode="edit" goal={goal} onDone={() => setEditing(false)} />
        </Modal>
      ) : null}
    </article>
  );
}
