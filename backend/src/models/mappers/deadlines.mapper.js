import { toISODate, computeDaysRemaining } from '../../utils/dateMath.js';

/**
 * Maps raw Deadline Prisma rows into the same nested, frontend-facing
 * shape already established by the Dashboard's "upcoming deadlines"
 * widget (see models/mappers/dashboard.mapper.js's mapDeadlines) — this
 * domain is the full CRUD surface for the same underlying concept, so it
 * intentionally reuses that exact shape rather than inventing a second
 * one for the same data.
 *
 * `daysRemaining` is always derived from the real `date` column relative
 * to `today` (never stored) — negative once the deadline has passed, so
 * "overdue" is just `daysRemaining < 0` rather than a separately
 * persisted, independently-updatable flag. See utils/dateMath.js.
 */
export function toDeadlineResponse(row, today = new Date()) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    type: row.type,
    date: toISODate(row.date),
    daysRemaining: computeDaysRemaining(row.date, today),
    priority: row.priority,
    linkedGoalId: row.linkedGoalId,
  };
}

/**
 * Maps a list of raw rows, sorted by due date ascending (soonest —
 * including already-overdue dates — first). Sorting happens here rather
 * than being trusted solely to the repository's `ORDER BY` so the
 * ordering guarantee is covered by a dependency-free unit test.
 */
export function toDeadlineListResponse(rows, today = new Date()) {
  return [...rows]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((row) => toDeadlineResponse(row, today));
}
