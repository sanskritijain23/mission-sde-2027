import { z } from 'zod';
import { SECTION_STATUSES, VERSION_STATUSES, SCORE_MIN, SCORE_MAX } from '../utils/resumeConstants.js';

/**
 * Absent, `null`, or `""` all mean "no value" for optional link/text
 * fields submitted from a form — normalized to `null` rather than left
 * as an empty string, matching the projectLab githubUrl/liveUrl pattern.
 */
const optionalUrl = z
  .union([z.string().url('Must be a valid URL'), z.literal(''), z.null()])
  .optional()
  .transform((value) => (value ? value : null));

const optionalText = (max) =>
  z
    .union([z.string().max(max), z.literal(''), z.null()])
    .optional()
    .transform((value) => (value ? value : null));

const scoreField = z
  .number()
  .int()
  .min(SCORE_MIN, `score must be between ${SCORE_MIN} and ${SCORE_MAX}`)
  .max(SCORE_MAX, `score must be between ${SCORE_MIN} and ${SCORE_MAX}`);

/** PATCH /api/v1/resume/profile body — every field optional (partial update). Also replaces the skills list wholesale when provided. */
export const updateProfileSchema = z.object({
  fullName: optionalText(150),
  headline: optionalText(150),
  email: z
    .union([z.string().email('Must be a valid email'), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
  phone: optionalText(30),
  location: optionalText(150),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  portfolioUrl: optionalUrl,
  summary: optionalText(2000),
  skills: z.array(z.string().trim().min(1).max(60)).max(100).optional(),
});

/** PATCH /api/v1/resume/scores body — every field optional, each 0-100. */
export const updateScoresSchema = z
  .object({
    overall: scoreField.optional(),
    ats: scoreField.optional(),
    impact: scoreField.optional(),
    completeness: scoreField.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one score field is required' });

/** POST /api/v1/resume/sections body */
export const createSectionSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  status: z.enum(SECTION_STATUSES).default('Pending'),
  score: scoreField.default(0),
});

/** PATCH /api/v1/resume/sections/:id body — every field optional. */
export const updateSectionSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100).optional(),
  status: z.enum(SECTION_STATUSES).optional(),
  score: scoreField.optional(),
  order: z.number().int().min(0).optional(),
});

/** :id route param, shared by /sections/:id, /improvements/:id, /versions/:id. */
export const idParamSchema = z.object({
  id: z.string().uuid('Invalid id'),
});

/** POST /api/v1/resume/improvements body */
export const createImprovementSchema = z.object({
  text: z.string().trim().min(1, 'Text is required').max(500),
});

/** POST /api/v1/resume/versions body */
export const createVersionSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  version: z.string().trim().min(1, 'Version is required').max(50),
  status: z.enum(VERSION_STATUSES).default('Draft'),
});

/** PATCH /api/v1/resume/versions/:id body — every field optional; setting status to 'Active' deactivates the previous active version transactionally. */
export const updateVersionSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100).optional(),
  version: z.string().trim().min(1, 'Version is required').max(50).optional(),
  status: z.enum(VERSION_STATUSES).optional(),
});
