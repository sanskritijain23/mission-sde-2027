import { prisma } from '../config/database.js';

const SOLVED_STATUS = 'Solved';

/**
 * AnalyticsRepository — the only place in the app that talks to Prisma
 * for the composed analytics view.
 *
 * Analytics is a read-only aggregation/composition layer: every method
 * here reads from tables that already back other domains (User,
 * UserStats, ProgressArea, DsaOverview/DsaProblem, WeeklyActivity,
 * Skill, Achievement) rather than a duplicated Analytics table. Several
 * figures (total solved, difficulty breakdown) are intentionally derived
 * via COUNT/GROUP BY here rather than read off a stored counter, mirroring
 * dsaJourney.repository.js, so they can never drift out of sync with what
 * the user has actually logged.
 *
 * Every query is scoped by `userId` — this is what enforces per-user data
 * isolation at the data-access layer, not just at the route layer.
 */
class AnalyticsRepository {
  /** @param {string} userId */
  async findUserWithStats(userId) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: { stats: true },
    });
  }

  /** @param {string} userId */
  async findDsaOverview(userId) {
    return prisma.dsaOverview.findUnique({ where: { userId } });
  }

  /** Total solved-problem count for a user, derived — not a stored counter. @param {string} userId */
  async countDsaSolved(userId) {
    return prisma.dsaProblem.count({ where: { userId, status: SOLVED_STATUS } });
  }

  /**
   * Solved-problem counts grouped by difficulty, derived — not a stored
   * counter. Returns Prisma's raw groupBy shape:
   * `[{ difficulty: 'Easy', _count: { _all: 12 } }, ...]`.
   * @param {string} userId
   */
  async countDsaByDifficulty(userId) {
    return prisma.dsaProblem.groupBy({
      by: ['difficulty'],
      where: { userId, status: SOLVED_STATUS },
      _count: { _all: true },
    });
  }

  /**
   * Growth-track progress (DSA / Development / CS Core / Projects / Career)
   * — same ProgressArea rows the Dashboard's progress cards already use.
   * Reused as-is rather than duplicated into an Analytics-specific table.
   * @param {string} userId
   */
  async findGrowthTracks(userId) {
    return prisma.progressArea.findMany({ where: { userId } });
  }

  /**
   * @param {string} userId
   * @param {Date} since - inclusive lower bound
   */
  async findWeeklyActivity(userId, since) {
    return prisma.weeklyActivity.findMany({
      where: { userId, activityDate: { gte: since } },
      orderBy: { activityDate: 'asc' },
    });
  }

  /** @param {string} userId */
  async findSkills(userId) {
    return prisma.skill.findMany({ where: { userId } });
  }

  /** @param {string} userId */
  async findAchievements(userId) {
    return prisma.achievement.findMany({ where: { userId } });
  }
}

export const analyticsRepository = new AnalyticsRepository();
