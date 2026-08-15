/**
 * Shared JSDoc typedefs used across services/controllers/mappers.
 *
 * This project is plain JS, not TypeScript — these typedefs exist purely
 * for editor autocomplete/documentation (via `@type`/`@param` JSDoc
 * comments elsewhere), not for compile-time checking. Domain-specific
 * typedefs live in their own `<domain>.types.js` file next to this one.
 */

/**
 * @typedef {Object} ProgressValue
 * @property {number} current
 * @property {number|null} target
 */

/**
 * @typedef {Object} AuthenticatedUser
 * @property {string} id
 * @property {string} email
 */

/**
 * @typedef {Object} ApiSuccessEnvelope
 * @property {true} success
 * @property {*} data
 * @property {{ timestamp: string }} meta
 */

/**
 * @typedef {Object} ApiErrorEnvelope
 * @property {false} success
 * @property {{ code: string, message: string, details?: Array<{field?: string, message: string}> }} error
 * @property {{ timestamp: string }} meta
 */

export {};
