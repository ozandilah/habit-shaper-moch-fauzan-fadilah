import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { prisma } from '../../src/db.js';
import { DEMO_EMAIL, DEMO_PASSWORD, seedDemo } from '../../src/demoData.js';
import { app, resetDb, TODAY } from './helpers.js';

beforeEach(resetDb);

describe('demo seed', () => {
  it('creates the demo user once', async () => {
    expect(await seedDemo(prisma, TODAY)).toBe(true);
    expect(await seedDemo(prisma, TODAY)).toBe(false);
    expect(await prisma.user.count({ where: { email: DEMO_EMAIL } })).toBe(1);
  });

  it('produces the documented stats', async () => {
    await seedDemo(prisma, TODAY);
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: DEMO_EMAIL, password: DEMO_PASSWORD });

    const { habits } = (await agent.get(`/api/habits?today=${TODAY}`)).body;
    const byName = Object.fromEntries(habits.map((h: { name: string; stats: unknown }) => [h.name, h.stats]));
    expect(byName['Meditate']).toMatchObject({ currentStreak: 5, doneToday: false });
    expect(byName['Read 20 pages']).toMatchObject({ currentStreak: 2 });
    expect(byName['Smoking']).toMatchObject({ cleanStreak: 9, relapseCount: 2 });
    expect(byName['Doomscrolling']).toMatchObject({ cleanStreak: 2 });

    const { goals } = (await agent.get(`/api/goals?today=${TODAY}`)).body;
    expect(goals).toHaveLength(4);
  });
});
