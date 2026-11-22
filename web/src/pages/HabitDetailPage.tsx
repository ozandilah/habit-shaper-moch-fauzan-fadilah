import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { HabitDetail, WeekRate } from '../api/types.ts';
import { ErrorMessage, fieldError } from '../components/ErrorMessage.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { GoalForm } from '../components/GoalForm.tsx';
import { HabitIcon } from '../components/HabitIcon.tsx';
import { Icon, type IconName } from '../components/Icon.tsx';
import { Modal } from '../components/Modal.tsx';
import { DAY_STATE_LABEL, dayState } from '../components/WeekDots.tsx';
import { useDeleteHabit, useHabit, useSetEntry, useUpdateHabit } from '../hooks/queries.ts';
import { addDaysLabel, monthDay, weekdayShort } from '../lib/date.ts';
import { plural } from '../lib/format.ts';

export function HabitDetailPage() {
  const id = Number(useParams().id);
  const habit = useHabit(id);

  if (habit.isPending) {
    return (
      <div aria-hidden="true">
        <div className="skeleton skeleton--hero" />
        <div className="skeleton skeleton--summary" />
      </div>
    );
  }
  if (habit.error || !habit.data) {
    return (
      <>
        <BackLink />
        <ErrorMessage error={habit.error} />
      </>
    );
  }
  return <HabitDetailView habit={habit.data} />;
}

function BackLink() {
  return (
    <Link to="/" className="back-link">
      <Icon name="arrowLeft" size={16} /> All habits
    </Link>
  );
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
      <BackLink />

      <header className={`hero hero--${habit.type}`}>
        <HabitIcon type={habit.type} size="lg" />
        <div className="hero__text">
          <span className={`chip chip--${habit.type}`}>{habit.type === 'build' ? 'Building' : 'Breaking'}</span>
          <h1>{habit.name}</h1>
          <p className="hero__meta">
            <Icon name="calendar" size={14} /> Since {monthDay(habit.startDate)}
            {habit.description ? <span className="hero__description"> · {habit.description}</span> : null}
          </p>
        </div>
        <div className="hero__actions">
          <button className="button button--small" type="button" onClick={() => setEditing(true)}>
            <Icon name="edit" size={14} /> Edit
          </button>
          <button
            className="icon-button icon-button--danger"
            type="button"
            onClick={handleDelete}
            disabled={deleteHabit.isPending}
            aria-label={`Delete ${habit.name}`}
            title="Delete habit"
          >
            <Icon name="trash" size={17} />
          </button>
        </div>
      </header>
      <ErrorMessage error={deleteHabit.error} />

      <StatTiles habit={habit} />
      <LastSevenDays habit={habit} />
      {habit.type === 'build' && habit.weekly ? <WeeklyChart weeks={habit.weekly} /> : null}

      <section className="section">
        <div className="section__header">
          <div>
            <h2>Goals</h2>
            <p className="section__subtitle">Give this habit a finish line.</p>
          </div>
          <button className="button button--tertiary button--small" type="button" onClick={() => setAddingGoal(true)}>
            <Icon name="plus" size={14} strokeWidth={2.5} /> Add goal
          </button>
        </div>
        {habit.goals.length === 0 ? (
          <button type="button" className="empty-card" onClick={() => setAddingGoal(true)}>
            <Icon name="target" size={20} />
            <span>No goals yet — try “{habit.type === 'build' ? '30 days in a row' : '30 days clean'}”.</span>
          </button>
        ) : (
          <div className="goal-grid">
            {habit.goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </div>
        )}
      </section>

      {editing ? (
        <Modal title="Edit habit" onClose={() => setEditing(false)}>
          <EditHabitForm habit={habit} onDone={() => setEditing(false)} />
        </Modal>
      ) : null}
      {addingGoal ? (
        <Modal title="New goal" onClose={() => setAddingGoal(false)}>
          <GoalForm mode="create" habits={[habit]} onDone={() => setAddingGoal(false)} />
        </Modal>
      ) : null}
    </>
  );
}

function StatTiles({ habit }: { habit: HabitDetail }) {
  const tiles: { icon: IconName; label: string; value: string; accent?: boolean }[] =
    habit.type === 'build'
      ? [
          { icon: 'flame', label: 'Current streak', value: plural(habit.stats.currentStreak, 'day'), accent: true },
          { icon: 'trophy', label: 'Longest streak', value: plural(habit.stats.longestStreak, 'day') },
          { icon: 'chart', label: 'This week', value: formatRate(habit.weekly?.[0]?.rate) },
        ]
      : [
          {
            icon: 'shield',
            label: 'Clean streak',
            value: habit.stats.relapsedToday ? 'Relapsed today' : `Day ${habit.stats.cleanStreak}`,
            accent: true,
          },
          { icon: 'trophy', label: 'Longest clean run', value: plural(habit.stats.longestCleanStreak, 'day') },
          { icon: 'undo', label: 'Relapses', value: String(habit.stats.relapseCount) },
        ];

  return (
    <div className="stat-tiles">
      {tiles.map((tile) => (
        <div key={tile.label} className={tile.accent ? `stat-tile stat-tile--accent stat-tile--${habit.type}` : 'stat-tile'}>
          <span className="stat-tile__icon">
            <Icon name={tile.icon} size={18} />
          </span>
          <span className="stat-tile__label">{tile.label}</span>
          <span className="stat-tile__value">{tile.value}</span>
        </div>
      ))}
    </div>
  );
}

const formatRate = (rate: number | null | undefined) => (rate === null || rate === undefined ? '—' : `${rate}%`);

function LastSevenDays({ habit }: { habit: HabitDetail }) {
  const setEntry = useSetEntry();
  const isBuild = habit.type === 'build';

  return (
    <section className="section">
      <div className="section__header">
        <div>
          <h2>Last 7 days</h2>
          <p className="section__subtitle">
            {isBuild ? 'Tap a day to mark it done — or undo it.' : 'Tap a day to log a slip — or remove one logged by mistake.'}
          </p>
        </div>
      </div>
      <div className="day-strip">
        {habit.last7.map((day, index) => {
          const isToday = index === habit.last7.length - 1;
          const state = dayState(day, habit.type, isToday);
          return (
            <button
              key={day.date}
              type="button"
              className={`day-tile day-tile--${state}${isToday ? ' is-today' : ''}`}
              disabled={!day.editable || setEntry.isPending}
              aria-pressed={day.marked}
              aria-label={`${monthDay(day.date)}: ${DAY_STATE_LABEL[state]}`}
              onClick={() => setEntry.mutate({ habitId: habit.id, date: day.date, marked: !day.marked })}
            >
              <span className="day-tile__weekday">{isToday ? 'Today' : weekdayShort(day.date)}</span>
              <span className="day-tile__mark" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size={18} strokeWidth={2.8} /> : null}
                {state === 'relapsed' ? <Icon name="close" size={16} strokeWidth={2.8} /> : null}
                {state === 'clean' ? <Icon name="shield" size={15} /> : null}
              </span>
              <span className="day-tile__date">{monthDay(day.date)}</span>
            </button>
          );
        })}
      </div>
      <ErrorMessage error={setEntry.error} />
    </section>
  );
}

function WeeklyChart({ weeks }: { weeks: WeekRate[] }) {
  const ordered = [...weeks].reverse(); // oldest → newest, left → right

  return (
    <section className="section">
      <div className="section__header">
        <div>
          <h2>Weekly completion</h2>
          <p className="section__subtitle">Monday to Sunday. Today counts once it's done.</p>
        </div>
      </div>
      <div className="card week-chart">
        {ordered.map((week, index) => {
          const isCurrent = index === ordered.length - 1;
          return (
            <div key={week.weekStart} className={isCurrent ? 'week-bar is-current' : 'week-bar'}>
              <span className="week-bar__rate">{formatRate(week.rate)}</span>
              <div className="week-bar__track" aria-hidden="true">
                <div className="week-bar__fill" style={{ height: `${week.rate ?? 0}%` }} />
              </div>
              <span className="week-bar__label">{isCurrent ? 'This week' : `${monthDay(week.weekStart)} – ${addDaysLabel(week.weekStart, 6)}`}</span>
              <span className="week-bar__numbers">
                {week.eligibleDays === 0 ? 'Not started' : `${week.doneDays} done · ${week.missedDays} missed`}
              </span>
            </div>
          );
        })}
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
    <form className="form" onSubmit={handleSubmit} noValidate>
      {updateHabit.error && !nameError ? <ErrorMessage error={updateHabit.error} /> : null}
      <label className="field">
        <span className="field__label">Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-invalid={Boolean(nameError)} autoFocus />
        {nameError ? <small className="field__error">{nameError}</small> : null}
      </label>
      <label className="field">
        <span className="field__label">
          Description <span className="field__optional">optional</span>
        </span>
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
      </label>
      <p className="field__hint">The habit type and start date can't be changed after it is created.</p>
      <div className="form__actions">
        <button className="button" type="button" onClick={onDone}>
          Cancel
        </button>
        <button className="button button--primary" type="submit" disabled={updateHabit.isPending}>
          {updateHabit.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
