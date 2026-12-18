import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { HabitDetail, WeekRate } from '../api/types.ts';
import { ErrorMessage, useFieldError } from '../components/ErrorMessage.tsx';
import { GoalCard } from '../components/GoalCard.tsx';
import { GoalForm } from '../components/GoalForm.tsx';
import { HabitIcon } from '../components/HabitIcon.tsx';
import { Icon, type IconName } from '../components/Icon.tsx';
import { Modal } from '../components/Modal.tsx';
import { ScheduleDaysPicker } from '../components/ScheduleDaysPicker.tsx';
import { useScheduleLabel } from '../hooks/useScheduleLabel.ts';
import { dayState, dayStateKey } from '../components/WeekDots.tsx';
import { useDeleteHabit, useHabit, useSetEntry, useUpdateHabit } from '../hooks/queries.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { addDays, monthDay, shortDate, weekdayShort, type IsoDate } from '../lib/date.ts';

export function HabitDetailPage() {
  const id = Number(useParams().id);
  const habit = useHabit(id);

  if (habit.isPending) {
    return (
      <div aria-hidden="true">
        <div className="skeleton skeleton--hero" />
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
  const { t } = useI18n();
  return (
    <Link to="/" className="back-link">
      <Icon name="arrowLeft" size={16} /> {t('detail.back')}
    </Link>
  );
}

function HabitDetailView({ habit }: { habit: HabitDetail }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [addingGoal, setAddingGoal] = useState(false);
  const deleteHabit = useDeleteHabit();
  const navigate = useNavigate();

  const handleDelete = () => {
    const message = habit.goals.length
      ? t('detail.deleteConfirmGoals', { name: habit.name, count: habit.goals.length })
      : t('detail.deleteConfirm', { name: habit.name });
    if (!window.confirm(message)) return;
    deleteHabit.mutate(habit.id, { onSuccess: () => navigate('/', { replace: true }) });
  };

  return (
    <>
      <BackLink />

      <Overview habit={habit} onEdit={() => setEditing(true)} onDelete={handleDelete} deleting={deleteHabit.isPending} />
      <ErrorMessage error={deleteHabit.error} />

      <LastSevenDays habit={habit} />
      {habit.type === 'build' && habit.weekly ? <WeeklyChart weeks={habit.weekly} /> : null}
      <NotesSection habit={habit} index={habit.type === 'build' ? '03' : '02'} />

      <section className="section">
        <div className="section__header">
          <div>
            <p className="section__index">
              <b>{habit.type === 'build' ? '04' : '03'}</b>
            </p>
            <h2>{t('detail.goalsTitle')}</h2>
            <p className="section__subtitle">{t('detail.goalsSubtitle')}</p>
          </div>
          <button className="button button--tertiary button--small" type="button" onClick={() => setAddingGoal(true)}>
            <Icon name="plus" size={14} strokeWidth={2.5} /> {t('detail.addGoal')}
          </button>
        </div>
        {habit.goals.length === 0 ? (
          <button type="button" className="empty-card" onClick={() => setAddingGoal(true)}>
            <Icon name="target" size={20} />
            <span>{t(habit.type === 'build' ? 'detail.goalsEmptyBuild' : 'detail.goalsEmptyBreak')}</span>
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
        <Modal title={t('habitForm.editTitle')} onClose={() => setEditing(false)}>
          <EditHabitForm habit={habit} onDone={() => setEditing(false)} />
        </Modal>
      ) : null}
      {addingGoal ? (
        <Modal title={t('goalForm.newTitle')} onClose={() => setAddingGoal(false)}>
          <GoalForm mode="create" habits={[habit]} onDone={() => setAddingGoal(false)} />
        </Modal>
      ) : null}
    </>
  );
}

const formatRate = (rate: number | null | undefined) => (rate === null || rate === undefined ? '—' : `${rate}%`);

/** One card: identity + actions on top, the three key numbers below, separated by dividers. */
function Overview({
  habit,
  onEdit,
  onDelete,
  deleting,
}: {
  habit: HabitDetail;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  const { t, locale } = useI18n();
  const scheduleLabel = useScheduleLabel(habit.scheduleDays);
  const stats: { icon: IconName; label: string; value: string; highlight?: boolean }[] =
    habit.type === 'build'
      ? [
          { icon: 'flame', label: t('detail.currentStreak'), value: t('common.days', { count: habit.stats.currentStreak }), highlight: true },
          { icon: 'trophy', label: t('detail.longestStreak'), value: t('common.days', { count: habit.stats.longestStreak }) },
          { icon: 'chart', label: t('detail.thisWeek'), value: formatRate(habit.weekly?.[0]?.rate) },
        ]
      : [
          {
            icon: 'shield',
            label: t('detail.cleanStreak'),
            value: habit.stats.relapsedToday ? t('detail.relapsedToday') : t('habit.dayN', { count: habit.stats.cleanStreak }),
            highlight: true,
          },
          { icon: 'trophy', label: t('detail.longestClean'), value: t('common.days', { count: habit.stats.longestCleanStreak }) },
          { icon: 'undo', label: t('detail.relapses'), value: String(habit.stats.relapseCount) },
        ];

  return (
    <section className={`overview overview--${habit.type}`}>
      <div className="overview__head">
        <HabitIcon type={habit.type} size="lg" />
        <div className="overview__identity">
          <div className="overview__chips">
            <span className={`chip chip--${habit.type}`}>{t(habit.type === 'build' ? 'detail.building' : 'detail.breaking')}</span>
            <span className="overview__since">
              <Icon name="calendar" size={13} /> {t('detail.since', { date: monthDay(habit.startDate, locale) })}
            </span>
            {scheduleLabel ? <span className="overview__since">{t('schedule.on', { days: scheduleLabel })}</span> : null}
          </div>
          <h1>{habit.name}</h1>
          {habit.description ? <p className="overview__description">{habit.description}</p> : null}
        </div>
        <div className="overview__actions">
          <button className="button" type="button" onClick={onEdit}>
            <Icon name="edit" size={15} /> {t('common.edit')}
          </button>
          <button
            className="button button--danger"
            type="button"
            onClick={onDelete}
            disabled={deleting}
            aria-label={t('detail.deleteNamed', { name: habit.name })}
          >
            <Icon name="trash" size={15} /> {t('common.delete')}
          </button>
        </div>
      </div>
      <dl className="overview__stats">
        {stats.map((stat) => (
          <div key={stat.label} className={stat.highlight ? 'overview__stat is-highlight' : 'overview__stat'}>
            <dt>
              <Icon name={stat.icon} size={15} /> {stat.label}
            </dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function LastSevenDays({ habit }: { habit: HabitDetail }) {
  const { t, locale } = useI18n();
  const setEntry = useSetEntry();
  const isBuild = habit.type === 'build';

  return (
    <section className="section">
      <div className="section__header">
        <div>
          <p className="section__index">
            <b>01</b>
          </p>
          <h2>{t('day.last7')}</h2>
          <p className="section__subtitle">{t(isBuild ? 'detail.last7HintBuild' : 'detail.last7HintBreak')}</p>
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
              aria-label={`${monthDay(day.date, locale)}: ${t(dayStateKey(state))}`}
              onClick={() => setEntry.mutate({ habitId: habit.id, date: day.date, marked: !day.marked })}
            >
              <span className="day-tile__weekday">
                {isToday ? (
                  <>
                    <span className="day-tile__today-long">{t('common.today')}</span>
                    <span className="day-tile__today-short">{weekdayShort(day.date, locale)}</span>
                  </>
                ) : (
                  weekdayShort(day.date, locale)
                )}
              </span>
              <span className="day-tile__mark" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size={18} strokeWidth={2.8} /> : null}
                {state === 'relapsed' ? <Icon name="close" size={16} strokeWidth={2.8} /> : null}
                {state === 'clean' ? <Icon name="shield" size={15} /> : null}
              </span>
              <span className="day-tile__date">{monthDay(day.date, locale)}</span>
            </button>
          );
        })}
      </div>
      <ErrorMessage error={setEntry.error} />
    </section>
  );
}

/**
 * FR-NOTE-1 / FR-NOTE-2: write a note for a day in the edit window (e.g. a practice-test score)
 * and read every note so far. For a build habit, saving a note also marks the day done; for a
 * break habit only days with a logged slip can carry a note.
 */
function NotesSection({ habit, index }: { habit: HabitDetail; index: string }) {
  const { t, locale } = useI18n();
  const isBuild = habit.type === 'build';
  const days = habit.last7.filter((day) => day.editable && (isBuild || day.marked)).reverse(); // newest first
  const [date, setDate] = useState<IsoDate | undefined>(days[0]?.date);
  const selected = days.find((day) => day.date === date) ?? days[0];
  const [draft, setDraft] = useState<{ date: IsoDate | undefined; text: string }>({ date: selected?.date, text: selected?.note ?? '' });
  const setEntry = useSetEntry();

  // Switching days loads that day's saved note into the editor.
  const text = draft.date === selected?.date ? draft.text : (selected?.note ?? '');
  const setText = (value: string) => setDraft({ date: selected?.date, text: value });
  const chooseDay = (value: IsoDate) => {
    setDate(value);
    setDraft({ date: value, text: days.find((day) => day.date === value)?.note ?? '' });
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setEntry.mutate({ habitId: habit.id, date: selected.date, marked: true, note: text.trim() || null });
  };

  const unchanged = (text.trim() || null) === (selected?.note ?? null) && (selected?.marked ?? false);

  return (
    <section className="section">
      <div className="section__header">
        <div>
          <p className="section__index">
            <b>{index}</b>
          </p>
          <h2>{t('notes.title')}</h2>
          <p className="section__subtitle">{t(isBuild ? 'notes.subtitleBuild' : 'notes.subtitleBreak')}</p>
        </div>
      </div>

      <div className="card notes">
        {selected ? (
          <form className="form notes__form" onSubmit={save} noValidate>
            <label className="field">
              <span className="field__label">{t('notes.day')}</span>
              <select value={selected.date} onChange={(e) => chooseDay(e.target.value)}>
                {days.map((day) => (
                  <option key={day.date} value={day.date}>
                    {shortDate(day.date, locale)}
                    {day.marked ? ` · ${t(isBuild ? 'day.done' : 'day.relapsed')}` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field__label">{t('notes.note')}</span>
              <textarea
                rows={2}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={500}
                placeholder={t(isBuild ? 'notes.placeholderBuild' : 'notes.placeholderBreak')}
              />
              {isBuild && !selected.marked ? <small className="field__hint">{t('notes.marksDone')}</small> : null}
            </label>
            <div className="form__actions">
              <button className="button button--primary" type="submit" disabled={setEntry.isPending || unchanged}>
                {setEntry.isPending ? t('common.saving') : t('notes.save')}
              </button>
            </div>
            <ErrorMessage error={setEntry.error} />
          </form>
        ) : (
          <p className="notes__empty">{t('notes.noDayBreak')}</p>
        )}

        {habit.notes.length > 0 ? (
          <ol className="notes__list" aria-label={t('notes.history')}>
            {habit.notes.map((entry) => (
              <li key={entry.date} className="notes__item">
                <span className="notes__date">{shortDate(entry.date, locale)}</span>
                <span className="notes__text">{entry.note}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="notes__empty">{t('notes.empty')}</p>
        )}
      </div>
    </section>
  );
}

function WeeklyChart({ weeks }: { weeks: WeekRate[] }) {
  const { t, locale } = useI18n();
  const ordered = [...weeks].reverse(); // oldest → newest, left → right

  return (
    <section className="section">
      <div className="section__header">
        <div>
          <p className="section__index">
            <b>02</b>
          </p>
          <h2>{t('detail.weeklyTitle')}</h2>
          <p className="section__subtitle">{t('detail.weeklySubtitle')}</p>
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
              <span className="week-bar__label">
                {isCurrent
                  ? t('detail.thisWeek')
                  : `${monthDay(week.weekStart, locale)} – ${monthDay(addDays(week.weekStart, 6), locale)}`}
              </span>
              <span className="week-bar__numbers">
                {week.eligibleDays === 0
                  ? t('detail.weeklyNotStarted')
                  : t('detail.weeklyNumbers', { done: week.doneDays, missed: week.missedDays })}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EditHabitForm({ habit, onDone }: { habit: HabitDetail; onDone: () => void }) {
  const { t } = useI18n();
  const [name, setName] = useState(habit.name);
  const [description, setDescription] = useState(habit.description ?? '');
  const [scheduleDays, setScheduleDays] = useState(habit.scheduleDays);
  const updateHabit = useUpdateHabit(habit.id);
  const fieldError = useFieldError(updateHabit.error);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    updateHabit.mutate(
      { name, description: description || null, ...(habit.type === 'build' && { scheduleDays }) },
      { onSuccess: onDone },
    );
  };

  const nameError = fieldError('name');

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {updateHabit.error && !nameError ? <ErrorMessage error={updateHabit.error} /> : null}
      <label className="field">
        <span className="field__label">{t('habitForm.name')}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-invalid={Boolean(nameError)} autoFocus />
        {nameError ? <small className="field__error">{nameError}</small> : null}
      </label>
      <label className="field">
        <span className="field__label">
          {t('habitForm.description')} <span className="field__optional">{t('common.optional')}</span>
        </span>
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
      </label>
      {habit.type === 'build' ? <ScheduleDaysPicker value={scheduleDays} onChange={setScheduleDays} /> : null}
      <p className="field__hint">{t('habitForm.immutable')}</p>
      <div className="form__actions">
        <button className="button" type="button" onClick={onDone}>
          {t('common.cancel')}
        </button>
        <button className="button button--primary" type="submit" disabled={updateHabit.isPending}>
          {updateHabit.isPending ? t('common.saving') : t('habitForm.save')}
        </button>
      </div>
    </form>
  );
}
