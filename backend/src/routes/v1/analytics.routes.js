import { Router } from 'express';
import { analyticsController } from '../../controllers/analytics.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

/**
 * Routes for the composed analytics view.
 * Mounted under /api/v1/analytics — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', analyticsController.getView);

export default router;
