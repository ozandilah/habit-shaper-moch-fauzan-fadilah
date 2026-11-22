import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { HabitDetail } from '../api/types.ts';
import { ErrorMessage, fieldError } from '../components/ErrorMessage.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { GoalForm } from '../components/GoalForm.tsx';
import { useDeleteHabit, useHabit, useSetEntry, useUpdateHabit } from '../hooks/queries.ts';
import { addDaysLabel, monthDay, weekdayShort } from '../lib/date.ts';
import { plural } from '../lib/format.ts';

export function HabitDetailPage() {
  const id = Number(useParams().id);
  const habit = useHabit(id);

  if (habit.isPending) return <p className="muted">Loading habit…</p>;
  if (habit.error || !habit.data) {
    return (
      <>
        <ErrorMessage error={habit.error} />
        <p>
          <Link to="/">← Back to habits</Link>
        </p>
      </>
    );
  }
  return <HabitDetailView habit={habit.data} />;
}

function HabitDetailView({ habit }: { habit: HabitDetail }) {
  const [editing, setEditing] = useState(false);
  const [addingGoal, setAddingGoal] = useState(false);
  const deleteHabit = useDeleteHabit();
  const navigate = useNavigate();

  const handleDelete = () => {
    const goals = habit.goals.length ? ` and its ${plural(habit.goals.length, 'goal')}` : '';
    if (!window.confirm(`Delete "${habit.name}"${goals}? Its whole history will be lost.`)) return;
    deleteHabit.mutate(habit.id, { onSuccess: () => navigate('/', { replace: true }) });
  };

  return (
    <>
      <p className="breadcrumb">
        <Link to="/">← Habits</Link>
      </p>

      {editing ? (
        <EditHabitForm habit={habit} onDone={() => setEditing(false)} />
      ) : (
        <div className="page-header page-header--top">
          <div>
            <h1>{habit.name}</h1>
            <p className="muted detail-subtitle">
              <span className={`badge badge--${habit.type}`}>{habit.type === 'build' ? 'Build' : 'Break'}</span>
              Tracking since {monthDay(habit.startDate)}
              {habit.description ? ` · ${habit.description}` : ''}
            </p>
          </div>
          <div className="actions">
            <button className="button" type="button" onClick={() => setEditing(true)}>
              Edit
            </button>
            <button className="button button--danger" type="button" onClick={handleDelete} disabled={deleteHabit.isPending}>
              Delete
            </button>
          </div>
        </div>
      )}
      <ErrorMessage error={deleteHabit.error} />

      <StatsRow habit={habit} />
      <LastSevenDays habit={habit} />
      {habit.type === 'build' && habit.weekly ? <WeeklyRates weeks={habit.weekly} /> : null}

      <section className="section">
        <div className="section__header">
          <h2>Goals</h2>
          {!addingGoal ? (
            <button className="button button--ghost button--small" type="button" onClick={() => setAddingGoal(true)}>
              + Add goal
            </button>
          ) : null}
        </div>
        {addingGoal ? <GoalForm mode="create" habits={[habit]} onDone={() => setAddingGoal(false)} /> : null}
        {habit.goals.length === 0 && !addingGoal ? <p className="empty">No goals for this habit yet.</p> : null}
        <div className="stack">
          {habit.goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      </section>
    </>
  );
}

function StatsRow({ habit }: { habit: HabitDetail }) {
  const stats =
    habit.type === 'build'
      ? [
          { label: 'Current streak', value: plural(habit.stats.currentStreak, 'day') },
          { label: 'Longest streak', value: plural(habit.stats.longestStreak, 'day') },
          { label: 'This week', value: weekLabel(habit.weekly?.[0]?.rate) },
        ]
      : [
          { label: 'Clean streak', value: habit.stats.relapsedToday ? 'Relapsed today' : `Day ${habit.stats.cleanStreak}` },
          { label: 'Longest clean streak', value: plural(habit.stats.longestCleanStreak, 'day') },
          { label: 'Relapses', value: String(habit.stats.relapseCount) },
        ];

  return (
    <div className="stats">
      {stats.map((stat) => (
        <div key={stat.label} className="card stat">
          <span className="stat__label">{stat.label}</span>
          <span className="stat__value">{stat.value}</span>
        </div>
      ))}
    </div>
  );
}

const weekLabel = (rate: number | null | undefined) => (rate === null || rate === undefined ? '—' : `${rate}%`);

function LastSevenDays({ habit }: { habit: HabitDetail }) {
  const setEntry = useSetEntry();
  const isBuild = habit.type === 'build';

  return (
    <section className="section">
      <h2>Last 7 days</h2>
      <p className="muted hint">
        {isBuild ? 'Tap a day to mark it done or undo it.' : 'Tap a day to log a relapse or remove one logged by mistake.'}
      </p>
      <div className="days">
        {habit.last7.map((day, index) => {
          const isToday = index === habit.last7.length - 1;
          const state = !day.editable ? 'inactive' : day.marked ? (isBuild ? 'done' : 'relapsed') : isBuild ? 'open' : 'clean';
          const label = { inactive: 'Before start', done: 'Done', relapsed: 'Relapsed', open: isToday ? 'Pending' : 'Missed', clean: 'Clean' }[state];
          return (
            <button
              key={day.date}
              type="button"
              className={`day day--${state}`}
              disabled={!day.editable || setEntry.isPending}
              aria-pressed={day.marked}
              aria-label={`${monthDay(day.date)}: ${label}`}
              onClick={() => setEntry.mutate({ habitId: habit.id, date: day.date, marked: !day.marked })}
            >
              <span className="day__weekday">{isToday ? 'Today' : weekdayShort(day.date)}</span>
              <span className="day__date">{monthDay(day.date)}</span>
              <span className="day__state">{label}</span>
            </button>
          );
        })}
      </div>
      <ErrorMessage error={setEntry.error} />
    </section>
  );
}

function WeeklyRates({ weeks }: { weeks: NonNullable<HabitDetail['weekly']> }) {
  return (
    <section className="section">
      <h2>Weekly completion</h2>
      <div className="card weeks">
        {weeks.map((week, index) => (
          <div key={week.weekStart} className="week">
            <span className="week__range">
              {index === 0 ? 'This week' : `${monthDay(week.weekStart)} – ${addDaysLabel(week.weekStart, 6)}`}
            </span>
            <div className="progress progress--thin" aria-hidden="true">
              <div className="progress__bar" style={{ width: `${week.rate ?? 0}%` }} />
            </div>
            <span className="week__numbers">
              {week.eligibleDays === 0 ? (
                <span className="muted">—</span>
              ) : (
                <>
                  {week.doneDays}/{week.eligibleDays} done · {week.missedDays} missed ({week.rate}%)
                </>
              )}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function EditHabitForm({ habit, onDone }: { habit: HabitDetail; onDone: () => void }) {
  const [name, setName] = useState(habit.name);
  const [description, setDescription] = useState(habit.description ?? '');
  const updateHabit = useUpdateHabit(habit.id);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    updateHabit.mutate({ name, description: description || null }, { onSuccess: onDone });
  };

  const nameError = fieldError(updateHabit.error, 'name');

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>Edit habit</h2>
      {updateHabit.error && !nameError ? <ErrorMessage error={updateHabit.error} /> : null}
      <label className="field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-invalid={Boolean(nameError)} />
        {nameError ? <small className="field__error">{nameError}</small> : null}
      </label>
      <label className="field">
        <span>
          Description <span className="muted">(optional)</span>
        </span>
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
      </label>
      <p className="muted hint">The habit type can't be changed after it is created.</p>
      <div className="actions">
        <button className="button button--primary" type="submit" disabled={updateHabit.isPending}>
          {updateHabit.isPending ? 'Saving…' : 'Save'}
        </button>
        <button className="button button--ghost" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
