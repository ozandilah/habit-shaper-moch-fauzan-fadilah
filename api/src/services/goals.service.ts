import type { Goal } from '@prisma/client';
import type { IsoDate } from '../domain/dates.js';
import { isGoalTypeAllowed, isValidTargetValue, type GoalTargetType } from '../domain/goalProgress.js';
import { prisma } from '../db.js';
import { AppError, notFound } from '../http/errors.js';
import { computeHabitStats } from './habitStats.js';
import { findOwnedHabit, toGoalWithProgress, type GoalWithProgress } from './habits.service.js';

const withHabit = { habit: { include: { entries: { select: { date: true, note: true } } } } } as const;

function assertValidTarget(targetType: GoalTargetType, targetValue: number): void {
  if (!isValidTargetValue(targetType, targetValue)) {
    const range = targetType === 'streak' ? '1 and 365 days' : '1 and 7 days per week';
    throw new AppError(400, 'VALIDATION_ERROR', `Target must be between ${range}`, [
      { path: 'targetValue', message: `Must be between ${range}` },
    ]);
  }
}

async function findOwnedGoal(userId: number, goalId: number) {
  const goal = await prisma.goal.findFirst({ where: { id: goalId, habit: { userId } }, include: withHabit });
  if (!goal) throw notFound('Goal');
  return goal;
}

async function withProgress(goal: Goal & { habit: Parameters<typeof computeHabitStats>[0] & { name: string } }, today: IsoDate) {
  return toGoalWithProgress(goal, goal.habit, computeHabitStats(goal.habit, today));
}

export async function listGoals(userId: number, today: IsoDate, habitId?: number): Promise<GoalWithProgress[]> {
  const goals = await prisma.goal.findMany({
    where: { habit: { userId }, ...(habitId !== undefined && { habitId }) },
    include: withHabit,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });

  // Several goals can share a habit; compute each habit's stats once.
  const statsByHabit = new Map<number, ReturnType<typeof computeHabitStats>>();
  return goals.map((goal) => {
    let stats = statsByHabit.get(goal.habitId);
    if (!stats) {
      stats = computeHabitStats(goal.habit, today);
      statsByHabit.set(goal.habitId, stats);
    }
    return toGoalWithProgress(goal, goal.habit, stats);
  });
}

export async function createGoal(
  userId: number,
  input: { habitId: number; title: string; targetType: GoalTargetType; targetValue: number; notes: string | null },
  today: IsoDate,
): Promise<GoalWithProgress> {
  const habit = await findOwnedHabit(userId, input.habitId);
  if (!isGoalTypeAllowed(input.targetType, habit.type)) {
    throw new AppError(400, 'GOAL_TYPE_NOT_ALLOWED', 'Weekly goals are only available for habits you want to build');
  }
  assertValidTarget(input.targetType, input.targetValue);

  const goal = await prisma.goal.create({ data: input, include: withHabit });
  return withProgress(goal, today);
}

export async function updateGoal(
  userId: number,
  goalId: number,
  input: { title?: string; targetValue?: number; notes?: string | null },
  today: IsoDate,
): Promise<GoalWithProgress> {
  const existing = await findOwnedGoal(userId, goalId);
  if (input.targetValue !== undefined) assertValidTarget(existing.targetType, input.targetValue);

  const goal = await prisma.goal.update({ where: { id: goalId }, data: input, include: withHabit });
  return withProgress(goal, today);
}

export async function deleteGoal(userId: number, goalId: number): Promise<void> {
  await findOwnedGoal(userId, goalId);
  await prisma.goal.delete({ where: { id: goalId } });
}
