import type { z } from 'zod';
import { AppError } from './errors.js';

/** Parses `data` with `schema`, throwing a 400 VALIDATION_ERROR listing every issue. */
export function parse<Schema extends z.ZodType>(schema: Schema, data: unknown): z.infer<Schema> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
    throw new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details);
  }
  return result.data;
}
