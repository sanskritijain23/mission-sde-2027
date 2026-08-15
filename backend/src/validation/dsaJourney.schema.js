import { z } from 'zod';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const PROBLEM_STATUSES = ['Solved', 'Revision'];
const TARGET_PRIORITIES = ['low', 'medium', 'high'];

const progressField = z
  .number()
  .int()
  .min(0, 'progress must be between 0 and 100')
  .max(100, 'progress must be between 0 and 100');

const targetField = z.number().int().min(0, 'target must be 0 or greater');

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id'),
});

export const createProblemSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  difficulty: z.enum(DIFFICULTIES),
  topicId: z.string().uuid('Invalid topic id'),
  status: z.enum(PROBLEM_STATUSES).default('Solved'),
  solvedDate: z.coerce.date().optional(),
});

export const updateProblemSchema = createProblemSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });

export const updateTopicSchema = z
  .object({
    progressCurrent: progressField.optional(),
    progressTarget: progressField.optional(),
    levelLabel: z.string().trim().min(1).max(80).nullable().optional(),
    focus: z.string().trim().min(1).max(200).nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });

export const createTargetSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  progressCurrent: progressField.default(0),
  progressTarget: progressField.default(100),
  priority: z.enum(TARGET_PRIORITIES).default('medium'),
});

export const updateTargetSchema = createTargetSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one field is required' });

export const updateOverviewSchema = z
  .object({
    currentGoalTarget: targetField.optional(),
    problemsSolvedTarget: targetField.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'At least one target value is required' });
