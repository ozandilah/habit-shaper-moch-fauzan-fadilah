import { useState } from 'react';
import type { HabitSummary, HabitType } from '../api/types.ts';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { HabitCard } from '../components/HabitCard.tsx';
import { Icon } from '../components/Icon.tsx';
import { Modal } from '../components/Modal.tsx';
import { NewHabitForm } from '../components/NewHabitForm.tsx';
import { ProgressRing } from '../components/ProgressRing.tsx';
import { useGoals, useHabits } from '../hooks/queries.ts';

const SECTIONS: { type: HabitType; title: string; subtitle: string; empty: string }[] = [
  {
    type: 'build',
    title: 'Habits to build',
    subtitle: 'Check them off every day to grow your streak.',
    empty: 'Start something good — meditate, exercise, read, learn a language.',
  },
  {
    type: 'break',
    title: 'Habits to break',
    subtitle: 'Every day without them adds to your clean streak.',
    empty: 'Quitting something? Smoking, junk food, doomscrolling — track your clean days.',
  },
];

function greeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const habits = useHabits();
  const goals = useGoals();
  const [creating, setCreating] = useState<HabitType | null>(null);

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <>
      <div className="page-header">
        <div>
          <p className="eyebrow">{today}</p>
          <h1>{greeting()} 👋</h1>
        </div>
        <button className="button button--primary" type="button" onClick={() => setCreating('build')}>
          <Icon name="plus" size={16} strokeWidth={2.5} /> New habit
        </button>
      </div>

      {habits.isPending ? <SkeletonDashboard /> : null}
      <ErrorMessage error={habits.error} />

      {habits.data ? (
        <>
          {habits.data.length > 0 ? (
            <Summary habits={habits.data} goalsAchieved={goals.data?.filter((g) => g.progress.achieved).length} goalsTotal={goals.data?.length} />
          ) : (
            <Welcome onCreate={setCreating} />
          )}

          {habits.data.length > 0
            ? SECTIONS.map((section) => {
                const items = habits.data.filter((habit) => habit.type === section.type);
                return (
                  <section key={section.type} className="section">
                    <div className="section__header">
                      <div>
                        <h2>{section.title}</h2>
                        <p className="section__subtitle">{section.subtitle}</p>
                      </div>
                      <button className="button button--tertiary button--small" type="button" onClick={() => setCreating(section.type)}>
                        <Icon name="plus" size={14} strokeWidth={2.5} /> Add
                      </button>
                    </div>
                    {items.length === 0 ? (
                      <button type="button" className="empty-card" onClick={() => setCreating(section.type)}>
                        <Icon name="plus" size={20} />
                        <span>{section.empty}</span>
                      </button>
                    ) : (
                      <div className="habit-grid">
                        {items.map((habit) => (
                          <HabitCard key={habit.id} habit={habit} />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })
            : null}
        </>
      ) : null}

      {creating !== null ? (
        <Modal title="New habit" onClose={() => setCreating(null)}>
          <NewHabitForm initialType={creating} onDone={() => setCreating(null)} />
        </Modal>
      ) : null}
    </>
  );
}

function Summary({ habits, goalsAchieved, goalsTotal }: { habits: HabitSummary[]; goalsAchieved?: number; goalsTotal?: number }) {
  const build = habits.filter((h) => h.type === 'build');
  const breaking = habits.filter((h) => h.type === 'break');
  const doneToday = build.filter((h) => h.type === 'build' && h.stats.doneToday).length;
  const bestStreak = Math.max(0, ...build.map((h) => (h.type === 'build' ? h.stats.currentStreak : 0)));
  const bestClean = Math.max(0, ...breaking.map((h) => (h.type === 'break' ? h.stats.cleanStreak : 0)));
  const allDone = build.length > 0 && doneToday === build.length;

  return (
    <section className="summary" aria-label="Today's summary">
      <div className="summary__today">
        <ProgressRing value={doneToday} max={build.length} size={92} stroke={9} tone="light" label="Build habits done today">
          <strong>{build.length ? `${doneToday}/${build.length}` : '—'}</strong>
        </ProgressRing>
        <div>
          <p className="summary__kicker">Today</p>
          <p className="summary__headline">
            {build.length === 0
              ? 'Add a habit to build to start a streak.'
              : allDone
                ? 'All done — great work! 🎉'
                : `${build.length - doneToday} ${build.length - doneToday === 1 ? 'habit' : 'habits'} left to check off`}
          </p>
        </div>
      </div>
      <div className="summary__stats">
        <SummaryStat icon="flame" label="Best active streak" value={`${bestStreak}d`} />
        <SummaryStat icon="shield" label="Longest clean run" value={breaking.length ? `${bestClean}d` : '—'} />
        <SummaryStat
          icon="trophy"
          label="Goals achieved"
          value={goalsTotal === undefined ? '…' : goalsTotal === 0 ? '—' : `${goalsAchieved}/${goalsTotal}`}
        />
      </div>
    </section>
  );
}

function SummaryStat({ icon, label, value }: { icon: 'flame' | 'shield' | 'trophy'; label: string; value: string }) {
  return (
    <div className="summary-stat">
      <span className="summary-stat__icon">
        <Icon name={icon} size={18} />
      </span>
      <span className="summary-stat__value">{value}</span>
      <span className="summary-stat__label">{label}</span>
    </div>
  );
}

function Welcome({ onCreate }: { onCreate: (type: HabitType) => void }) {
  return (
    <section className="welcome">
      <span className="welcome__icon">
        <Icon name="sparkle" size={28} />
      </span>
      <h2>Let's shape your first habit</h2>
      <p>Pick something to start doing, or something you want to stop. You can track both.</p>
      <div className="welcome__actions">
        <button className="button button--primary button--lg" type="button" onClick={() => onCreate('build')}>
          <Icon name="flame" size={18} /> Build a habit
        </button>
        <button className="button button--lg" type="button" onClick={() => onCreate('break')}>
          <Icon name="shield" size={18} /> Break a habit
        </button>
      </div>
    </section>
  );
}

function SkeletonDashboard() {
  return (
    <div aria-hidden="true">
      <div className="skeleton skeleton--summary" />
      <div className="habit-grid section">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton skeleton--card" />
        ))}
      </div>
    </div>
  );
}
