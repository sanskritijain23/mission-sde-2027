import { Router } from 'express';
import { userController } from '../../controllers/user.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { updateUserProfileSchema, changePasswordSchema } from '../../validation/user.schema.js';

/**
 * Routes for the authenticated user's own profile/account.
 * Mounted under /api/v1/user — see routes/v1/index.js.
 */
const router = Router();

router.use(requireAuth);

router.get('/me', userController.getMe);
router.patch('/me', validate(updateUserProfileSchema), userController.updateMe);
router.patch('/me/password', validate(changePasswordSchema), userController.changePassword);
router.delete('/me', userController.deleteMe);

export default router;
