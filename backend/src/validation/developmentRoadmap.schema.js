import { z } from 'zod';

const ITEM_STATUSES = ['Completed', 'Learning', 'Planned'];
const PROJECT_STATUSES = ['Planned', 'Building', 'In Progress', 'Completed'];

const progressField = z
  .number()
  .int()
  .min(0, 'progress must be between 0 and 100')
  .max(100, 'progress must be between 0 and 100');

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id'),
});

export const updateItemSchema = z
  .object({
    progressCurrent: progressField.optional(),
    progressTarget: progressField.optional(),
    status: z.enum(ITEM_STATUSES).nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(200),
  stack: z.string().trim().min(1).max(200).nullable().optional(),
  status: z.enum(PROJECT_STATUSES).default('Planned'),
});

export const updateProjectSchema = createProjectSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });

export const createGoalSchema = z.object({
  text: z.string().trim().min(1, 'Goal text is required').max(300),
});

export const updateGoalSchema = createGoalSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });
