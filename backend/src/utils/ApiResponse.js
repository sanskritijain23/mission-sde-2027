/**
 * The one function every successful response should be built with, so
 * every endpoint's success shape is identical:
 *
 *   { success: true, data: {...}, meta: { timestamp } }
 *
 * Controllers should never hand-build a response object — always go
 * through this (see controllers/*.controller.js placeholders for the
 * pattern).
 */
export function sendSuccess(res, { statusCode = 200, data = null, meta = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  });
}
