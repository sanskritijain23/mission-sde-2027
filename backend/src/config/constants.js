/**
 * App-wide constants that aren't environment-specific (those live in
 * config/env.js). Centralized here so magic strings/numbers don't get
 * scattered across services and controllers.
 */

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

export const TASK_CATEGORY_IDS = Object.freeze({
  DSA: 'dsa',
  DEVELOPMENT: 'development',
  CS_CORE: 'cs-core',
  CAREER: 'career',
});

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export const COOKIE_NAMES = Object.freeze({
  REFRESH_TOKEN: 'refreshToken',
});
