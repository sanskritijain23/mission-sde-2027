import { Router } from 'express';
import { developmentRoadmapController } from '../../controllers/developmentRoadmap.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createGoalSchema,
  createProjectSchema,
  idParamSchema,
  updateGoalSchema,
  updateItemSchema,
  updateProjectSchema,
} from '../../validation/developmentRoadmap.schema.js';

/**
 * Routes for the development roadmap.
 * Mounted under /api/v1/development-roadmap — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', developmentRoadmapController.getView);

router.patch(
  '/items/:id',
  validate(idParamSchema, 'params'),
  validate(updateItemSchema, 'body'),
  developmentRoadmapController.updateItem
);

router.post(
  '/projects',
  validate(createProjectSchema, 'body'),
  developmentRoadmapController.createProject
);

router.patch(
  '/projects/:id',
  validate(idParamSchema, 'params'),
  validate(updateProjectSchema, 'body'),
  developmentRoadmapController.updateProject
);

router.delete(
  '/projects/:id',
  validate(idParamSchema, 'params'),
  developmentRoadmapController.deleteProject
);

router.post('/goals', validate(createGoalSchema, 'body'), developmentRoadmapController.createGoal);

router.patch(
  '/goals/:id',
  validate(idParamSchema, 'params'),
  validate(updateGoalSchema, 'body'),
  developmentRoadmapController.updateGoal
);

router.delete(
  '/goals/:id',
  validate(idParamSchema, 'params'),
  developmentRoadmapController.deleteGoal
);

export default router;
