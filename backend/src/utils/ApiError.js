/**
 * The one error class every intentional failure in this app should throw.
 *
 * Services and repositories throw these directly; errorHandler.middleware.js
 * knows how to turn any ApiError into the standard error response envelope.
 * Anything thrown that is *not* an ApiError is treated as unexpected and
 * logged with full detail, but never leaks its message/stack to the client.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code, e.g. 404
   * @param {string} code - machine-readable error code, e.g. 'NOT_FOUND'
   * @param {string} message - human-readable message safe to show clients
   * @param {Array<{ field?: string, message: string }>} [details] - optional field-level errors
   */
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message, details) {
    return new ApiError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'You do not have access to this resource') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(message = 'Resource already exists') {
    return new ApiError(409, 'CONFLICT', message);
  }

  static notImplemented(message = 'Not implemented yet') {
    return new ApiError(501, 'NOT_IMPLEMENTED', message);
  }

  static internal(message = 'Something went wrong') {
    return new ApiError(500, 'INTERNAL_ERROR', message);
  }
}
