import { z } from 'zod';

const TOPIC_STATUSES = ['Completed', 'Learning', 'Planned'];

const progressField = z
  .number()
  .int()
  .min(0, 'progress must be between 0 and 100')
  .max(100, 'progress must be between 0 and 100');

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id'),
});

export const updateTopicStatusSchema = z.object({
  status: z.enum(TOPIC_STATUSES),
});

export const updateSubjectProgressSchema = z
  .object({
    progressCurrent: progressField.optional(),
    progressTarget: progressField.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one progress field is required' });

export const createGoalSchema = z.object({
  text: z.string().trim().min(1, 'Goal text is required').max(300),
});

export const updateGoalSchema = createGoalSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });
