import { describe, expect, it } from 'vitest';
import { isoWeekday } from '../../src/domain/dates.js';
import {
  EVERY_DAY_MASK,
  isEveryDay,
  isScheduled,
  isValidScheduleDays,
  maskToScheduleDays,
  scheduleToMask,
} from '../../src/domain/schedule.js';

describe('isoWeekday', () => {
  it('numbers Monday 1 through Sunday 7', () => {
    // 2026-11-16 is a Monday.
    expect(['2026-11-16', '2026-11-17', '2026-11-21', '2026-11-22'].map(isoWeekday)).toEqual([1, 2, 6, 7]);
  });
});

describe('schedule (FR-SCH-1)', () => {
  it('checks whether a date falls on a scheduled weekday', () => {
    const weekend = new Set([6, 7]);
    expect(isScheduled('2026-11-21', weekend)).toBe(true); // Saturday
    expect(isScheduled('2026-11-19', weekend)).toBe(false); // Thursday
  });

  it('recognises the every-day schedule', () => {
    expect(isEveryDay(new Set([1, 2, 3, 4, 5, 6, 7]))).toBe(true);
    expect(isEveryDay(new Set([1, 2, 3, 4, 5]))).toBe(false);
  });

  it.each([
    [[6, 7], true],
    [[1, 2, 3, 4, 5, 6, 7], true],
    [[], false],
    [[0], false],
    [[8], false],
    [[1, 1], false],
    [[1.5], false],
  ])('validates %j as %s', (days, valid) => {
    expect(isValidScheduleDays(days)).toBe(valid);
  });

  it('round-trips weekdays through the stored bitmask', () => {
    expect(scheduleToMask([1, 2, 3, 4, 5, 6, 7])).toBe(EVERY_DAY_MASK);
    expect(scheduleToMask([6, 7])).toBe(0b110_0000);
    expect(maskToScheduleDays(0b110_0000)).toEqual([6, 7]);
    expect(maskToScheduleDays(scheduleToMask([4, 1, 2, 3]))).toEqual([1, 2, 3, 4]);
  });

  it('treats an empty mask as every day', () => {
    expect(maskToScheduleDays(0)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});
