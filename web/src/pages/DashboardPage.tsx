import { useState } from 'react';
import type { HabitSummary, HabitType } from '../api/types.ts';
import { AccentLast } from '../components/AccentLast.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { HabitCard } from '../components/HabitCard.tsx';
import { Icon, type IconName } from '../components/Icon.tsx';
import { Modal } from '../components/Modal.tsx';
import { NewHabitForm } from '../components/NewHabitForm.tsx';
import { ProgressRing } from '../components/ProgressRing.tsx';
import { useGoals, useHabits } from '../hooks/queries.ts';
import type { MessageKey } from '../i18n/en.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { localToday, longDate } from '../lib/date.ts';

const SECTIONS: { type: HabitType; label: MessageKey; title: MessageKey; subtitle: MessageKey; empty: MessageKey }[] = [
  { type: 'build', label: 'detail.building', title: 'dashboard.buildTitle', subtitle: 'dashboard.buildSubtitle', empty: 'dashboard.buildEmpty' },
  { type: 'break', label: 'detail.breaking', title: 'dashboard.breakTitle', subtitle: 'dashboard.breakSubtitle', empty: 'dashboard.breakEmpty' },
];

function greetingKey(now = new Date()): MessageKey {
  const hour = now.getHours();
  if (hour < 5) return 'dashboard.greetingNight';
  if (hour < 11) return 'dashboard.greetingMorning';
  if (hour < 18) return 'dashboard.greetingAfternoon';
  return 'dashboard.greetingEvening';
}

export function DashboardPage() {
  const { t, locale } = useI18n();
  const habits = useHabits();
  const goals = useGoals();
  const [creating, setCreating] = useState<HabitType | null>(null);

  return (
    <>
      <div className="page-header">
        <div>
          <p className="eyebrow">{longDate(localToday(), locale)}</p>
          <h1>
            <AccentLast text={t(greetingKey())} />
          </h1>
        </div>
        <button className="button button--primary" type="button" onClick={() => setCreating('build')}>
          <Icon name="plus" size={16} strokeWidth={2.5} /> {t('dashboard.newHabit')}
        </button>
      </div>

      {habits.isPending ? <SkeletonDashboard /> : null}
      <ErrorMessage error={habits.error} />

      {habits.data ? (
        habits.data.length === 0 ? (
          <Welcome onCreate={setCreating} />
        ) : (
          <>
            <Summary
              habits={habits.data}
              goalsAchieved={goals.data?.filter((g) => g.progress.achieved).length}
              goalsTotal={goals.data?.length}
            />
            {SECTIONS.map((section, index) => {
              const items = habits.data.filter((habit) => habit.type === section.type);
              return (
                <section key={section.type} className="section">
                  <div className="section__header">
                    <div>
                      <p className="section__index">
                        <b>{String(index + 1).padStart(2, '0')}</b> {t(section.label)}
                      </p>
                      <h2>{t(section.title)}</h2>
                      <p className="section__subtitle">{t(section.subtitle)}</p>
                    </div>
                    <button className="button button--tertiary button--small" type="button" onClick={() => setCreating(section.type)}>
                      <Icon name="plus" size={14} strokeWidth={2.5} /> {t('common.add')}
                    </button>
                  </div>
                  {items.length === 0 ? (
                    <button type="button" className="empty-card" onClick={() => setCreating(section.type)}>
                      <Icon name="plus" size={20} />
                      <span>{t(section.empty)}</span>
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
            })}
          </>
        )
      ) : null}

      {creating !== null ? (
        <Modal title={t('habitForm.newTitle')} onClose={() => setCreating(null)}>
          <NewHabitForm initialType={creating} onDone={() => setCreating(null)} />
        </Modal>
      ) : null}
    </>
  );
}

function Summary({ habits, goalsAchieved, goalsTotal }: { habits: HabitSummary[]; goalsAchieved?: number; goalsTotal?: number }) {
  const { t } = useI18n();
  const build = habits.filter((h) => h.type === 'build');
  const breaking = habits.filter((h) => h.type === 'break');
  // Today's ring counts habits due today (scheduled) plus any done anyway on a rest day.
  const dueToday = build.filter((h) => h.type === 'build' && (h.stats.scheduledToday || h.stats.doneToday));
  const doneToday = dueToday.filter((h) => h.type === 'build' && h.stats.doneToday).length;
  const bestStreak = Math.max(0, ...build.map((h) => (h.type === 'build' ? h.stats.currentStreak : 0)));
  const bestClean = Math.max(0, ...breaking.map((h) => (h.type === 'break' ? h.stats.cleanStreak : 0)));
  const left = dueToday.length - doneToday;

  const headline =
    build.length === 0
      ? t('dashboard.summaryNoBuild')
      : dueToday.length === 0
        ? t('dashboard.summaryRestDay')
        : left === 0
        ? t('dashboard.summaryAllDone')
        : t('dashboard.summaryLeft', { count: left });

  return (
    <section className="summary brackets" aria-label={t('dashboard.summaryLabel')}>
      <div className="summary__today">
        <ProgressRing value={doneToday} max={dueToday.length} size={88} stroke={8} tone="primary" label={t('dashboard.summaryRing')}>
          <strong>{dueToday.length ? `${doneToday}/${dueToday.length}` : '—'}</strong>
        </ProgressRing>
        <div>
          <p className="summary__kicker">{t('dashboard.summaryKicker')}</p>
          <p className="summary__headline">{headline}</p>
        </div>
      </div>
      <div className="summary__stats">
        <SummaryStat tone="flame" icon="flame" label={t('dashboard.statBestStreak')} value={t('common.daysShort', { count: bestStreak })} />
        <SummaryStat
          icon="shield"
          label={t('dashboard.statCleanRun')}
          value={breaking.length ? t('common.daysShort', { count: bestClean }) : '—'}
        />
        <SummaryStat
          tone="gold"
          icon="trophy"
          label={t('dashboard.statGoals')}
          value={goalsTotal === undefined ? '…' : goalsTotal === 0 ? '—' : `${goalsAchieved}/${goalsTotal}`}
        />
      </div>
    </section>
  );
}

function SummaryStat({ icon, label, value, tone }: { icon: IconName; label: string; value: string; tone?: 'flame' | 'gold' }) {
  return (
    <div className={tone ? `summary-stat summary-stat--${tone}` : 'summary-stat'}>
      <span className="summary-stat__label">
        <Icon name={icon} size={13} /> {label}
      </span>
      <span className="summary-stat__value">{value}</span>
    </div>
  );
}

function Welcome({ onCreate }: { onCreate: (type: HabitType) => void }) {
  const { t } = useI18n();
  return (
    <section className="welcome">
      <span className="welcome__icon">
        <Icon name="sparkle" size={28} />
      </span>
      <h2>{t('dashboard.welcomeTitle')}</h2>
      <p>{t('dashboard.welcomeText')}</p>
      <div className="welcome__actions">
        <button className="button button--primary button--lg" type="button" onClick={() => onCreate('build')}>
          <Icon name="flame" size={18} /> {t('habit.typeBuild')}
        </button>
        <button className="button button--lg" type="button" onClick={() => onCreate('break')}>
          <Icon name="shield" size={18} /> {t('habit.typeBreak')}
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
