import { Router } from 'express';
import { dailyMissionsController } from '../../controllers/dailyMissions.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  listTasksQuerySchema,
} from '../../validation/dailyMissions.schema.js';

/**
 * Routes for the editable daily task list — replaces the frontend's
 * former localStorage persistence (useDailyTasks). Mounted under
 * /api/v1/daily-missions — see routes/v1/index.js.
 *
 * Categories are served from the same domain (GET .../categories) since
 * they're tightly coupled reference data for this resource, not a
 * separate domain of their own.
 */
const router = Router();

router.use(requireAuth);

router.get('/categories', dailyMissionsController.listCategories);

router.get('/', validate(listTasksQuerySchema, 'query'), dailyMissionsController.list);
router.post('/', validate(createTaskSchema, 'body'), dailyMissionsController.create);

router.patch(
  '/:id',
  validate(taskIdParamSchema, 'params'),
  validate(updateTaskSchema, 'body'),
  dailyMissionsController.update
);
router.delete('/:id', validate(taskIdParamSchema, 'params'), dailyMissionsController.remove);
router.patch(
  '/:id/toggle',
  validate(taskIdParamSchema, 'params'),
  dailyMissionsController.toggle
);

export default router;
