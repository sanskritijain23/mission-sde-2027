import { z } from 'zod';

export const createDeadlineSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  category: z.string().min(1).max(100),
  type: z.enum(['goal', 'exam', 'deadline']),
  priority: z.enum(['low', 'medium', 'high']),
});

export const updateDeadlineSchema = createDeadlineSchema.partial();

/** :id route param, used by PATCH and DELETE. */
export const deadlineIdParamSchema = z.object({
  id: z.string().uuid('Invalid deadline id'),
});
