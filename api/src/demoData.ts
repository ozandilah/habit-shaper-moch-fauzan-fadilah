import bcrypt from 'bcryptjs';
import type { PrismaClient } from '@prisma/client';
import { addDays, serverUtcToday, toDbDate, type IsoDate } from './domain/dates.js';

export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'password123';

/** Day offsets back from today in [from, to], excluding `except`. */
function daysBack(from: number, to: number, except: number[] = []): number[] {
  const days: number[] = [];
  for (let n = from; n <= to; n += 1) if (!except.includes(n)) days.push(n);
  return days;
}

/**
 * Creates the demo user with ~30 days of history relative to `today`, unless it already exists.
 * Deterministic, so every reviewer sees the same numbers. Today is left unmarked so the
 * "done today" / "relapsed" toggles can be tried immediately.
 *
 * @returns true if the demo user was created, false if it already existed.
 */
export async function seedDemo(prisma: PrismaClient, today: IsoDate = serverUtcToday()): Promise<boolean> {
  if (await prisma.user.findUnique({ where: { email: DEMO_EMAIL } })) return false;

  const date = (n: number) => toDbDate(addDays(today, -n));
  const entries = (offsets: number[]) => ({ create: offsets.map((n) => ({ date: date(n) })) });

  await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
      habits: {
        create: [
          {
            name: 'Meditate',
            description: '10 minutes after waking up',
            type: 'build',
            startDate: date(30),
            entries: entries(daysBack(1, 30, [6, 12, 19, 25])), // current streak 5
            goals: { create: [{ title: 'Meditate 30 days in a row', targetType: 'streak', targetValue: 30 }] },
          },
          {
            name: 'Read 20 pages',
            type: 'build',
            startDate: date(21),
            entries: entries(daysBack(1, 21).filter((n) => n % 3 !== 0)), // current streak 2
            goals: {
              create: [{ title: 'Read 5 days a week', targetType: 'weekly', targetValue: 5, notes: 'Any book counts' }],
            },
          },
          {
            name: 'Smoking',
            description: 'Track every cigarette honestly',
            type: 'break',
            startDate: date(30),
            entries: entries([22, 9]), // clean streak: day 9
            goals: { create: [{ title: '30 days smoke-free', targetType: 'streak', targetValue: 30 }] },
          },
          {
            name: 'Doomscrolling',
            type: 'break',
            startDate: date(14),
            entries: entries([2]), // clean streak: day 2
            goals: { create: [{ title: 'One week without doomscrolling', targetType: 'streak', targetValue: 7 }] },
          },
        ],
      },
    },
  });
  return true;
}
