import { toISODate } from '../../utils/dateMath.js';
import { mapDifficultyBreakdown } from './dsaJourney.mapper.js';

/**
 * Maps AnalyticsRepository's raw Prisma rows/aggregates into the exact
 * shape the frontend's Analytics page (fetchAnalyticsView()) expects:
 * quick stats, DSA/LeetCode progress, current streak, achievements,
 * overall growth, growth tracks, weekly activity, skill mastery, and an
 * achievements timeline.
 *
 * Analytics is a pure composition layer — every field below is either
 * read straight off an existing domain row or derived (COUNT/GROUP BY/
 * weighted average) from existing domain data. Nothing here is backed by
 * an Analytics-specific table. `mapDifficultyBreakdown` is imported
 * directly from dsaJourney.mapper.js rather than reimplemented, so the
 * DSA Journey page and the Analytics page can never disagree about how a
 * difficulty breakdown is computed.
 */

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const GROWTH_TRACK_ORDER = ['dsa', 'development', 'cs-core', 'projects', 'career'];

function mapQuickStats(stats) {
  return {
    problemsSolved: {
      current: stats?.problemsSolvedCurrent ?? 0,
      target: stats?.problemsSolvedTarget ?? 0,
    },
    projectsBuilt: {
      current: stats?.projectsBuiltCurrent ?? 0,
      target: stats?.projectsBuiltTarget ?? 0,
    },
    hoursCoded: {
      current: stats?.hoursCodedCurrent ?? 0,
      target: stats?.hoursCodedTarget ?? 0,
    },
    interviewsTaken: {
      current: stats?.interviewsTakenCurrent ?? 0,
      target: stats?.interviewsTakenTarget ?? 0,
    },
  };
}

/**
 * DSA/LeetCode progress card. `totalSolved` and `difficultyBreakdown` are
 * derived counts (see AnalyticsRepository.countDsaSolved/countDsaByDifficulty),
 * never a stored counter — same principle as dsaJourney.mapper.js. The
 * DSA-specific streak comes from DsaOverview, distinct from the user's
 * overall current streak reported separately below.
 */
function mapDsaProgress({ overview, totalSolved, difficultyGroups }) {
  return {
    totalSolved,
    difficultyBreakdown: mapDifficultyBreakdown(difficultyGroups),
    goal: {
      current: totalSolved,
      target: overview?.problemsSolvedTarget ?? 0,
    },
    streak: overview?.streakCurrent ?? 0,
  };
}

function mapStreak(user) {
  return {
    current: user.streakCurrent,
    longest: user.streakLongest,
  };
}

/**
 * Growth tracks reuse the same ProgressArea rows the Dashboard's progress
 * cards already read — no duplicated per-track table. Ordered the same
 * way Dashboard orders progress areas, with any non-standard keys appended.
 */
function mapGrowthTracks(rows) {
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const ordered = GROWTH_TRACK_ORDER.filter((key) => byKey.has(key)).map((key) => byKey.get(key));
  const extras = rows.filter((row) => !GROWTH_TRACK_ORDER.includes(row.key));

  return [...ordered, ...extras].map((row) => ({
    id: row.key,
    title: row.title,
    progress: {
      current: row.progressCurrent,
      target: row.progressTarget,
    },
    color: row.color ?? null,
    icon: row.iconKey ?? null,
  }));
}

/**
 * Overall growth, 0-100: the weighted completion ratio across every
 * growth track (sum of current / sum of target), so it can never drift
 * out of sync with the tracks actually shown alongside it — same
 * weighting principle as developmentRoadmap.mapper.js's
 * deriveOverallCompletion. Falls back to 0 for a fresh user with no
 * tracks yet.
 */
function deriveOverallGrowth(rows) {
  const totalTarget = rows.reduce((sum, row) => sum + row.progressTarget, 0);
  if (totalTarget === 0) return 0;
  const totalCurrent = rows.reduce((sum, row) => sum + row.progressCurrent, 0);
  return Math.min(100, Math.max(0, Math.round((totalCurrent / totalTarget) * 100)));
}

/** Same weekly-activity shape as the Dashboard's chart — real dates, not frozen labels. */
function mapWeeklyActivity(rows) {
  return rows.map((row) => ({
    day: DAY_NAMES[new Date(row.activityDate).getUTCDay()],
    dsa: row.dsaCount,
    dev: row.devCount,
    cs: row.csCount,
    hours: row.hours,
  }));
}

function mapSkillMastery(rows) {
  return rows.map((row) => ({
    name: row.name,
    level: row.levelCurrent,
    category: row.category,
  }));
}

function mapAchievements(rows) {
  const unlocked = rows.filter((row) => row.unlocked);
  return {
    unlockedCount: unlocked.length,
    total: rows.length,
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      icon: row.icon,
      unlocked: row.unlocked,
      date: row.unlockedDate ? toISODate(row.unlockedDate) : null,
    })),
  };
}

/**
 * Chronological timeline of unlocked achievements only (most recent
 * first) — the same rows as `achievements.items`, filtered and ordered
 * for the timeline widget rather than duplicated into a second table.
 */
function mapAchievementsTimeline(rows) {
  return rows
    .filter((row) => row.unlocked && row.unlockedDate)
    .slice()
    .sort((a, b) => new Date(b.unlockedDate) - new Date(a.unlockedDate))
    .map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      icon: row.icon,
      date: toISODate(row.unlockedDate),
    }));
}

/**
 * GET /api/v1/analytics response — composed view for the whole Analytics
 * page.
 *
 * @param {object} params
 * @param {object} params.user - User row (with `stats` included)
 * @param {object|null} params.dsaOverview - DsaOverview row (or null)
 * @param {number} params.dsaTotalSolved - derived count
 * @param {Array} params.dsaDifficultyGroups - raw Prisma groupBy rows
 * @param {Array} params.growthTracks - ProgressArea rows
 * @param {Array} params.weeklyActivity - WeeklyActivity rows
 * @param {Array} params.skills - Skill rows
 * @param {Array} params.achievements - Achievement rows
 */
export function toAnalyticsResponse({
  user,
  dsaOverview,
  dsaTotalSolved,
  dsaDifficultyGroups,
  growthTracks,
  weeklyActivity,
  skills,
  achievements,
}) {
  return {
    quickStats: mapQuickStats(user.stats),
    dsaProgress: mapDsaProgress({
      overview: dsaOverview,
      totalSolved: dsaTotalSolved,
      difficultyGroups: dsaDifficultyGroups,
    }),
    streak: mapStreak(user),
    overallGrowth: deriveOverallGrowth(growthTracks),
    growthTracks: mapGrowthTracks(growthTracks),
    weeklyActivity: mapWeeklyActivity(weeklyActivity),
    skillMastery: mapSkillMastery(skills),
    achievements: mapAchievements(achievements),
    achievementsTimeline: mapAchievementsTimeline(achievements),
  };
}

export {
  mapQuickStats,
  mapDsaProgress,
  mapStreak,
  mapGrowthTracks,
  deriveOverallGrowth,
  mapWeeklyActivity,
  mapSkillMastery,
  mapAchievements,
  mapAchievementsTimeline,
};
