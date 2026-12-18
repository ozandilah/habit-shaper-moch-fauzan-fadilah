import { Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import { isWithinEditWindow } from '../domain/dates.js';
import { isValidScheduleDays } from '../domain/schedule.js';
import { currentUserId, requireAuth } from '../http/auth.js';
import { AppError } from '../http/errors.js';
import { isoDateSchema, parseId, parseToday } from '../http/params.js';
import { parse } from '../http/validate.js';
import {
  createHabit,
  deleteHabit,
  getHabitDetail,
  listHabits,
  setEntry,
  updateHabit,
} from '../services/habits.service.js';

const nameSchema = z.string().trim().min(1, 'Name is required').max(100);
// Empty descriptions are stored as null.
const descriptionSchema = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((value) => (value ? value : null));

// ISO weekdays, 1 = Monday … 7 = Sunday; at least one, no duplicates (FR-SCH-1).
const scheduleDaysSchema = z
  .array(z.number().int())
  .refine(isValidScheduleDays, { message: 'Pick at least one weekday (1 = Monday … 7 = Sunday), each once' });

// A day's note (FR-NOTE-1). Empty notes are stored as null.
const noteSchema = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((value) => (value ? value : null));

const entryBodySchema = z.strictObject({ note: noteSchema.optional() });

const createSchema = z.object({
  name: nameSchema,
  description: descriptionSchema.optional().transform((value) => value ?? null),
  type: z.enum(['build', 'break']),
  // Defaults to today; may be up to 6 days back so recent history can be filled in.
  startDate: isoDateSchema.optional(),
  scheduleDays: scheduleDaysSchema.optional(),
});

// Strict: type and startDate are immutable (FR-HAB-2), so sending them is an error.
const updateSchema = z.strictObject({
  name: nameSchema.optional(),
  description: descriptionSchema.optional(),
  scheduleDays: scheduleDaysSchema.optional(),
});

export function habitsRouter(config: Config): Router {
  const router = Router();
  router.use(requireAuth(config));

  router.get('/', async (req, res) => {
    const today = parseToday(req.query.today);
    res.json({ habits: await listHabits(currentUserId(req), today) });
  });

  router.post('/', async (req, res) => {
    const today = parseToday(req.query.today);
    const { startDate = today, ...input } = parse(createSchema, req.body);
    if (!isWithinEditWindow(startDate, today)) {
      throw new AppError(422, 'DATE_OUT_OF_WINDOW', 'A habit can start today or up to 6 days ago');
    }
    res.status(201).json({ habit: await createHabit(currentUserId(req), { ...input, startDate }, today) });
  });

  router.get('/:id', async (req, res) => {
    const today = parseToday(req.query.today);
    const habit = await getHabitDetail(currentUserId(req), parseId(req.params.id, 'Habit'), today);
    res.json({ habit });
  });

  router.patch('/:id', async (req, res) => {
    const today = parseToday(req.query.today);
    const input = parse(updateSchema, req.body);
    const habit = await updateHabit(currentUserId(req), parseId(req.params.id, 'Habit'), input, today);
    res.json({ habit });
  });

  router.delete('/:id', async (req, res) => {
    await deleteHabit(currentUserId(req), parseId(req.params.id, 'Habit'));
    res.status(204).end();
  });

  router.put('/:id/entries/:date', async (req, res) => {
    const today = parseToday(req.query.today);
    const { date } = parse(z.object({ date: isoDateSchema }), req.params);
    // The body is optional: a bare PUT marks the day and keeps any existing note.
    const { note } = parse(entryBodySchema, req.body ?? {});
    await setEntry(currentUserId(req), parseId(req.params.id, 'Habit'), date, today, true, note);
    res.status(204).end();
  });

  router.delete('/:id/entries/:date', async (req, res) => {
    const today = parseToday(req.query.today);
    const { date } = parse(z.object({ date: isoDateSchema }), req.params);
    await setEntry(currentUserId(req), parseId(req.params.id, 'Habit'), date, today, false);
    res.status(204).end();
  });

  return router;
}
