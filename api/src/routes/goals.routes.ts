import { Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import { currentUserId, requireAuth } from '../http/auth.js';
import { parseId, parseToday } from '../http/params.js';
import { parse } from '../http/validate.js';
import { createGoal, deleteGoal, listGoals, updateGoal } from '../services/goals.service.js';

const titleSchema = z.string().trim().min(1, 'Title is required').max(100);
const targetValueSchema = z.number().int('Target must be a whole number');
// Empty notes are stored as null.
const notesSchema = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((value) => (value ? value : null));

const createSchema = z.object({
  habitId: z.number().int().positive(),
  title: titleSchema,
  targetType: z.enum(['streak', 'weekly']),
  targetValue: targetValueSchema,
  notes: notesSchema.optional().transform((value) => value ?? null),
});

// Strict: habitId and targetType are immutable (FR-GOAL-3).
const updateSchema = z.strictObject({
  title: titleSchema.optional(),
  targetValue: targetValueSchema.optional(),
  notes: notesSchema.optional(),
});

const listQuerySchema = z.object({ habitId: z.coerce.number().int().positive().optional() });

export function goalsRouter(config: Config): Router {
  const router = Router();
  router.use(requireAuth(config));

  router.get('/', async (req, res) => {
    const today = parseToday(req.query.today);
    const { habitId } = parse(listQuerySchema, { habitId: req.query.habitId });
    res.json({ goals: await listGoals(currentUserId(req), today, habitId) });
  });

  router.post('/', async (req, res) => {
    const today = parseToday(req.query.today);
    const input = parse(createSchema, req.body);
    res.status(201).json({ goal: await createGoal(currentUserId(req), input, today) });
  });

  router.patch('/:id', async (req, res) => {
    const today = parseToday(req.query.today);
    const input = parse(updateSchema, req.body);
    res.json({ goal: await updateGoal(currentUserId(req), parseId(req.params.id, 'Goal'), input, today) });
  });

  router.delete('/:id', async (req, res) => {
    await deleteGoal(currentUserId(req), parseId(req.params.id, 'Goal'));
    res.status(204).end();
  });

  return router;
}
