import { useState } from 'react';
import { AccentLast } from '../components/AccentLast.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { GoalForm } from '../components/GoalForm.tsx';
import { Icon } from '../components/Icon.tsx';
import { Modal } from '../components/Modal.tsx';
import { ProgressRing } from '../components/ProgressRing.tsx';
import { useGoals, useHabits } from '../hooks/queries.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';

export function GoalsPage() {
  const { t } = useI18n();
  const goals = useGoals();
  const habits = useHabits();
  const [creating, setCreating] = useState(false);

  const total = goals.data?.length ?? 0;
  const inProgress = goals.data?.filter((goal) => !goal.progress.achieved) ?? [];
  const done = goals.data?.filter((goal) => goal.progress.achieved) ?? [];

  return (
    <>
      <div className="page-header">
        <div>
          <p className="eyebrow">{t('goals.eyebrow')}</p>
          <h1>
            <AccentLast text={t('goals.title')} />
          </h1>
        </div>
        <button className="button button--primary" type="button" onClick={() => setCreating(true)} disabled={!habits.data}>
          <Icon name="plus" size={16} strokeWidth={2.5} /> {t('goals.new')}
        </button>
      </div>

      {goals.isPending ? <div className="skeleton skeleton--summary" aria-hidden="true" /> : null}
      <ErrorMessage error={goals.error ?? habits.error} />

      {goals.data && total > 0 ? (
        <section className="summary summary--compact brackets" aria-label={t('goals.summaryLabel')}>
          <div className="summary__today">
            <ProgressRing value={done.length} max={total} size={76} stroke={7} tone="primary" label={t('goals.summaryKicker')}>
              <strong>
                {done.length}/{total}
              </strong>
            </ProgressRing>
            <div>
              <p className="summary__kicker">{t('goals.summaryKicker')}</p>
              <p className="summary__headline">
                {done.length === total ? t('goals.summaryAllDone') : t('goals.summaryRemaining', { count: inProgress.length })}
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
          <h2>{t('goals.emptyTitle')}</h2>
          <p>{t('goals.emptyText')}</p>
          <div className="welcome__actions">
            <button className="button button--primary button--lg" type="button" onClick={() => setCreating(true)} disabled={!habits.data}>
              <Icon name="plus" size={18} /> {t('goals.emptyCta')}
            </button>
          </div>
        </section>
      ) : null}

      {[
        { key: 'goals.inProgress' as const, items: inProgress },
        { key: 'goals.achieved' as const, items: done },
      ]
        .filter((group) => group.items.length > 0)
        .map((group, index) => (
          <section key={group.key} className="section">
            <div className="section__header">
              <div>
                <p className="section__index">
                  <b>{String(index + 1).padStart(2, '0')}</b>
                </p>
                <h2>{t(group.key)}</h2>
              </div>
            </div>
            <div className="goal-grid">
              {group.items.map((goal) => (
                <GoalCard key={goal.id} goal={goal} showHabit />
              ))}
            </div>
          </section>
        ))}

      {creating && habits.data ? (
        <Modal title={t('goalForm.newTitle')} onClose={() => setCreating(false)}>
          <GoalForm mode="create" habits={habits.data} onDone={() => setCreating(false)} />
        </Modal>
      ) : null}
    </>
  );
}
