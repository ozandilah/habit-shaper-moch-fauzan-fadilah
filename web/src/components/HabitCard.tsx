import { Link } from 'react-router';
import type { HabitSummary } from '../api/types.ts';
import { useSetEntry } from '../hooks/queries.ts';
import { localToday } from '../lib/date.ts';
import { plural } from '../lib/format.ts';

export function HabitCard({ habit }: { habit: HabitSummary }) {
  const setEntry = useSetEntry();
  const toggleToday = (marked: boolean) => setEntry.mutate({ habitId: habit.id, date: localToday(), marked });

  return (
    <article className="card habit-card">
      <div className="habit-card__main">
        <Link to={`/habits/${habit.id}`} className="habit-card__name">
          {habit.name}
        </Link>
        {habit.type === 'build' ? (
          <p className="habit-card__stat">
            <strong>{plural(habit.stats.currentStreak, 'day')}</strong> streak
            <span className="muted"> · best {habit.stats.longestStreak}</span>
          </p>
        ) : (
          <p className="habit-card__stat">
            {habit.stats.relapsedToday ? (
              <strong className="text-danger">Relapsed today</strong>
            ) : (
              <strong>Day {habit.stats.cleanStreak}</strong>
            )}
            <span className="muted"> clean · best {habit.stats.longestCleanStreak}</span>
          </p>
        )}
      </div>

      {habit.type === 'build' ? (
        <button
          type="button"
          className={habit.stats.doneToday ? 'button button--done' : 'button button--primary'}
          onClick={() => toggleToday(!habit.stats.doneToday)}
          disabled={setEntry.isPending}
          aria-pressed={habit.stats.doneToday}
        >
          {habit.stats.doneToday ? '✓ Done today' : 'Mark done today'}
        </button>
      ) : habit.stats.relapsedToday ? (
        <button type="button" className="button" onClick={() => toggleToday(false)} disabled={setEntry.isPending}>
          Undo relapse
        </button>
      ) : (
        <button
          type="button"
          className="button button--danger"
          onClick={() => toggleToday(true)}
          disabled={setEntry.isPending}
        >
          I relapsed today
        </button>
      )}
    </article>
  );
}
