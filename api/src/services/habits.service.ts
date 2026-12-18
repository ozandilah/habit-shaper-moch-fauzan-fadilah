import type { Goal, Habit } from '@prisma/client';
import { fromDbDate, isInEditWindow, toDbDate, type IsoDate } from '../domain/dates.js';
import { goalProgress, type GoalProgress, type HabitType } from '../domain/goalProgress.js';
import { EVERY_DAY_MASK, isEveryDay, scheduleToMask } from '../domain/schedule.js';
import { prisma } from '../db.js';
import { AppError, notFound } from '../http/errors.js';
import { computeHabitStats, type HabitStats } from './habitStats.js';

const entryDates = { entries: { select: { date: true, note: true } } } as const;

export interface GoalWithProgress {
  id: number;
  habitId: number;
  habitName: string;
  habitType: HabitType;
  title: string;
  targetType: Goal['targetType'];
  targetValue: number;
  notes: string | null;
  progress: GoalProgress;
}

export function toGoalWithProgress(goal: Goal, habit: Pick<Habit, 'name' | 'type'>, stats: HabitStats): GoalWithProgress {
  return {
    id: goal.id,
    habitId: goal.habitId,
    habitName: habit.name,
    habitType: habit.type,
    title: goal.title,
    targetType: goal.targetType,
    targetValue: goal.targetValue,
    notes: goal.notes,
    progress: goalProgress(goal, stats.goalStats),
  };
}

function toSummary(habit: Habit, stats: HabitStats) {
  return {
    id: habit.id,
    name: habit.name,
    description: habit.description,
    type: habit.type,
    startDate: fromDbDate(habit.startDate),
    scheduleDays: stats.scheduleDays,
    createdAt: habit.createdAt.toISOString(),
    stats: stats.summary,
    last7: stats.last7,
  };
}

/** Loads a habit owned by `userId`, or throws 404 (also for other users' habits — FR-AUTH-7). */
export async function findOwnedHabit(userId: number, habitId: number) {
  const habit = await prisma.habit.findFirst({ where: { id: habitId, userId }, include: entryDates });
  if (!habit) throw notFound('Habit');
  return habit;
}

export async function listHabits(userId: number, today: IsoDate) {
  const habits = await prisma.habit.findMany({
    where: { userId },
    include: entryDates,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
  return habits.map((habit) => toSummary(habit, computeHabitStats(habit, today)));
}

export async function getHabitDetail(userId: number, habitId: number, today: IsoDate) {
  const habit = await findOwnedHabit(userId, habitId);
  const goals = await prisma.goal.findMany({ where: { habitId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  const stats = computeHabitStats(habit, today);
  return {
    ...toSummary(habit, stats),
    weekly: stats.weekly,
    notes: stats.notes,
    goals: goals.map((goal) => toGoalWithProgress(goal, habit, stats)),
  };
}

/** FR-SCH-1: only build habits can have a schedule; break habits are tracked every day. */
function scheduleMaskFor(type: HabitType, scheduleDays: number[] | undefined): number {
  if (scheduleDays === undefined) return EVERY_DAY_MASK;
  if (type === 'break' && !isEveryDay(new Set(scheduleDays))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Only habits you want to build can have a weekly schedule', [
      { path: 'scheduleDays', message: 'Break habits are tracked every day' },
    ]);
  }
  return scheduleToMask(scheduleDays);
}

export async function createHabit(
  userId: number,
  input: { name: string; description: string | null; type: HabitType; startDate: IsoDate; scheduleDays?: number[] },
  today: IsoDate,
) {
  const habit = await prisma.habit.create({
    data: {
      userId,
      name: input.name,
      description: input.description,
      type: input.type,
      startDate: toDbDate(input.startDate),
      scheduleMask: scheduleMaskFor(input.type, input.scheduleDays),
    },
  });
  return toSummary(habit, computeHabitStats({ ...habit, entries: [] }, today));
}

export async function updateHabit(
  userId: number,
  habitId: number,
  input: { name?: string; description?: string | null; scheduleDays?: number[] },
  today: IsoDate,
) {
  const existing = await findOwnedHabit(userId, habitId);
  const { scheduleDays, ...fields } = input;
  const data = scheduleDays === undefined ? fields : { ...fields, scheduleMask: scheduleMaskFor(existing.type, scheduleDays) };
  const habit = await prisma.habit.update({ where: { id: habitId }, data, include: entryDates });
  return toSummary(habit, computeHabitStats(habit, today));
}

export async function deleteHabit(userId: number, habitId: number): Promise<void> {
  await findOwnedHabit(userId, habitId);
  await prisma.habit.delete({ where: { id: habitId } }); // entries and goals cascade
}

/**
 * Marks (completed / relapsed) or unmarks a date for a habit, enforcing the edit window (DR-4).
 * When marking, `note` sets the day's note (FR-NOTE-1); `undefined` keeps the existing one and
 * `null` clears it. Unmarking removes the note with the entry.
 */
export async function setEntry(
  userId: number,
  habitId: number,
  date: IsoDate,
  today: IsoDate,
  marked: boolean,
  note?: string | null,
) {
  const habit = await findOwnedHabit(userId, habitId);
  if (!isInEditWindow(date, today, fromDbDate(habit.startDate))) {
    throw new AppError(422, 'DATE_OUT_OF_WINDOW', 'You can only change today and the previous 6 days since the habit started');
  }

  const dbDate = toDbDate(date);
  if (marked) {
    await prisma.habitEntry.upsert({
      where: { habitId_date: { habitId, date: dbDate } },
      create: { habitId, date: dbDate, note: note ?? null },
      update: note === undefined ? {} : { note },
    });
  } else {
    await prisma.habitEntry.deleteMany({ where: { habitId, date: dbDate } });
  }
}
