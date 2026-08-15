/**
 * Mirrors the safe, flat shape `models/mappers/user.mapper.js`'s
 * `toUserResponse()` returns — used by GET/PATCH `/api/v1/user/me` (and
 * shared with Auth's register/login/refresh/me responses under the
 * `user` key).
 *
 * @typedef {Object} UserProfileResponse
 * @property {string} id
 * @property {string} email
 * @property {string} name
 * @property {string|null} avatarUrl
 * @property {string|null} title
 * @property {string|null} targetRole
 * @property {string|null} targetCompany
 * @property {string} joinedDate - ISO date, e.g. "2026-01-15"
 * @property {number} level
 * @property {number} xp
 * @property {number} xpToNextLevel
 * @property {number} streakCurrent
 * @property {number} streakLongest
 * @property {import('./common.types.js').ProgressValue} overallProgress
 * @property {string} createdAt - ISO timestamp
 * @property {string} updatedAt - ISO timestamp
 */

export {};
