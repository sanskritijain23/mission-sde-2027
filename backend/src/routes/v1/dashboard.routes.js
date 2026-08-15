import { Router } from 'express';
import { dashboardController } from '../../controllers/dashboard.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';

/**
 * Routes for the composed dashboard view.
 * Mounted under /api/v1/dashboard — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/', dashboardController.getView);

export default router;
