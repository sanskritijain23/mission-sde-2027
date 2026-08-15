import { Router } from 'express';
import { authController } from '../../controllers/auth.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authRateLimiter } from '../../middleware/rateLimiter.middleware.js';
import { registerSchema, loginSchema } from '../../validation/auth.schema.js';

/**
 * Routes for authentication. Mounted under /api/v1/auth — see routes/v1/index.js.
 *
 * The stricter authRateLimiter is applied on top of the global one from
 * app.js, since these endpoints are the ones brute-force attempts target.
 */
const router = Router();

router.post('/register', authRateLimiter, validate(registerSchema), authController.register);
router.post('/login', authRateLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authRateLimiter, authController.refresh);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);

export default router;
