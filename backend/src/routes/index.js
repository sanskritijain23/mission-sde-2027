import { Router } from 'express';
import v1Router from './v1/index.js';

/**
 * API versioning entrypoint. Mounted at /api in app.js, so the full path
 * to any v1 route is /api/v1/....
 *
 * Adding a v2 later means creating routes/v2/index.js with the same
 * shape as routes/v1/index.js and mounting it here as
 * `apiRouter.use('/v2', v2Router)` — v1 keeps working unchanged for
 * existing clients.
 */
const apiRouter = Router();

apiRouter.use('/v1', v1Router);

export { apiRouter };
