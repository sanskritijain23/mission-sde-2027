const ROADMAP_SECTIONS = { FRONTEND: 'frontend', BACKEND: 'backend', TOOLS: 'tools' };

// Static page copy for the roadmap's overview panel. There's no
// per-user "overview" row in the schema (dev_roadmap_items/_projects/
// _goals are the only tables for this domain — see
// prisma/schema.prisma), so this mirrors how other page-level headline
// text is handled: content that isn't itself user data lives as a
// constant next to the mapper that assembles the view around it.
const ROADMAP_DESCRIPTION =
  'Track your growth across frontend, backend, and tooling skills as you build toward becoming a well-rounded SDE.';

/**
 * Maps a DevRoadmapItem row into the response shape. `status` is only
 * meaningful for frontend/backend items (see schema comment on
 * DevRoadmapItem.status) — tools items map it straight through as
 * whatever is stored, which is `null` if never set.
 */
function mapItem(row) {
  return {
    id: row.id,
    name: row.name,
    progress: {
      current: row.progressCurrent,
      target: row.progressTarget,
    },
    status: row.status ?? null,
  };
}

function mapItemList(rows) {
  return rows.map(mapItem);
}

/** Splits the flat items list into per-section lists, preserving stored order within each. */
function groupItemsBySection(items) {
  return {
    frontendDevelopment: mapItemList(items.filter((i) => i.section === ROADMAP_SECTIONS.FRONTEND)),
    backendDevelopment: mapItemList(items.filter((i) => i.section === ROADMAP_SECTIONS.BACKEND)),
    engineeringTools: mapItemList(items.filter((i) => i.section === ROADMAP_SECTIONS.TOOLS)),
  };
}

/** Maps a DevRoadmapProject row into the response shape. */
function mapProject(row) {
  return {
    id: row.id,
    name: row.name,
    stack: row.stack ?? null,
    status: row.status,
  };
}

function mapProjectList(rows) {
  return rows.map(mapProject);
}

/** Maps a DevRoadmapGoal row into the response shape. */
function mapGoal(row) {
  return {
    id: row.id,
    text: row.text,
  };
}

function mapGoalList(rows) {
  return rows.map(mapGoal);
}

/**
 * Derives overall roadmap completion across every tracked item
 * (frontend + backend + tools), so it can never drift out of sync with
 * what's actually been logged — same principle as csCore.mapper.js's
 * `overallProgress` and dsaJourney's derived totals.
 *
 * Weighted by each item's own target rather than a flat average of
 * percentages, so a handful of small/finished items can't skew the
 * headline number more than a few larger ones still in progress.
 */
function deriveOverallCompletion(items) {
  const totalTarget = items.reduce((sum, i) => sum + i.progressTarget, 0);
  if (totalTarget === 0) return 0;
  const totalCurrent = items.reduce((sum, i) => sum + i.progressCurrent, 0);
  return Math.round((totalCurrent / totalTarget) * 100);
}

/**
 * GET /api/v1/development-roadmap response — composed view for the
 * whole Development Roadmap page.
 *
 * @param {object} params
 * @param {Array} params.items - DevRoadmapItem rows (all sections)
 * @param {Array} params.projects - DevRoadmapProject rows
 * @param {Array} params.goals - DevRoadmapGoal rows
 */
export function toDevelopmentRoadmapResponse({ items, projects, goals }) {
  return {
    overview: {
      description: ROADMAP_DESCRIPTION,
      overallCompletion: deriveOverallCompletion(items),
    },
    ...groupItemsBySection(items),
    projectsBuilt: mapProjectList(projects),
    upcomingGoals: mapGoalList(goals),
  };
}

export {
  mapItem,
  mapItemList,
  groupItemsBySection,
  mapProject,
  mapProjectList,
  mapGoal,
  mapGoalList,
  deriveOverallCompletion,
};
