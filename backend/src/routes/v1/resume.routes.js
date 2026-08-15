import { Router } from 'express';
import { resumeController } from '../../controllers/resume.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  updateProfileSchema,
  updateScoresSchema,
  createSectionSchema,
  updateSectionSchema,
  idParamSchema,
  createImprovementSchema,
  createVersionSchema,
  updateVersionSchema,
} from '../../validation/resume.schema.js';

/**
 * Routes for resume center content: the composed view plus writes for
 * profile, scores, sections, improvements, and versions.
 * Mounted under /api/v1/resume — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', resumeController.getView);

router.patch('/profile', validate(updateProfileSchema, 'body'), resumeController.updateProfile);

router.patch('/scores', validate(updateScoresSchema, 'body'), resumeController.updateScores);

router.post('/sections', validate(createSectionSchema, 'body'), resumeController.createSection);

router.patch(
  '/sections/:id',
  validate(idParamSchema, 'params'),
  validate(updateSectionSchema, 'body'),
  resumeController.updateSection
);

router.delete('/sections/:id', validate(idParamSchema, 'params'), resumeController.deleteSection);

router.post(
  '/improvements',
  validate(createImprovementSchema, 'body'),
  resumeController.createImprovement
);

router.delete(
  '/improvements/:id',
  validate(idParamSchema, 'params'),
  resumeController.deleteImprovement
);

router.post('/versions', validate(createVersionSchema, 'body'), resumeController.createVersion);

router.patch(
  '/versions/:id',
  validate(idParamSchema, 'params'),
  validate(updateVersionSchema, 'body'),
  resumeController.updateVersion
);

router.delete('/versions/:id', validate(idParamSchema, 'params'), resumeController.deleteVersion);

export default router;
