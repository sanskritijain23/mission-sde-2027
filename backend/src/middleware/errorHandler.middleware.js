import { Prisma } from '@prisma/client';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { isProduction } from '../config/env.js';

/**
 * Translates a Prisma error into the equivalent ApiError, so callers never
 * see raw Prisma error shapes/codes leak into an HTTP response.
 */
function fromPrismaError(err) {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': // unique constraint violation
        return ApiError.conflict(
          `A record with this ${err.meta?.target ?? 'value'} already exists`
        );
      case 'P2025': // record not found (update/delete target missing)
        return ApiError.notFound('Record not found');
      default:
        return ApiError.internal('Database request failed');
    }
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    return ApiError.badRequest('Invalid data sent to the database layer');
  }
  return null;
}

/**
 * The single app.use((err, req, res, next) => ...) at the very end of the
 * middleware chain (see app.js). Every error in the app — thrown,
 * rejected, or forwarded via next(err) — ends up here exactly once.
 *
 * Response shape is always the same envelope, matching sendSuccess()'s
 * shape on the happy path:
 *
 *   { success: false, error: { code, message, details? }, meta: { timestamp } }
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let apiError = err instanceof ApiError ? err : fromPrismaError(err);

  if (!apiError) {
    // Unexpected error: log full detail server-side, but never leak the
    // raw message/stack to the client — not even in development, so the
    // habit of relying on that never forms.
    logger.error('Unhandled error', {
      message: err?.message,
      stack: err?.stack,
      path: req.originalUrl,
      method: req.method,
    });
    apiError = ApiError.internal();
  } else if (apiError.statusCode >= 500) {
    logger.error(apiError.message, {
      code: apiError.code,
      path: req.originalUrl,
      method: req.method,
      stack: isProduction ? undefined : err?.stack,
    });
  } else {
    logger.warn(apiError.message, {
      code: apiError.code,
      path: req.originalUrl,
      method: req.method,
    });
  }

  res.status(apiError.statusCode).json({
    success: false,
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details ? { details: apiError.details } : {}),
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}
