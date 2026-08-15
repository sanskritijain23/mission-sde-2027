import { Router } from 'express';
import { deadlinesController } from '../../controllers/deadlines.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  createDeadlineSchema,
  updateDeadlineSchema,
  deadlineIdParamSchema,
} from '../../validation/deadlines.schema.js';

/**
 * Routes for deadline CRUD — backs the "Upcoming Deadlines" page.
 * Mounted under /api/v1/deadlines — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', deadlinesController.getView);
router.post('/', validate(createDeadlineSchema, 'body'), deadlinesController.create);

router.patch(
  '/:id',
  validate(deadlineIdParamSchema, 'params'),
  validate(updateDeadlineSchema, 'body'),
  deadlinesController.update
);
router.delete('/:id', validate(deadlineIdParamSchema, 'params'), deadlinesController.remove);

export default router;
