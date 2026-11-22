import { useState } from 'react';
import type { HabitType } from '../api/types.ts';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { HabitCard } from '../components/HabitCard.tsx';
import { NewHabitForm } from '../components/NewHabitForm.tsx';
import { useHabits } from '../hooks/queries.ts';

const SECTIONS: { type: HabitType; title: string; empty: string }[] = [
  { type: 'build', title: 'Build', empty: 'No habits to build yet — meditate, exercise, read…' },
  { type: 'break', title: 'Break', empty: 'No habits to break yet — smoking, junk food, doomscrolling…' },
];

export function DashboardPage() {
  const habits = useHabits();
  const [creating, setCreating] = useState<HabitType | null>(null);

  return (
    <>
      <div className="page-header">
        <h1>Habits</h1>
        {creating === null ? (
          <button className="button button--primary" type="button" onClick={() => setCreating('build')}>
            New habit
          </button>
        ) : null}
      </div>

      {creating !== null ? <NewHabitForm initialType={creating} onDone={() => setCreating(null)} /> : null}

      {habits.isPending ? <p className="muted">Loading habits…</p> : null}
      <ErrorMessage error={habits.error} />

      {habits.data
        ? SECTIONS.map((section) => {
            const items = habits.data.filter((habit) => habit.type === section.type);
            return (
              <section key={section.type} className="section">
                <div className="section__header">
                  <h2>{section.title}</h2>
                  <button className="button button--ghost button--small" type="button" onClick={() => setCreating(section.type)}>
                    + Add
                  </button>
                </div>
                {items.length === 0 ? (
                  <p className="empty">{section.empty}</p>
                ) : (
                  <div className="stack">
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
  );
}
