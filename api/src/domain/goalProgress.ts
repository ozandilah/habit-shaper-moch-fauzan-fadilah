export type HabitType = 'build' | 'break';
export type GoalTargetType = 'streak' | 'weekly';

export interface GoalProgress {
  current: number;
  target: number;
  achieved: boolean;
}

/** The habit numbers a goal can be measured against. */
export interface GoalStats {
  /** Current streak (build) or current clean streak (break). */
  streak: number;
  /** Completed days in the current ISO week (build only; 0 for break habits). */
  doneThisWeek: number;
}

const TARGET_LIMITS: Record<GoalTargetType, { min: number; max: number }> = {
  streak: { min: 1, max: 365 },
  weekly: { min: 1, max: 7 },
};

/** FR-GOAL-2: weekly goals only make sense for build habits. */
export function isGoalTypeAllowed(targetType: GoalTargetType, habitType: HabitType): boolean {
  return targetType === 'streak' || habitType === 'build';
}

export function isValidTargetValue(targetType: GoalTargetType, value: number): boolean {
  const { min, max } = TARGET_LIMITS[targetType];
  return Number.isInteger(value) && value >= min && value <= max;
}

/** FR-GOAL-5: progress is always computed live; achieved can turn false again. */
export function goalProgress(
  goal: { targetType: GoalTargetType; targetValue: number },
  stats: GoalStats,
): GoalProgress {
  const current = goal.targetType === 'streak' ? stats.streak : stats.doneThisWeek;
  return { current, target: goal.targetValue, achieved: current >= goal.targetValue };
}
