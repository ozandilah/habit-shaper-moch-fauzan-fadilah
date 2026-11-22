import { Link } from 'react-router';
import type { HabitSummary } from '../api/types.ts';
import { useSetEntry } from '../hooks/queries.ts';
import { localToday } from '../lib/date.ts';
import { plural } from '../lib/format.ts';
import { HabitIcon } from './HabitIcon.tsx';
import { Icon } from './Icon.tsx';
import { WeekDots } from './WeekDots.tsx';

/**
 * Same layout for both habit types: icon, name + streak, today's action on the top row;
 * the 7-day strip and today's status on the bottom row.
 */
export function HabitCard({ habit }: { habit: HabitSummary }) {
  const setEntry = useSetEntry();
  const toggleToday = (marked: boolean) => setEntry.mutate({ habitId: habit.id, date: localToday(), marked });
  const busy = setEntry.isPending;

  const markedToday = habit.type === 'build' ? habit.stats.doneToday : habit.stats.relapsedToday;
  const status =
    habit.type === 'build'
      ? { text: markedToday ? 'Done today' : 'Not done yet', tone: markedToday ? 'good' : 'idle' }
      : { text: markedToday ? 'Slipped today' : 'Clean today', tone: markedToday ? 'bad' : 'good' };

  return (
    <article className={`habit-card habit-card--${habit.type}`}>
      <div className="habit-card__top">
        <HabitIcon type={habit.type} />
        <div className="habit-card__title">
          <Link to={`/habits/${habit.id}`} className="habit-card__name stretched-link">
            {habit.name}
          </Link>
          <p className="habit-card__stat">
            {habit.type === 'build' ? (
              <span className={habit.stats.currentStreak > 0 ? 'streak streak--active' : 'streak'}>
                <Icon name="flame" size={14} />
                {plural(habit.stats.currentStreak, 'day')}
              </span>
            ) : (
              <span className={habit.stats.relapsedToday ? 'streak' : 'streak streak--clean'}>
                <Icon name="shield" size={14} />
                Day {habit.stats.cleanStreak}
              </span>
            )}
            <span className="habit-card__best">
              Best {habit.type === 'build' ? habit.stats.longestStreak : habit.stats.longestCleanStreak}
            </span>
          </p>
        </div>

        {habit.type === 'build' ? (
          <button
            type="button"
            className={markedToday ? 'check-button is-done' : 'check-button'}
            onClick={() => toggleToday(!markedToday)}
            disabled={busy}
            aria-pressed={markedToday}
            aria-label={markedToday ? `Undo: ${habit.name} done today` : `Mark ${habit.name} done today`}
            title={markedToday ? 'Done today — tap to undo' : 'Mark done today'}
          >
            <Icon name="check" size={20} strokeWidth={2.6} />
          </button>
        ) : (
          <button
            type="button"
            className="button button--small habit-card__action"
            onClick={() => toggleToday(!markedToday)}
            disabled={busy}
            aria-pressed={markedToday}
          >
            <Icon name={markedToday ? 'undo' : 'close'} size={14} />
            {markedToday ? 'Undo' : 'Log slip'}
          </button>
        )}
      </div>

      <div className="habit-card__bottom">
        <WeekDots days={habit.last7} type={habit.type} />
        <span className={`today-status today-status--${status.tone}`}>{status.text}</span>
      </div>
    </article>
  );
}
