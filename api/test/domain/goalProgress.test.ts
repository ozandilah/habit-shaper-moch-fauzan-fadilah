import { describe, expect, it } from 'vitest';
import { goalProgress, isGoalTypeAllowed, isValidTargetValue } from '../../src/domain/goalProgress.js';

describe('isGoalTypeAllowed (FR-GOAL-2)', () => {
  it('allows streak goals for both habit types', () => {
    expect(isGoalTypeAllowed('streak', 'build')).toBe(true);
    expect(isGoalTypeAllowed('streak', 'break')).toBe(true);
  });

  it('allows weekly goals only for build habits', () => {
    expect(isGoalTypeAllowed('weekly', 'build')).toBe(true);
    expect(isGoalTypeAllowed('weekly', 'break')).toBe(false);
  });
});

describe('isValidTargetValue', () => {
  it('limits streak targets to 1–365 and weekly targets to 1–7', () => {
    expect(isValidTargetValue('streak', 1)).toBe(true);
    expect(isValidTargetValue('streak', 365)).toBe(true);
    expect(isValidTargetValue('streak', 366)).toBe(false);
    expect(isValidTargetValue('weekly', 7)).toBe(true);
    expect(isValidTargetValue('weekly', 8)).toBe(false);
    expect(isValidTargetValue('weekly', 0)).toBe(false);
    expect(isValidTargetValue('streak', 2.5)).toBe(false);
  });
});

describe('goalProgress (FR-GOAL-5)', () => {
  const stats = { streak: 12, doneThisWeek: 4 };

  it('uses the streak for streak goals', () => {
    expect(goalProgress({ targetType: 'streak', targetValue: 30 }, stats)).toEqual({
      current: 12,
      target: 30,
      achieved: false,
    });
  });

  it('uses done days this week for weekly goals', () => {
    expect(goalProgress({ targetType: 'weekly', targetValue: 4 }, stats)).toEqual({
      current: 4,
      target: 4,
      achieved: true,
    });
  });

  it('is achieved when current exceeds the target', () => {
    expect(goalProgress({ targetType: 'streak', targetValue: 10 }, stats).achieved).toBe(true);
  });

  it('becomes unachieved again when the value drops', () => {
    expect(goalProgress({ targetType: 'streak', targetValue: 10 }, { streak: 0, doneThisWeek: 0 }).achieved).toBe(false);
  });
});
