import { z } from 'zod';

const TOPIC_STATUSES = ['Completed', 'Learning', 'Planned'];
const COMPANY_STATUSES = ['Target', 'Applied', 'Interviewing', 'Offer', 'Rejected'];

const progressField = z
  .number()
  .int()
  .min(0, 'progress must be between 0 and 100')
  .max(100, 'progress must be between 0 and 100');

/** PATCH /api/v1/interview-arena/checklist/:id body. */
export const updateChecklistItemSchema = z.object({
  completed: z.boolean(),
});

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id'),
});

/** :id route param for the checklist item PATCH route. */
export const checklistItemIdParamSchema = idParamSchema;

export const updatePrepTopicStatusSchema = z.object({
  status: z.enum(TOPIC_STATUSES),
});

export const updatePrepAreaSchema = z
  .object({
    progressCurrent: progressField.optional(),
    progressTarget: progressField.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one progress field is required' });

export const createCompanySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(120),
  status: z.enum(COMPANY_STATUSES).default('Target'),
});

export const updateCompanySchema = createCompanySchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });
