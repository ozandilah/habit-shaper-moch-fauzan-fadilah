import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, loggedInAgent, resetDb } from './helpers.js';

beforeEach(resetDb);

function sessionCookie(res: request.Response): string | undefined {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  return cookies?.find((cookie) => cookie.startsWith('token='));
}

describe('POST /api/auth/register', () => {
  it('creates the account, normalises the email and starts a session', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: '  Alice@Example.COM ', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: expect.any(Number), email: 'alice@example.com' });
    const cookie = sessionCookie(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('rejects a duplicate email regardless of case', async () => {
    await request(app).post('/api/auth/register').send({ email: 'alice@example.com', password: 'password123' });
    const res = await request(app).post('/api/auth/register').send({ email: 'ALICE@example.com', password: 'password456' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('validates email and password', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { path: string }) => d.path).sort()).toEqual(['email', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send({ email: 'alice@example.com', password: 'password123' });
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'Alice@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('alice@example.com');
    expect(sessionCookie(res)).toBeDefined();
  });

  it.each([
    ['wrong password', 'alice@example.com', 'wrong-password'],
    ['unknown email', 'nobody@example.com', 'password123'],
  ])('returns a generic 401 for a %s', async (_case, email, password) => {
    const res = await request(app).post('/api/auth/login').send({ email, password });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(sessionCookie(res)).toBeUndefined();
  });
});

describe('session lifecycle', () => {
  it('returns the current user, then forgets it after logout', async () => {
    const agent = await loggedInAgent();

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('alice@example.com');

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);

    const after = await agent.get('/api/auth/me');
    expect(after.status).toBe(401);
  });
});
