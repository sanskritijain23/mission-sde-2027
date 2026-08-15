import { verifyAccessToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Protects a route: requires a valid `Authorization: Bearer <token>`
 * header, verifies it, and attaches the decoded payload as `req.user`.
 *
 * Every domain service is expected to scope its queries by `req.user.id`
 * (enforced at the service/repository layer, not just here) — this
 * middleware only proves *who* is asking, not what they're allowed to see.
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or malformed Authorization header');
  }

  const token = header.slice('Bearer '.length);

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    throw ApiError.unauthorized('Invalid or expired access token');
  }
});
