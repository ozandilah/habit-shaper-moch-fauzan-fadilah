import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db.js';
import { app, loggedInAgent, resetDb, seedHabit, TODAY, userIdOf } from './helpers.js';

beforeEach(resetDb);

const q = `?today=${TODAY}`;

describe('goals', () => {
  it('requires a session', async () => {
    expect((await request(app).get(`/api/goals${q}`)).status).toBe(401);
  });

  it('creates a streak goal on a break habit with live progress', async () => {
    const agent = await loggedInAgent();
    const habitId = await seedHabit(await userIdOf(agent), { type: 'break', name: 'Smoking', startDaysAgo: 11 });

    const res = await agent.post(`/api/goals${q}`).send({ habitId, title: '30 clean days', targetType: 'streak', targetValue: 30 });

    expect(res.status).toBe(201);
    expect(res.body.goal).toEqual({
      id: expect.any(Number),
      habitId,
      habitName: 'Smoking',
      habitType: 'break',
      title: '30 clean days',
      targetType: 'streak',
      targetValue: 30,
      notes: null,
      progress: { current: 12, target: 30, achieved: false },
    });
  });

  it('measures weekly goals by completed days in the current week', async () => {
    const agent = await loggedInAgent();
    const habitId = await seedHabit(await userIdOf(agent), { type: 'build', marked: [0] });

    const res = await agent.post(`/api/goals${q}`).send({ habitId, title: 'Once a week', targetType: 'weekly', targetValue: 1 });

    expect(res.body.goal.progress).toEqual({ current: 1, target: 1, achieved: true });
  });

  it('rejects weekly goals on break habits', async () => {
    const agent = await loggedInAgent();
    const habitId = await seedHabit(await userIdOf(agent), { type: 'break' });

    const res = await agent.post(`/api/goals${q}`).send({ habitId, title: 'Nope', targetType: 'weekly', targetValue: 3 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('GOAL_TYPE_NOT_ALLOWED');
  });

  it.each([
    ['streak', 0],
    ['streak', 366],
    ['weekly', 8],
  ])('rejects a %s target of %i', async (targetType, targetValue) => {
    const agent = await loggedInAgent();
    const habitId = await seedHabit(await userIdOf(agent), { type: 'build' });

    const res = await agent.post(`/api/goals${q}`).send({ habitId, title: 'Goal', targetType, targetValue });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it("cannot attach a goal to another user's habit", async () => {
    const alice = await loggedInAgent();
    const bob = await loggedInAgent('bob@example.com');
    const habitId = await seedHabit(await userIdOf(alice), { type: 'build' });

    const res = await bob.post(`/api/goals${q}`).send({ habitId, title: 'Mine now', targetType: 'streak', targetValue: 5 });
    expect(res.status).toBe(404);
  });

  it('lists my goals, optionally filtered by habit', async () => {
    const alice = await loggedInAgent();
    const bob = await loggedInAgent('bob@example.com');
    const read = await seedHabit(await userIdOf(alice), { type: 'build', name: 'Read', marked: [0, 1, 2] });
    const smoke = await seedHabit(await userIdOf(alice), { type: 'break', name: 'Smoking', startDaysAgo: 4 });
    const bobHabit = await seedHabit(await userIdOf(bob), { type: 'build' });
    await prisma.goal.createMany({
      data: [
        { habitId: read, title: 'Read 3 days', targetType: 'streak', targetValue: 3 },
        { habitId: smoke, title: 'Week clean', targetType: 'streak', targetValue: 7 },
        { habitId: bobHabit, title: 'Bob goal', targetType: 'streak', targetValue: 1 },
      ],
    });

    const all = await alice.get(`/api/goals${q}`);
    expect(all.body.goals.map((g: { title: string; progress: { achieved: boolean } }) => [g.title, g.progress.achieved])).toEqual([
      ['Read 3 days', true],
      ['Week clean', false],
    ]);

    const filtered = await alice.get(`/api/goals${q}&habitId=${smoke}`);
    expect(filtered.body.goals.map((g: { title: string }) => g.title)).toEqual(['Week clean']);
  });

  it('updates title, target and notes and recomputes progress', async () => {
    const agent = await loggedInAgent();
    const habitId = await seedHabit(await userIdOf(agent), { type: 'build', marked: [0, 1] });
    const created = await agent.post(`/api/goals${q}`).send({ habitId, title: 'Streak', targetType: 'streak', targetValue: 10 });

    const res = await agent
      .patch(`/api/goals/${created.body.goal.id}${q}`)
      .send({ title: 'Two days', targetValue: 2, notes: 'Easy start' });

    expect(res.status).toBe(200);
    expect(res.body.goal).toMatchObject({ title: 'Two days', notes: 'Easy start', progress: { current: 2, target: 2, achieved: true } });
  });

  it('does not allow changing the target type or habit', async () => {
    const agent = await loggedInAgent();
    const habitId = await seedHabit(await userIdOf(agent), { type: 'build' });
    const created = await agent.post(`/api/goals${q}`).send({ habitId, title: 'Streak', targetType: 'streak', targetValue: 10 });

    const res = await agent.patch(`/api/goals/${created.body.goal.id}${q}`).send({ targetType: 'weekly' });
    expect(res.status).toBe(400);
  });

  it('validates an updated target against the goal type', async () => {
    const agent = await loggedInAgent();
    const habitId = await seedHabit(await userIdOf(agent), { type: 'build' });
    const created = await agent.post(`/api/goals${q}`).send({ habitId, title: 'Weekly', targetType: 'weekly', targetValue: 3 });

    const res = await agent.patch(`/api/goals/${created.body.goal.id}${q}`).send({ targetValue: 9 });
    expect(res.status).toBe(400);
  });

  it("deletes a goal, but not another user's", async () => {
    const alice = await loggedInAgent();
    const bob = await loggedInAgent('bob@example.com');
    const habitId = await seedHabit(await userIdOf(alice), { type: 'build' });
    const created = await alice.post(`/api/goals${q}`).send({ habitId, title: 'Goal', targetType: 'streak', targetValue: 5 });
    const id = created.body.goal.id;

    expect((await bob.delete(`/api/goals/${id}`)).status).toBe(404);
    expect((await bob.patch(`/api/goals/${id}${q}`).send({ title: 'x' })).status).toBe(404);
    expect((await alice.delete(`/api/goals/${id}`)).status).toBe(204);
    expect(await prisma.goal.count()).toBe(0);
  });
});
