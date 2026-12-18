import request from 'supertest';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { prisma } from '../../src/db.js';
import { addDays, serverUtcToday, toDbDate } from '../../src/domain/dates.js';
import { EVERY_DAY_MASK, scheduleToMask } from '../../src/domain/schedule.js';

export const app = createApp(loadConfig({ JWT_SECRET: 'integration-test-secret' }));

/** The server's UTC date: always an accepted "today". */
export const TODAY = serverUtcToday();
export const daysAgo = (n: number) => addDays(TODAY, -n);

/** Deletes all data; habits, entries and goals cascade from users. */
export async function resetDb(): Promise<void> {
  await prisma.user.deleteMany();
}

/** Registers a user and returns an agent that keeps the session cookie. */
export async function loggedInAgent(email = 'alice@example.com', password = 'password123') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ email, password });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

type Agent = Awaited<ReturnType<typeof loggedInAgent>>;

export async function userIdOf(agent: Agent): Promise<number> {
  const res = await agent.get('/api/auth/me');
  return res.body.user.id as number;
}

/**
 * Inserts a habit directly, so tests can use start dates and history older than the API allows.
 * `marked` holds day offsets back from TODAY (0 = today); `scheduleDays` are ISO weekdays.
 */
export async function seedHabit(
  userId: number,
  options: { type: 'build' | 'break'; startDaysAgo?: number; marked?: number[]; name?: string; scheduleDays?: number[] },
): Promise<number> {
  const habit = await prisma.habit.create({
    data: {
      userId,
      name: options.name ?? `${options.type} habit`,
      type: options.type,
      startDate: toDbDate(daysAgo(options.startDaysAgo ?? 30)),
      scheduleMask: options.scheduleDays ? scheduleToMask(options.scheduleDays) : EVERY_DAY_MASK,
      entries: { create: (options.marked ?? []).map((n) => ({ date: toDbDate(daysAgo(n)) })) },
    },
  });
  return habit.id;
}
