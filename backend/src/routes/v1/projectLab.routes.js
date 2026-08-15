import { Router } from 'express';
import { projectLabController } from '../../controllers/projectLab.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createProjectSchema,
  updateProjectSchema,
  projectIdParamSchema,
  updateProgressSchema,
  updateStatusSchema,
} from '../../validation/projectLab.schema.js';

/**
 * Routes for Project Lab: the composed view plus full CRUD (and two
 * focused partial-update endpoints) for a user's own projects.
 * Mounted under /api/v1/project-lab — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', projectLabController.getView);

router.post('/projects', validate(createProjectSchema, 'body'), projectLabController.createProject);

router.patch(
  '/projects/:id',
  validate(projectIdParamSchema, 'params'),
  validate(updateProjectSchema, 'body'),
  projectLabController.updateProject
);

router.delete(
  '/projects/:id',
  validate(projectIdParamSchema, 'params'),
  projectLabController.deleteProject
);

router.patch(
  '/projects/:id/progress',
  validate(projectIdParamSchema, 'params'),
  validate(updateProgressSchema, 'body'),
  projectLabController.updateProgress
);

router.patch(
  '/projects/:id/status',
  validate(projectIdParamSchema, 'params'),
  validate(updateStatusSchema, 'body'),
  projectLabController.updateStatus
);

export default router;
