import express, { type Express } from 'express';
import cookieParser from 'cookie-parser';
import type { Config } from './config.js';
import { errorHandler, unknownRouteHandler } from './http/errors.js';
import { authRouter } from './routes/auth.routes.js';
import { goalsRouter } from './routes/goals.routes.js';
import { habitsRouter } from './routes/habits.routes.js';

/** Builds the Express app without starting a server, so tests can drive it with supertest. */
export function createApp(config: Config): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter(config));
  app.use('/api/habits', habitsRouter(config));
  app.use('/api/goals', goalsRouter(config));

  app.use('/api', unknownRouteHandler);
  app.use(errorHandler);

  return app;
}
