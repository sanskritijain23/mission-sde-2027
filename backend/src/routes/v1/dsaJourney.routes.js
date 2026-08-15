import { Router } from 'express';
import { dsaJourneyController } from '../../controllers/dsaJourney.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createProblemSchema,
  createTargetSchema,
  idParamSchema,
  updateOverviewSchema,
  updateProblemSchema,
  updateTargetSchema,
  updateTopicSchema,
} from '../../validation/dsaJourney.schema.js';

/**
 * Routes for DSA Journey progress, topics, and problems.
 * Mounted under /api/v1/dsa-journey — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', dsaJourneyController.getView);

router.patch('/overview', validate(updateOverviewSchema, 'body'), dsaJourneyController.updateOverview);

router.post('/problems', validate(createProblemSchema, 'body'), dsaJourneyController.createProblem);

router.patch(
  '/problems/:id',
  validate(idParamSchema, 'params'),
  validate(updateProblemSchema, 'body'),
  dsaJourneyController.updateProblem
);

router.delete('/problems/:id', validate(idParamSchema, 'params'), dsaJourneyController.deleteProblem);

router.patch(
  '/topics/:id',
  validate(idParamSchema, 'params'),
  validate(updateTopicSchema, 'body'),
  dsaJourneyController.updateTopic
);

router.post('/targets', validate(createTargetSchema, 'body'), dsaJourneyController.createTarget);

router.patch(
  '/targets/:id',
  validate(idParamSchema, 'params'),
  validate(updateTargetSchema, 'body'),
  dsaJourneyController.updateTarget
);

router.delete('/targets/:id', validate(idParamSchema, 'params'), dsaJourneyController.deleteTarget);

export default router;
