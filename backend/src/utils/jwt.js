import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Every JWT operation in the app goes through these four functions, so
 * token shape/secrets/expiry are defined in exactly one place.
 *
 * Access tokens: short-lived, sent in the Authorization header, verified
 * on every protected request by middleware/auth.middleware.js.
 *
 * Refresh tokens: long-lived, issued alongside an access token at
 * login/register, expected to be stored by the caller as an httpOnly
 * cookie. Only their *hash* is persisted server-side (see
 * repositories/auth.repository.js) so a leaked DB dump doesn't hand out
 * usable tokens.
 */

export function signAccessToken(payload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

export function signRefreshToken(payload) {
  return jwt.sign({ ...payload, jti: randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}

/**
 * Decodes a token's payload without verifying its signature — used only
 * to read the `exp` claim off a token we just signed ourselves (e.g. to
 * compute the Date to store as RefreshToken.expiresAt), never as a
 * substitute for verifyRefreshToken()/verifyAccessToken() on untrusted
 * input.
 */
export function decodeToken(token) {
  return jwt.decode(token);
}
