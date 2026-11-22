import { describe, expect, it } from 'vitest';
import { cleanStreak, longestCleanStreak } from '../../src/domain/breakStats.js';

const set = (...dates: string[]) => new Set(dates);
const TODAY = '2026-11-22';

describe('cleanStreak (FR-BRK-2)', () => {
  it('is day 1 on the start date with no relapses', () => {
    expect(cleanStreak(set(), TODAY, TODAY)).toBe(1);
  });

  it('counts every day since the start date when there are no relapses', () => {
    expect(cleanStreak(set(), '2026-11-13', TODAY)).toBe(10);
  });

  it('is 0 when the user relapsed today', () => {
    expect(cleanStreak(set(TODAY), '2026-11-01', TODAY)).toBe(0);
  });

  it('restarts at day 1 the day after a relapse', () => {
    expect(cleanStreak(set('2026-11-21'), '2026-11-01', TODAY)).toBe(1);
  });

  it('uses the latest relapse', () => {
    expect(cleanStreak(set('2026-11-05', '2026-11-15'), '2026-11-01', TODAY)).toBe(7);
  });

  it('ignores relapses after today and before the start date', () => {
    expect(cleanStreak(set('2026-11-23', '2026-10-01'), '2026-11-20', TODAY)).toBe(3);
  });
});

describe('longestCleanStreak (FR-BRK-3)', () => {
  it('equals the current streak with no relapses', () => {
    expect(longestCleanStreak(set(), '2026-11-13', TODAY)).toBe(10);
  });

  it('finds the longest gap between relapses', () => {
    // Clean runs: Nov 1–4 (4), Nov 6–17 (12), Nov 19–22 (4).
    expect(longestCleanStreak(set('2026-11-05', '2026-11-18'), '2026-11-01', TODAY)).toBe(12);
  });

  it('counts the run from the start date to the first relapse', () => {
    expect(longestCleanStreak(set('2026-11-21'), '2026-11-01', TODAY)).toBe(20);
  });

  it('is 0 when every day is a relapse', () => {
    expect(longestCleanStreak(set('2026-11-21', '2026-11-22'), '2026-11-21', TODAY)).toBe(0);
  });

  it('handles consecutive relapses', () => {
    expect(longestCleanStreak(set('2026-11-10', '2026-11-11', '2026-11-12'), '2026-11-08', TODAY)).toBe(10);
  });
});
