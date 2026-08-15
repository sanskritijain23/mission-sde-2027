/**
 * Shared enum/business-rule constants for the Resume Center domain.
 *
 * Both resume.schema.js (Zod validation, request boundary) and
 * resume.service.js (business rules, defense in depth) import from here
 * instead of each declaring their own copy of the same status lists or
 * score bounds — see BACKEND task notes: "Do not duplicate enum/business-
 * rule definitions across multiple files."
 */

export const SECTION_STATUSES = Object.freeze(['Complete', 'Needs Improvement', 'Pending']);

export const VERSION_STATUSES = Object.freeze(['Active', 'Draft', 'Archived']);

export const SCORE_MIN = 0;
export const SCORE_MAX = 100;

export function isScoreInRange(value) {
  return typeof value === 'number' && value >= SCORE_MIN && value <= SCORE_MAX;
}
