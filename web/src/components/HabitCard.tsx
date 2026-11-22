import { Link } from 'react-router';
import type { HabitSummary } from '../api/types.ts';
import { useSetEntry } from '../hooks/queries.ts';
import { localToday } from '../lib/date.ts';
import { plural } from '../lib/format.ts';
import { HabitIcon } from './HabitIcon.tsx';
import { Icon } from './Icon.tsx';
import { WeekDots } from './WeekDots.tsx';

export function HabitCard({ habit }: { habit: HabitSummary }) {
  const setEntry = useSetEntry();
  const toggleToday = (marked: boolean) => setEntry.mutate({ habitId: habit.id, date: localToday(), marked });
  const busy = setEntry.isPending;

  return (
    <article className={`habit-card habit-card--${habit.type}`}>
      <div className="habit-card__top">
        <HabitIcon type={habit.type} />
        <div className="habit-card__title">
          <Link to={`/habits/${habit.id}`} className="habit-card__name stretched-link">
            {habit.name}
          </Link>
          {habit.type === 'build' ? (
            <p className="habit-card__stat">
              <span className={habit.stats.currentStreak > 0 ? 'streak streak--active' : 'streak'}>
                <Icon name="flame" size={14} />
                {plural(habit.stats.currentStreak, 'day')}
              </span>
              <span className="habit-card__best">Best {habit.stats.longestStreak}</span>
            </p>
          ) : (
            <p className="habit-card__stat">
              {habit.stats.relapsedToday ? (
                <span className="streak streak--relapsed">Relapsed today</span>
              ) : (
                <span className="streak streak--clean">
                  <Icon name="shield" size={14} />
                  Day {habit.stats.cleanStreak} clean
                </span>
              )}
              <span className="habit-card__best">Best {habit.stats.longestCleanStreak}</span>
            </p>
          )}
        </div>

        {habit.type === 'build' ? (
          <button
            type="button"
            className={habit.stats.doneToday ? 'check-button is-done' : 'check-button'}
            onClick={() => toggleToday(!habit.stats.doneToday)}
            disabled={busy}
            aria-pressed={habit.stats.doneToday}
            aria-label={habit.stats.doneToday ? `Undo: ${habit.name} done today` : `Mark ${habit.name} done today`}
            title={habit.stats.doneToday ? 'Done today — tap to undo' : 'Mark done today'}
          >
            <Icon name="check" size={22} strokeWidth={2.6} />
          </button>
        ) : null}
      </div>

      <div className="habit-card__bottom">
        <WeekDots days={habit.last7} type={habit.type} />
        {habit.type === 'break' ? (
          habit.stats.relapsedToday ? (
            <button type="button" className="button button--small button--soft" onClick={() => toggleToday(false)} disabled={busy}>
              <Icon name="undo" size={14} /> Undo
            </button>
          ) : (
            <button type="button" className="button button--small button--danger-soft" onClick={() => toggleToday(true)} disabled={busy}>
              I slipped today
            </button>
          )
        ) : (
          <span className={habit.stats.doneToday ? 'today-status today-status--done' : 'today-status'}>
            {habit.stats.doneToday ? 'Done today' : 'Not done yet'}
          </span>
        )}
      </div>
    </article>
  );
}
