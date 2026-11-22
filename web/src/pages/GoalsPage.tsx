import { useState } from 'react';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { GoalForm } from '../components/GoalForm.tsx';
import { useGoals, useHabits } from '../hooks/queries.ts';

export function GoalsPage() {
  const goals = useGoals();
  const habits = useHabits();
  const [creating, setCreating] = useState(false);

  const achieved = goals.data?.filter((goal) => goal.progress.achieved).length ?? 0;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Goals</h1>
          {goals.data && goals.data.length > 0 ? (
            <p className="muted page-subtitle">
              {achieved} of {goals.data.length} achieved
            </p>
          ) : null}
        </div>
        {!creating ? (
          <button className="button button--primary" type="button" onClick={() => setCreating(true)} disabled={!habits.data}>
            New goal
          </button>
        ) : null}
      </div>

      {creating && habits.data ? (
        <GoalForm mode="create" habits={habits.data} onDone={() => setCreating(false)} />
      ) : null}

      {goals.isPending ? <p className="muted">Loading goals…</p> : null}
      <ErrorMessage error={goals.error ?? habits.error} />

      {goals.data?.length === 0 && !creating ? (
        <p className="empty">No goals yet. Set a target for one of your habits, like "30 days smoke-free".</p>
      ) : null}

      <div className="stack section">
        {goals.data?.map((goal) => (
          <GoalCard key={goal.id} goal={goal} showHabit />
        ))}
      </div>
    </>
  );
}
