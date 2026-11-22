import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  editWindow,
  fromDbDate,
  isInEditWindow,
  isWithinEditWindow,
  isIsoDate,
  isoWeekStart,
  isValidToday,
  serverUtcToday,
  toDbDate,
} from '../../src/domain/dates.js';

describe('isIsoDate', () => {
  it.each(['2026-11-22', '2024-02-29', '2000-01-01'])('accepts %s', (value) => {
    expect(isIsoDate(value)).toBe(true);
  });

  it.each(['2026-11-31', '2025-02-29', '2026-13-01', '2026-1-01', '20261122', 'today', '', '2026-11-22T00:00:00Z'])(
    'rejects %s',
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    },
  );
});

describe('addDays / diffDays', () => {
  it('adds and subtracts days', () => {
    expect(addDays('2026-11-22', 1)).toBe('2026-11-23');
    expect(addDays('2026-11-22', -22)).toBe('2026-10-31');
  });

  it('crosses month, year and leap-day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });

  it('computes signed day differences', () => {
    expect(diffDays('2026-11-22', '2026-11-15')).toBe(7);
    expect(diffDays('2026-11-15', '2026-11-22')).toBe(-7);
    expect(diffDays('2027-01-01', '2026-12-31')).toBe(1);
  });
});

describe('isoWeekStart', () => {
  it('returns the Monday of the ISO week', () => {
    expect(isoWeekStart('2026-11-16')).toBe('2026-11-16'); // Monday
    expect(isoWeekStart('2026-11-19')).toBe('2026-11-16'); // Thursday
    expect(isoWeekStart('2026-11-22')).toBe('2026-11-16'); // Sunday belongs to the week before
    expect(isoWeekStart('2027-01-01')).toBe('2026-12-28'); // across a year boundary
  });
});

describe('isValidToday', () => {
  it('accepts dates within one day of the server UTC date', () => {
    expect(isValidToday('2026-11-21', '2026-11-22')).toBe(true);
    expect(isValidToday('2026-11-22', '2026-11-22')).toBe(true);
    expect(isValidToday('2026-11-23', '2026-11-22')).toBe(true);
  });

  it('rejects dates further away or malformed', () => {
    expect(isValidToday('2026-11-20', '2026-11-22')).toBe(false);
    expect(isValidToday('2026-11-24', '2026-11-22')).toBe(false);
    expect(isValidToday('not-a-date', '2026-11-22')).toBe(false);
  });
});

describe('editWindow / isInEditWindow', () => {
  it('lists today and the six days before it, oldest first', () => {
    expect(editWindow('2026-11-22')).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
    ]);
  });

  it('allows dates in the window on or after the start date', () => {
    expect(isInEditWindow('2026-11-22', '2026-11-22', '2026-01-01')).toBe(true);
    expect(isInEditWindow('2026-11-16', '2026-11-22', '2026-01-01')).toBe(true);
  });

  it('rejects future dates, dates older than the window, and dates before the start date', () => {
    expect(isInEditWindow('2026-11-23', '2026-11-22', '2026-01-01')).toBe(false);
    expect(isInEditWindow('2026-11-15', '2026-11-22', '2026-01-01')).toBe(false);
    expect(isInEditWindow('2026-11-19', '2026-11-22', '2026-11-20')).toBe(false);
  });
});

describe('isWithinEditWindow', () => {
  it('accepts today and the six days before it only', () => {
    expect(isWithinEditWindow('2026-11-22', '2026-11-22')).toBe(true);
    expect(isWithinEditWindow('2026-11-16', '2026-11-22')).toBe(true);
    expect(isWithinEditWindow('2026-11-15', '2026-11-22')).toBe(false);
    expect(isWithinEditWindow('2026-11-23', '2026-11-22')).toBe(false);
  });
});

describe('database conversion', () => {
  it('round-trips through a UTC-midnight Date', () => {
    const date = toDbDate('2026-11-22');
    expect(date.toISOString()).toBe('2026-11-22T00:00:00.000Z');
    expect(fromDbDate(date)).toBe('2026-11-22');
  });
});

describe('serverUtcToday', () => {
  it('uses the UTC calendar date', () => {
    expect(serverUtcToday(new Date('2026-11-22T23:30:00-05:00'))).toBe('2026-11-23');
  });
});
