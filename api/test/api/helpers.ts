import request from 'supertest';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { prisma } from '../../src/db.js';
import { addDays, serverUtcToday } from '../../src/domain/dates.js';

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
