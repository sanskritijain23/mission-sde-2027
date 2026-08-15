/**
 * Wraps an async Express handler so any rejected promise (or thrown error
 * inside an async function) is forwarded to next(err) automatically,
 * reaching errorHandler.middleware.js instead of crashing the process or
 * hanging the request.
 *
 * Usage:
 *   router.get('/x', asyncHandler(controller.getX));
 */
export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
