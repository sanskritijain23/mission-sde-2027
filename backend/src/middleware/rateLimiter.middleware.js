import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

function buildLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new ApiError(429, 'TOO_MANY_REQUESTS', message));
    },
  });
}

/** Applied to every request in app.js. Generous, general-purpose limit. */
export const globalRateLimiter = buildLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  message: 'Too many requests. Please try again later.',
});

/**
 * Applied only to auth routes (login/register/refresh) — much stricter,
 * since these are the endpoints brute-force attempts actually target.
 */
export const authRateLimiter = buildLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: 20,
  message: 'Too many authentication attempts. Please try again later.',
});
