import { Router } from 'express';
import { csCoreController } from '../../controllers/csCore.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createGoalSchema,
  idParamSchema,
  updateGoalSchema,
  updateSubjectProgressSchema,
  updateTopicStatusSchema,
} from '../../validation/csCore.schema.js';

/**
 * Routes for CS Core Academy subjects and topics.
 * Mounted under /api/v1/cs-core — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', csCoreController.getView);

router.patch(
  '/topics/:id/status',
  validate(idParamSchema, 'params'),
  validate(updateTopicStatusSchema, 'body'),
  csCoreController.updateTopicStatus
);

router.patch(
  '/subjects/:id/progress',
  validate(idParamSchema, 'params'),
  validate(updateSubjectProgressSchema, 'body'),
  csCoreController.updateSubjectProgress
);

router.post('/goals', validate(createGoalSchema, 'body'), csCoreController.createGoal);

router.patch(
  '/goals/:id',
  validate(idParamSchema, 'params'),
  validate(updateGoalSchema, 'body'),
  csCoreController.updateGoal
);

router.delete('/goals/:id', validate(idParamSchema, 'params'), csCoreController.deleteGoal);

export default router;
