const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

/**
 * Maps a Prisma groupBy difficulty-count result into a flat
 * `{ easy, medium, hard }` object, defaulting any difficulty with no
 * solved problems yet to 0.
 */
function mapDifficultyBreakdown(groupByRows) {
  const counts = Object.fromEntries(DIFFICULTIES.map((d) => [d, 0]));
  for (const row of groupByRows) {
    counts[row.difficulty] = row._count._all;
  }
  return {
    easy: counts.Easy,
    medium: counts.Medium,
    hard: counts.Hard,
  };
}

/** Maps a DsaTopic row (with its derived `_count.problems`) into the response shape. */
function mapTopic(row) {
  return {
    id: row.id,
    name: row.name,
    progress: {
      current: row.progressCurrent,
      target: row.progressTarget,
    },
    solvedCount: row._count.problems,
    levelLabel: row.levelLabel ?? null,
    focus: row.focus ?? null,
  };
}

function mapTopicList(rows) {
  return rows.map(mapTopic);
}

/** Maps a DsaProblem row (with its included `topic.name`) into the response shape. */
function mapProblem(row) {
  return {
    id: row.id,
    title: row.title,
    difficulty: row.difficulty,
    topic: row.topic.name,
    status: row.status,
    solvedDate: row.solvedDate.toISOString().slice(0, 10), // YYYY-MM-DD
  };
}

function mapProblemList(rows) {
  return rows.map(mapProblem);
}

/** Maps a DsaTarget row into the response shape. */
function mapTarget(row) {
  return {
    id: row.id,
    title: row.title,
    progress: {
      current: row.progressCurrent,
      target: row.progressTarget,
    },
    priority: row.priority,
  };
}

function mapTargetList(rows) {
  return rows.map(mapTarget);
}

/**
 * GET /api/v1/dsa-journey response — composed view for the whole page.
 *
 * `totalProblemsSolved` and `difficultyBreakdown` are computed from raw
 * `dsa_problems` rows by the repository (COUNT / GROUP BY), not read off
 * a stored counter column — see repositories/dsaJourney.repository.js.
 *
 * @param {object} params
 * @param {object|null} params.overview - DsaOverview row (or null if the user has none yet)
 * @param {number} params.totalProblemsSolved - derived count
 * @param {Array} params.difficultyGroups - raw Prisma groupBy rows
 * @param {Array} params.topics - DsaTopic rows with `_count.problems`
 * @param {Array} params.recentProblems - DsaProblem rows with `topic.name`
 * @param {Array} params.targets - DsaTarget rows
 */
export function toDsaJourneyResponse({
  overview,
  totalProblemsSolved,
  difficultyGroups,
  topics,
  recentProblems,
  targets,
}) {
  return {
    totalProblemsSolved,
    currentGoal: {
      current: totalProblemsSolved,
      target: overview?.currentGoalTarget ?? 0,
    },
    ultimateGoal: {
      current: totalProblemsSolved,
      target: overview?.problemsSolvedTarget ?? 0,
    },
    difficultyBreakdown: mapDifficultyBreakdown(difficultyGroups),
    topics: mapTopicList(topics),
    recentProblems: mapProblemList(recentProblems),
    nextTargets: mapTargetList(targets),
    streak: {
      current: overview?.streakCurrent ?? 0,
    },
  };
}

export {
  mapDifficultyBreakdown,
  mapTopic,
  mapTopicList,
  mapProblem,
  mapProblemList,
  mapTarget,
  mapTargetList,
};
