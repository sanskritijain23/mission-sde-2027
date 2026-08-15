import { Router } from 'express';
import { interviewArenaController } from '../../controllers/interviewArena.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  checklistItemIdParamSchema,
  createCompanySchema,
  idParamSchema,
  updateChecklistItemSchema,
  updateCompanySchema,
  updatePrepAreaSchema,
  updatePrepTopicStatusSchema,
} from '../../validation/interviewArena.schema.js';

/**
 * Routes for interview prep areas, target companies, and checklist.
 * Mounted under /api/v1/interview-arena — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', interviewArenaController.getView);

router.patch(
  '/prep-topics/:id/status',
  validate(idParamSchema, 'params'),
  validate(updatePrepTopicStatusSchema, 'body'),
  interviewArenaController.updatePrepTopicStatus
);

router.patch(
  '/prep-areas/:id',
  validate(idParamSchema, 'params'),
  validate(updatePrepAreaSchema, 'body'),
  interviewArenaController.updatePrepArea
);

router.post('/companies', validate(createCompanySchema, 'body'), interviewArenaController.createCompany);

router.patch(
  '/companies/:id',
  validate(idParamSchema, 'params'),
  validate(updateCompanySchema, 'body'),
  interviewArenaController.updateCompany
);

router.delete(
  '/companies/:id',
  validate(idParamSchema, 'params'),
  interviewArenaController.deleteCompany
);

router.patch(
  '/checklist/:id',
  validate(checklistItemIdParamSchema, 'params'),
  validate(updateChecklistItemSchema, 'body'),
  interviewArenaController.updateChecklistItem
);

export default router;
