import { useState } from 'react';
import { Link } from 'react-router';
import type { Goal } from '../api/types.ts';
import { useDeleteGoal } from '../hooks/queries.ts';
import { ErrorMessage } from './ErrorMessage.tsx';
import { GoalForm } from './GoalForm.tsx';

function describeTarget(goal: Goal): string {
  const { current, target } = goal.progress;
  if (goal.targetType === 'weekly') return `${current}/${target} days this week`;
  return `${current}/${target} ${goal.habitType === 'break' ? 'clean days' : 'day streak'}`;
}

export function GoalCard({ goal, showHabit = false }: { goal: Goal; showHabit?: boolean }) {
  const [editing, setEditing] = useState(false);
  const deleteGoal = useDeleteGoal();
  const percent = Math.min(100, Math.round((goal.progress.current / goal.progress.target) * 100));

  if (editing) return <GoalForm mode="edit" goal={goal} onDone={() => setEditing(false)} />;

  return (
    <article className="card goal-card">
      <div className="goal-card__header">
        <div>
          <h3 className="goal-card__title">{goal.title}</h3>
          {showHabit ? (
            <Link to={`/habits/${goal.habitId}`} className="goal-card__habit">
              {goal.habitName}
            </Link>
          ) : null}
        </div>
        {goal.progress.achieved ? <span className="badge badge--success">Achieved</span> : null}
      </div>

      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={goal.progress.target}
        aria-valuenow={Math.min(goal.progress.current, goal.progress.target)}
        aria-label={goal.title}
      >
        <div className="progress__bar" style={{ width: `${percent}%` }} />
      </div>
      <p className="goal-card__meta">{describeTarget(goal)}</p>
      {goal.notes ? <p className="goal-card__notes muted">{goal.notes}</p> : null}

      <ErrorMessage error={deleteGoal.error} />
      <div className="actions">
        <button className="button button--small" type="button" onClick={() => setEditing(true)}>
          Edit
        </button>
        <button
          className="button button--small button--danger"
          type="button"
          disabled={deleteGoal.isPending}
          onClick={() => {
            if (window.confirm(`Delete the goal "${goal.title}"?`)) deleteGoal.mutate(goal.id);
          }}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
