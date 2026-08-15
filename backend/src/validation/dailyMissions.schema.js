import { z } from 'zod';

/** POST /api/v1/daily-missions body — matches useDailyTasks.addTask(title, category) exactly. */
export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  category: z.enum(['dsa', 'development', 'cs-core', 'career']),
});

/**
 * PATCH /api/v1/daily-missions/:id body — title-only, matching
 * useDailyTasks.editTask(id, title) exactly. Completion state is changed
 * through the dedicated toggle endpoint instead, mirroring the frontend's
 * separate editTask/toggleTask functions.
 */
export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
});

/** :id route param, used by PATCH, DELETE, and the toggle route. */
export const taskIdParamSchema = z.object({
  id: z.string().uuid('Invalid task id'),
});

/** GET /api/v1/daily-missions ?date= query param — optional, defaults to today. */
export const listTasksQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD').optional(),
});
