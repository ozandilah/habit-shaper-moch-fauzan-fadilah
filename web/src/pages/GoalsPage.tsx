import { useState } from 'react';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { GoalForm } from '../components/GoalForm.tsx';
import { Icon } from '../components/Icon.tsx';
import { Modal } from '../components/Modal.tsx';
import { ProgressRing } from '../components/ProgressRing.tsx';
import { useGoals, useHabits } from '../hooks/queries.ts';

export function GoalsPage() {
  const goals = useGoals();
  const habits = useHabits();
  const [creating, setCreating] = useState(false);

  const total = goals.data?.length ?? 0;
  const achieved = goals.data?.filter((goal) => goal.progress.achieved).length ?? 0;
  const inProgress = goals.data?.filter((goal) => !goal.progress.achieved) ?? [];
  const done = goals.data?.filter((goal) => goal.progress.achieved) ?? [];

  return (
    <>
      <div className="page-header">
        <div>
          <p className="eyebrow">Goals</p>
          <h1>Aim for something</h1>
        </div>
        <button className="button button--primary" type="button" onClick={() => setCreating(true)} disabled={!habits.data}>
          <Icon name="plus" size={16} strokeWidth={2.5} /> New goal
        </button>
      </div>

      {goals.isPending ? <div className="skeleton skeleton--summary" aria-hidden="true" /> : null}
      <ErrorMessage error={goals.error ?? habits.error} />

      {goals.data && total > 0 ? (
        <section className="summary summary--compact" aria-label="Goals summary">
          <div className="summary__today">
            <ProgressRing value={achieved} max={total} size={76} stroke={8} tone="light" label="Goals achieved">
              <strong>
                {achieved}/{total}
              </strong>
            </ProgressRing>
            <div>
              <p className="summary__kicker">Achieved</p>
              <p className="summary__headline">
                {achieved === total ? 'Every goal reached — set a bigger one!' : `${total - achieved} still in progress. Keep going!`}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {goals.data && total === 0 ? (
        <section className="welcome">
          <span className="welcome__icon">
            <Icon name="target" size={28} />
          </span>
          <h2>No goals yet</h2>
          <p>Give a habit a finish line — like “30 days smoke-free” or “exercise 5 days a week”.</p>
          <div className="welcome__actions">
            <button className="button button--primary button--lg" type="button" onClick={() => setCreating(true)} disabled={!habits.data}>
              <Icon name="plus" size={18} /> Set your first goal
            </button>
          </div>
        </section>
      ) : null}

      {inProgress.length > 0 ? (
        <section className="section">
          <div className="section__header">
            <h2>In progress</h2>
          </div>
          <div className="goal-grid">
            {inProgress.map((goal) => (
              <GoalCard key={goal.id} goal={goal} showHabit />
            ))}
          </div>
        </section>
      ) : null}

      {done.length > 0 ? (
        <section className="section">
          <div className="section__header">
            <h2>Achieved</h2>
          </div>
          <div className="goal-grid">
            {done.map((goal) => (
              <GoalCard key={goal.id} goal={goal} showHabit />
            ))}
          </div>
        </section>
      ) : null}

      {creating && habits.data ? (
        <Modal title="New goal" onClose={() => setCreating(false)}>
          <GoalForm mode="create" habits={habits.data} onDone={() => setCreating(false)} />
        </Modal>
      ) : null}
    </>
  );
}
