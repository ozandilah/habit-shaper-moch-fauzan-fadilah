import { Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import { currentUserId, endSession, requireAuth, startSession } from '../http/auth.js';
import { parse } from '../http/validate.js';
import { authenticate, findUser, registerUser } from '../services/auth.service.js';

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ message: 'Enter a valid email address' }).max(255)),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

// Login only checks presence; length rules apply at registration.
const loginSchema = credentialsSchema.extend({ password: z.string().min(1, 'Password is required').max(200) });

export function authRouter(config: Config): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const { email, password } = parse(credentialsSchema, req.body);
    const user = await registerUser(email, password);
    startSession(res, user.id, config);
    res.status(201).json({ user });
  });

  router.post('/login', async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    const user = await authenticate(email, password);
    startSession(res, user.id, config);
    res.json({ user });
  });

  router.post('/logout', (_req, res) => {
    endSession(res, config);
    res.status(204).end();
  });

  router.get('/me', requireAuth(config), async (req, res) => {
    res.json({ user: await findUser(currentUserId(req)) });
  });

  return router;
}
