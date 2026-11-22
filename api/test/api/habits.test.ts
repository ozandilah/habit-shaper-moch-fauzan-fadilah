import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db.js';
import { addDays } from '../../src/domain/dates.js';
import { app, daysAgo, loggedInAgent, resetDb, seedHabit, TODAY, userIdOf } from './helpers.js';

beforeEach(resetDb);

const q = `?today=${TODAY}`;

describe('authentication', () => {
  it('requires a session', async () => {
    const res = await request(app).get(`/api/habits${q}`);
    expect(res.status).toBe(401);
  });
});

describe('creating and listing habits', () => {
  it('creates a build habit starting today with empty stats', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post(`/api/habits${q}`).send({ name: '  Meditate ', type: 'build', startDate: TODAY });

    expect(res.status).toBe(201);
    expect(res.body.habit).toMatchObject({
      name: 'Meditate',
      description: null,
      type: 'build',
      startDate: TODAY,
      stats: { currentStreak: 0, longestStreak: 0, doneToday: false },
    });
  });

  it('starts a break habit on day 1', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post(`/api/habits${q}`).send({ name: 'Smoking', type: 'break', startDate: TODAY });

    expect(res.body.habit.stats).toEqual({ cleanStreak: 1, longestCleanStreak: 1, relapseCount: 0, relapsedToday: false });
  });

  it('validates the body', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post(`/api/habits${q}`).send({ name: '', type: 'sometimes', startDate: TODAY });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('defaults the start date to today', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post(`/api/habits${q}`).send({ name: 'Read', type: 'build' });

    expect(res.status).toBe(201);
    expect(res.body.habit.startDate).toBe(TODAY);
  });

  it('accepts a start date up to 6 days ago, so recent days can be backfilled', async () => {
    const agent = await loggedInAgent();
    const created = await agent.post(`/api/habits${q}`).send({ name: 'Meditate', type: 'build', startDate: daysAgo(6) });
    expect(created.status).toBe(201);
    const id = created.body.habit.id;

    await agent.put(`/api/habits/${id}/entries/${daysAgo(1)}${q}`);
    await agent.put(`/api/habits/${id}/entries/${TODAY}${q}`);
    expect((await agent.get(`/api/habits/${id}${q}`)).body.habit.stats.currentStreak).toBe(2);
  });

  it('counts a backdated break habit from its start date', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post(`/api/habits${q}`).send({ name: 'Smoking', type: 'break', startDate: daysAgo(4) });

    expect(res.body.habit.stats.cleanStreak).toBe(5);
  });

  it.each([
    ['7 days ago', () => daysAgo(7)],
    ['in the future', () => addDays(TODAY, 1)],
  ])('rejects a start date %s', async (_case, startDate) => {
    const agent = await loggedInAgent();
    const res = await agent.post(`/api/habits${q}`).send({ name: 'Read', type: 'build', startDate: startDate() });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('DATE_OUT_OF_WINDOW');
  });

  it('requires today when creating a habit', async () => {
    const agent = await loggedInAgent();
    expect((await agent.post('/api/habits').send({ name: 'Read', type: 'build' })).status).toBe(400);
  });

  it('lists only my habits, oldest first, with stats', async () => {
    const alice = await loggedInAgent();
    const bob = await loggedInAgent('bob@example.com');
    await seedHabit(await userIdOf(alice), { type: 'build', name: 'Read', marked: [1, 2, 3] });
    await seedHabit(await userIdOf(alice), { type: 'break', name: 'Junk food', marked: [4] });
    await seedHabit(await userIdOf(bob), { type: 'build', name: 'Bob habit' });

    const res = await alice.get(`/api/habits${q}`);

    expect(res.status).toBe(200);
    expect(res.body.habits.map((h: { name: string }) => h.name)).toEqual(['Read', 'Junk food']);
    expect(res.body.habits[0].stats).toEqual({ currentStreak: 3, longestStreak: 3, doneToday: false });
    expect(res.body.habits[1].stats.cleanStreak).toBe(4);
    expect(res.body.habits[0].last7.map((d: { marked: boolean }) => d.marked)).toEqual([
      false, false, false, true, true, true, false,
    ]);
  });

  it('requires a valid today parameter', async () => {
    const agent = await loggedInAgent();
    expect((await agent.get('/api/habits')).status).toBe(400);
    expect((await agent.get(`/api/habits?today=${addDays(TODAY, 5)}`)).body.error.code).toBe('INVALID_TODAY');
  });
});

describe('habit detail', () => {
  it('returns last 7 days, weekly rates and goals for a build habit', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'build', startDaysAgo: 3, marked: [0, 1] });
    await prisma.goal.create({ data: { habitId: id, title: 'Week streak', targetType: 'streak', targetValue: 7 } });

    const res = await agent.get(`/api/habits/${id}${q}`);

    expect(res.status).toBe(200);
    const { habit } = res.body;
    expect(habit.last7).toHaveLength(7);
    expect(habit.last7[6]).toEqual({ date: TODAY, marked: true, editable: true });
    expect(habit.last7[0]).toEqual({ date: daysAgo(6), marked: false, editable: false }); // before start date
    expect(habit.weekly).toHaveLength(4);
    expect(habit.goals).toEqual([
      expect.objectContaining({ title: 'Week streak', progress: { current: 2, target: 7, achieved: false } }),
    ]);
  });

  it('has no weekly rates for a break habit', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'break' });

    const res = await agent.get(`/api/habits/${id}${q}`);
    expect(res.body.habit.weekly).toBeNull();
  });

  it('returns 404 for unknown or malformed ids', async () => {
    const agent = await loggedInAgent();
    expect((await agent.get(`/api/habits/999999${q}`)).status).toBe(404);
    expect((await agent.get(`/api/habits/abc${q}`)).status).toBe(404);
  });
});

describe('daily entries', () => {
  it('marks and unmarks a build habit, idempotently', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'build', marked: [1] });

    expect((await agent.put(`/api/habits/${id}/entries/${TODAY}${q}`)).status).toBe(204);
    expect((await agent.put(`/api/habits/${id}/entries/${TODAY}${q}`)).status).toBe(204);
    let habit = (await agent.get(`/api/habits/${id}${q}`)).body.habit;
    expect(habit.stats).toMatchObject({ currentStreak: 2, doneToday: true });

    expect((await agent.delete(`/api/habits/${id}/entries/${TODAY}${q}`)).status).toBe(204);
    expect((await agent.delete(`/api/habits/${id}/entries/${TODAY}${q}`)).status).toBe(204);
    habit = (await agent.get(`/api/habits/${id}${q}`)).body.habit;
    expect(habit.stats).toMatchObject({ currentStreak: 1, doneToday: false }); // today pending
  });

  it('resets the clean streak on relapse and restores it when the relapse is deleted', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'break', startDaysAgo: 9 });

    await agent.put(`/api/habits/${id}/entries/${TODAY}${q}`);
    expect((await agent.get(`/api/habits/${id}${q}`)).body.habit.stats).toMatchObject({
      cleanStreak: 0,
      longestCleanStreak: 9,
      relapseCount: 1,
      relapsedToday: true,
    });

    await agent.delete(`/api/habits/${id}/entries/${TODAY}${q}`);
    expect((await agent.get(`/api/habits/${id}${q}`)).body.habit.stats.cleanStreak).toBe(10);
  });

  it.each([
    ['in the future', () => addDays(TODAY, 1)],
    ['older than the edit window', () => daysAgo(7)],
    ['before the start date', () => daysAgo(3)],
  ])('rejects a date %s', async (_case, date) => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'build', startDaysAgo: 2 });

    const res = await agent.put(`/api/habits/${id}/entries/${date()}${q}`);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('DATE_OUT_OF_WINDOW');
  });

  it('rejects a malformed date', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'build' });

    expect((await agent.put(`/api/habits/${id}/entries/yesterday${q}`)).status).toBe(400);
  });
});

describe('editing and deleting', () => {
  it('updates name and description', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'build' });

    const res = await agent.patch(`/api/habits/${id}${q}`).send({ name: 'Read 20 pages', description: 'Before bed' });
    expect(res.status).toBe(200);
    expect(res.body.habit).toMatchObject({ name: 'Read 20 pages', description: 'Before bed' });

    const cleared = await agent.patch(`/api/habits/${id}${q}`).send({ description: '' });
    expect(cleared.body.habit.description).toBeNull();
  });

  it('does not allow changing the type', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'build' });

    const res = await agent.patch(`/api/habits/${id}${q}`).send({ type: 'break' });
    expect(res.status).toBe(400);
  });

  it('deletes a habit with its entries and goals', async () => {
    const agent = await loggedInAgent();
    const id = await seedHabit(await userIdOf(agent), { type: 'build', marked: [0, 1] });
    await prisma.goal.create({ data: { habitId: id, title: 'Goal', targetType: 'streak', targetValue: 5 } });

    expect((await agent.delete(`/api/habits/${id}`)).status).toBe(204);
    expect(await prisma.habitEntry.count({ where: { habitId: id } })).toBe(0);
    expect(await prisma.goal.count({ where: { habitId: id } })).toBe(0);
    expect((await agent.get(`/api/habits/${id}${q}`)).status).toBe(404);
  });
});

describe('isolation between users (FR-AUTH-7)', () => {
  it("returns 404 for every operation on another user's habit", async () => {
    const alice = await loggedInAgent();
    const bob = await loggedInAgent('bob@example.com');
    const id = await seedHabit(await userIdOf(alice), { type: 'build' });

    expect((await bob.get(`/api/habits/${id}${q}`)).status).toBe(404);
    expect((await bob.patch(`/api/habits/${id}${q}`).send({ name: 'Hacked' })).status).toBe(404);
    expect((await bob.put(`/api/habits/${id}/entries/${TODAY}${q}`)).status).toBe(404);
    expect((await bob.delete(`/api/habits/${id}`)).status).toBe(404);
    expect(await prisma.habit.count({ where: { id, name: 'build habit' } })).toBe(1);
  });
});
