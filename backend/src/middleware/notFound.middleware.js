import { ApiError } from '../utils/ApiError.js';

/**
 * Mounted after every route (see app.js). Catches any request that didn't
 * match a route at all and forwards a consistent 404 through the same
 * errorHandler pipeline, instead of Express's default HTML error page.
 */
export function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}
