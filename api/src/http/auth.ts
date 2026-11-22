import type { CookieOptions, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Config } from '../config.js';
import { AppError } from './errors.js';

export const SESSION_COOKIE = 'token';
const SESSION_DAYS = 7;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by `requireAuth` for authenticated requests. */
      userId?: number;
    }
  }
}

function cookieOptions(config: Config): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure: config.COOKIE_SECURE, path: '/' };
}

/** Signs a session JWT for `userId` and stores it in an httpOnly cookie (FR-AUTH-5). */
export function startSession(res: Response, userId: number, config: Config): void {
  const token = jwt.sign({}, config.JWT_SECRET, { subject: String(userId), expiresIn: `${SESSION_DAYS}d` });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(config), maxAge: SESSION_DAYS * 86_400_000 });
}

export function endSession(res: Response, config: Config): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions(config));
}

/** Rejects requests without a valid session cookie; sets `req.userId` otherwise. */
export function requireAuth(config: Config): RequestHandler {
  return (req, _res, next) => {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== 'string') {
      throw new AppError(401, 'UNAUTHENTICATED', 'Please log in');
    }
    try {
      const payload = jwt.verify(token, config.JWT_SECRET);
      const userId = typeof payload === 'object' ? Number(payload.sub) : Number.NaN;
      if (!Number.isInteger(userId)) throw new Error('Invalid subject');
      req.userId = userId;
      next();
    } catch {
      throw new AppError(401, 'UNAUTHENTICATED', 'Your session has expired, please log in again');
    }
  };
}

/** The authenticated user's id. Only call in handlers behind `requireAuth`. */
export function currentUserId(req: { userId?: number }): number {
  if (req.userId === undefined) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in');
  return req.userId;
}
