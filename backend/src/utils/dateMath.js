const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Normalizes any Date/date-string to UTC midnight, so day-based math
 * (differences, comparisons) isn't thrown off by time-of-day or timezone.
 * @param {Date|string} date
 * @returns {Date}
 */
export function startOfDay(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** @param {Date|string} date @returns {string} e.g. "2026-07-25" */
export function toISODate(date) {
  return new Date(date).toISOString().slice(0, 10);
}

/**
 * Whole days between two dates (b - a). Positive if b is after a.
 * @param {Date} a
 * @param {Date} b
 */
export function daysBetween(a, b) {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / MS_PER_DAY);
}

/**
 * "Day N of the journey" — computed from a join date instead of a stored,
 * ever-staling counter (the frontend's original hardcoded model had this
 * as a static number that never advanced; see BACKEND_ARCHITECTURE.md and
 * the frontend's own architecture report for the same class of problem
 * flagged elsewhere, e.g. static deadline countdowns).
 * @param {Date|string} joinedDate
 * @param {Date} [today]
 */
export function computeCurrentDay(joinedDate, today = new Date()) {
  return Math.max(1, daysBetween(joinedDate, today) + 1);
}

/**
 * Days remaining until a target date. Can be negative for an overdue
 * date — that's intentional and more honest than the frontend's original
 * static countdown, which never updated and could silently go stale.
 * @param {Date|string} targetDate
 * @param {Date} [today]
 */
export function computeDaysRemaining(targetDate, today = new Date()) {
  return daysBetween(today, targetDate);
}
