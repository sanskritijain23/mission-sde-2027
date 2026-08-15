/** Maps an InterviewPrepTopic row into the response shape. */
function mapTopic(row) {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
  };
}

function mapTopicList(rows) {
  return rows.map(mapTopic);
}

/** Maps an InterviewPrepArea row (with its `topics` included) into the response shape. */
function mapPrepArea(row) {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon ?? null,
    progress: {
      current: row.progressCurrent,
      target: row.progressTarget,
    },
    topics: mapTopicList(row.topics ?? []),
  };
}

function mapPrepAreaList(rows) {
  return rows.map(mapPrepArea);
}

/** Maps an InterviewCompany row into the response shape. */
function mapCompany(row) {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
  };
}

function mapCompanyList(rows) {
  return rows.map(mapCompany);
}

/** Maps an InterviewChecklistItem row into the response shape. */
function mapChecklistItem(row) {
  return {
    id: row.id,
    task: row.task,
    completed: row.completed,
  };
}

function mapChecklistItemList(rows) {
  return rows.map(mapChecklistItem);
}

/**
 * Overall readiness, 0-100: the average completion ratio
 * (progressCurrent/progressTarget) across every preparation area,
 * weighted by each area's own target. Derived from real preparation
 * progress rather than an independently stored counter, so it can never
 * drift out of sync with what's actually been logged — same principle
 * as csCore.mapper.js's `overallProgress`. Falls back to 0 for a fresh
 * user with no preparation areas yet.
 */
function deriveReadiness(prepAreas) {
  if (prepAreas.length === 0) return 0;

  const totalCurrent = prepAreas.reduce((sum, area) => sum + area.progressCurrent, 0);
  const totalTarget = prepAreas.reduce((sum, area) => sum + area.progressTarget, 0);
  if (totalTarget === 0) return 0;

  const readiness = Math.round((totalCurrent / totalTarget) * 100);
  return Math.min(100, Math.max(0, readiness));
}

/**
 * GET /api/v1/interview-arena response — composed view for the whole
 * Interview Arena page.
 *
 * `companiesTargeted` and `readiness` are computed here rather than read
 * off stored counters: `companiesTargeted` is simply the count of the
 * user's `InterviewCompany` rows (their own target-company tracker), and
 * `readiness` is derived from actual preparation-area progress (see
 * `deriveReadiness`). `mockInterviews` and `questionsPracticed` reuse the
 * same per-user `UserStats` figures the Dashboard's Career widget already
 * shows, rather than duplicating a second copy of the same counters.
 *
 * @param {object} params
 * @param {object|null} params.stats - UserStats row (or null if the user has none yet)
 * @param {Array} params.prepAreas - InterviewPrepArea rows with `topics` included
 * @param {Array} params.companies - InterviewCompany rows
 * @param {Array} params.checklist - InterviewChecklistItem rows
 */
export function toInterviewArenaResponse({ stats, prepAreas, companies, checklist }) {
  const checklistCompleted = checklist.filter((item) => item.completed).length;

  return {
    overview: {
      mockInterviews: {
        current: stats?.interviewsTakenCurrent ?? 0,
        target: stats?.interviewsTakenTarget ?? 0,
      },
      questionsPracticed: stats?.problemsSolvedCurrent ?? 0,
      companiesTargeted: companies.length,
      readiness: deriveReadiness(prepAreas),
    },
    preparationAreas: mapPrepAreaList(prepAreas),
    targetCompanies: mapCompanyList(companies),
    checklist: mapChecklistItemList(checklist),
    checklistSummary: {
      completed: checklistCompleted,
      total: checklist.length,
    },
  };
}

export {
  mapTopic,
  mapTopicList,
  mapPrepArea,
  mapPrepAreaList,
  mapCompany,
  mapCompanyList,
  mapChecklistItem,
  mapChecklistItemList,
  deriveReadiness,
};
