import { z } from 'zod';
import { isIsoDate, isValidToday, serverUtcToday, type IsoDate } from '../domain/dates.js';
import { AppError, notFound } from './errors.js';
import { parse } from './validate.js';

export const isoDateSchema = z.string().refine(isIsoDate, { message: 'Must be a date in YYYY-MM-DD format' });

/** Validates a client-supplied "today" (DR-3): 400 if malformed, 422 if implausibly far from the server date. */
export function parseToday(value: unknown, field = 'today'): IsoDate {
  const today = parse(z.object({ [field]: isoDateSchema }), { [field]: value })[field] as IsoDate;
  if (!isValidToday(today, serverUtcToday())) {
    throw new AppError(422, 'INVALID_TODAY', `${field} must be your current local date`);
  }
  return today;
}

/** Parses a numeric route id; anything else is treated as a missing resource. */
export function parseId(value: unknown, what: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw notFound(what);
  return id;
}
