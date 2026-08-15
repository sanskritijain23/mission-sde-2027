import { z } from 'zod';

const PROJECT_STATUSES = ['Planned', 'Building', 'In Progress', 'Completed'];

/**
 * githubUrl/liveUrl: absent or `null` both mean "no link" — never a
 * placeholder string like `"#"`. An empty string from a form is also
 * normalized to `null` rather than failing url() validation.
 */
const optionalUrl = z
  .union([z.string().url('Must be a valid URL'), z.literal(''), z.null()])
  .optional()
  .transform((value) => (value ? value : null));

const progressField = z
  .number()
  .int()
  .min(0, 'progress must be between 0 and 100')
  .max(100, 'progress must be between 0 and 100');

/** POST /api/v1/project-lab/projects body */
export const createProjectSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().max(1000).optional(),
  status: z.enum(PROJECT_STATUSES).default('Planned'),
  tech: z.array(z.string().trim().min(1)).default([]),
  githubUrl: optionalUrl,
  liveUrl: optionalUrl,
  isFeatured: z.boolean().optional(),
  version: z.string().max(50).optional(),
  currentSprint: z.string().max(200).optional(),
  nextMilestone: z.string().max(200).optional(),
  progressCurrent: progressField.optional(),
  progressTarget: progressField.optional(),
});

/** PATCH /api/v1/project-lab/projects/:id body — every field optional. */
export const updateProjectSchema = createProjectSchema.partial();

/** :id route param, shared by all /projects/:id routes. */
export const projectIdParamSchema = z.object({
  id: z.string().uuid('Invalid project id'),
});

/** PATCH /api/v1/project-lab/projects/:id/progress body */
export const updateProgressSchema = z.object({
  progressCurrent: progressField,
});

/** PATCH /api/v1/project-lab/projects/:id/status body */
export const updateStatusSchema = z.object({
  status: z.enum(PROJECT_STATUSES),
});
