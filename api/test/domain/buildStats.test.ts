import { describe, expect, it } from 'vitest';
import { currentStreak, longestStreak, weeklyRates } from '../../src/domain/buildStats.js';

const set = (...dates: string[]) => new Set(dates);

// 2026-11-19 is a Thursday; its ISO week starts Monday 2026-11-16.
const TODAY = '2026-11-19';

describe('currentStreak (FR-BLD-2)', () => {
  it('is 0 with no completions', () => {
    expect(currentStreak(set(), TODAY)).toBe(0);
  });

  it('counts consecutive days ending today when today is done', () => {
    expect(currentStreak(set('2026-11-17', '2026-11-18', '2026-11-19'), TODAY)).toBe(3);
  });

  it('does not break when today is still pending', () => {
    expect(currentStreak(set('2026-11-17', '2026-11-18'), TODAY)).toBe(2);
  });

  it('is 0 when neither today nor yesterday is done', () => {
    expect(currentStreak(set('2026-11-16', '2026-11-17'), TODAY)).toBe(0);
  });

  it('stops at the first gap', () => {
    expect(currentStreak(set('2026-11-14', '2026-11-15', '2026-11-17', '2026-11-18', '2026-11-19'), TODAY)).toBe(3);
  });

  it('counts across a month boundary', () => {
    expect(currentStreak(set('2026-10-30', '2026-10-31', '2026-11-01'), '2026-11-01')).toBe(3);
  });

  it('ignores entries after today', () => {
    expect(currentStreak(set('2026-11-19', '2026-11-20'), TODAY)).toBe(1);
  });
});

describe('longestStreak (FR-BLD-3)', () => {
  it('is 0 with no completions', () => {
    expect(longestStreak(set(), TODAY)).toBe(0);
  });

  it('finds the longest run anywhere in history', () => {
    const completed = set('2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-10', '2026-11-18', '2026-11-19');
    expect(longestStreak(completed, TODAY)).toBe(4);
  });

  it('works regardless of insertion order', () => {
    expect(longestStreak(set('2026-11-03', '2026-11-01', '2026-11-02'), TODAY)).toBe(3);
  });

  it('ignores entries after today', () => {
    expect(longestStreak(set('2026-11-19', '2026-11-20', '2026-11-21'), TODAY)).toBe(1);
  });
});

describe('weeklyRates (FR-BLD-4)', () => {
  it('returns 4 weeks by default, newest first, starting on Mondays', () => {
    const weeks = weeklyRates(set(), '2026-01-01', TODAY);
    expect(weeks.map((w) => w.weekStart)).toEqual(['2026-11-16', '2026-11-09', '2026-11-02', '2026-10-26']);
  });

  it('does not count a pending today as missed in the current week', () => {
    // Mon–Wed eligible (today Thursday pending): done Mon + Wed, missed Tue.
    const [current] = weeklyRates(set('2026-11-16', '2026-11-18'), '2026-01-01', TODAY);
    expect(current).toEqual({ weekStart: '2026-11-16', eligibleDays: 3, doneDays: 2, missedDays: 1, rate: 67 });
  });

  it('counts today once it is done', () => {
    const [current] = weeklyRates(set('2026-11-16', '2026-11-18', '2026-11-19'), '2026-01-01', TODAY);
    expect(current).toEqual({ weekStart: '2026-11-16', eligibleDays: 4, doneDays: 3, missedDays: 1, rate: 75 });
  });

  it('counts all seven days for a full past week', () => {
    const completed = set('2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13');
    const previous = weeklyRates(completed, '2026-01-01', TODAY)[1];
    expect(previous).toEqual({ weekStart: '2026-11-09', eligibleDays: 7, doneDays: 5, missedDays: 2, rate: 71 });
  });

  it('only counts days from the start date in the week the habit was created', () => {
    // Created Wednesday 2026-11-11: Wed–Sun eligible.
    const previous = weeklyRates(set('2026-11-11', '2026-11-12'), '2026-11-11', TODAY)[1];
    expect(previous).toEqual({ weekStart: '2026-11-09', eligibleDays: 5, doneDays: 2, missedDays: 3, rate: 40 });
  });

  it('reports weeks before the start date as having no eligible days', () => {
    const oldest = weeklyRates(set(), '2026-11-11', TODAY)[3];
    expect(oldest).toEqual({ weekStart: '2026-10-26', eligibleDays: 0, doneDays: 0, missedDays: 0, rate: null });
  });

  it('has a null rate when a habit created today is still pending', () => {
    const [current] = weeklyRates(set(), TODAY, TODAY);
    expect(current).toEqual({ weekStart: '2026-11-16', eligibleDays: 0, doneDays: 0, missedDays: 0, rate: null });
  });

  it('supports a custom number of weeks', () => {
    expect(weeklyRates(set(), '2026-01-01', TODAY, 2)).toHaveLength(2);
  });
});
