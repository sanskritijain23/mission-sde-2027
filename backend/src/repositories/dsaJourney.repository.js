import { prisma } from '../config/database.js';

const RECENT_PROBLEMS_LIMIT = 10;
const SOLVED_STATUS = 'Solved';

/**
 * DsaJourneyRepository — the only place in the app that talks to Prisma
 * for DSA Journey overview, topics, problems, and targets.
 *
 * Repositories return raw Prisma rows/records (or plain aggregate
 * results) — never the frontend-facing nested shape. That reshaping is
 * models/mappers/dsaJourney.mapper.js's job, called from the service
 * layer. Several counters (total solved, difficulty breakdown, per-topic
 * solved count) are intentionally *not* stored columns — they're derived
 * here directly from `dsa_problems` rows so they can never drift out of
 * sync with what's actually been logged.
 */
class DsaJourneyRepository {
  /** @param {string} userId */
  async findOverviewByUserId(userId) {
    return prisma.dsaOverview.findUnique({ where: { userId } });
  }

  /** @param {string} userId @param {object} data */
  async updateOverviewForUser(userId, data) {
    return prisma.dsaOverview.upsert({
      where: { userId },
      update: data,
      create: {
        userId,
        problemsSolvedTarget: data.problemsSolvedTarget ?? 0,
        currentGoalTarget: data.currentGoalTarget ?? 0,
      },
    });
  }

  /**
   * Topics with their solved-problem count derived via a relation
   * aggregate (`_count`), rather than a stored `solvedCount` column.
   * @param {string} userId
   */
  async findTopicsByUserId(userId) {
    return prisma.dsaTopic.findMany({
      where: { userId },
      include: {
        _count: { select: { problems: { where: { status: SOLVED_STATUS } } } },
      },
      orderBy: { name: 'asc' },
    });
  }

  /** @param {string} userId @param {string} id */
  async findTopicByIdForUser(userId, id) {
    return prisma.dsaTopic.findFirst({ where: { id, userId } });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateTopicForUser(userId, id, data) {
    const { count } = await prisma.dsaTopic.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.dsaTopic.findFirst({
      where: { id, userId },
      include: {
        _count: { select: { problems: { where: { status: SOLVED_STATUS } } } },
      },
    });
  }

  /** @param {string} userId */
  async findTargetsByUserId(userId) {
    return prisma.dsaTarget.findMany({ where: { userId } });
  }

  /** @param {string} userId @param {object} data */
  async createTarget(userId, data) {
    return prisma.dsaTarget.create({ data: { ...data, userId } });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateTargetForUser(userId, id, data) {
    const { count } = await prisma.dsaTarget.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.dsaTarget.findFirst({ where: { id, userId } });
  }

  /** @param {string} userId @param {string} id */
  async deleteTargetForUser(userId, id) {
    const result = await prisma.dsaTarget.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  /**
   * Most recently solved problems, newest first, with the parent topic's
   * name attached.
   * @param {string} userId
   * @param {number} [limit]
   */
  async findRecentProblemsByUserId(userId, limit = RECENT_PROBLEMS_LIMIT) {
    return prisma.dsaProblem.findMany({
      where: { userId },
      include: { topic: { select: { name: true } } },
      orderBy: { solvedDate: 'desc' },
      take: limit,
    });
  }

  /** @param {string} userId @param {object} data */
  async createProblem(userId, data) {
    return prisma.dsaProblem.create({
      data: { ...data, userId },
      include: { topic: { select: { name: true } } },
    });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateProblemForUser(userId, id, data) {
    const { count } = await prisma.dsaProblem.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.dsaProblem.findFirst({
      where: { id, userId },
      include: { topic: { select: { name: true } } },
    });
  }

  /** @param {string} userId @param {string} id */
  async deleteProblemForUser(userId, id) {
    const result = await prisma.dsaProblem.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  /** Total solved-problem count for a user, derived — not a stored counter. */
  async countSolvedByUserId(userId) {
    return prisma.dsaProblem.count({ where: { userId, status: SOLVED_STATUS } });
  }

  /**
   * Solved-problem counts grouped by difficulty, derived — not a stored
   * counter. Returns Prisma's raw groupBy shape:
   * `[{ difficulty: 'Easy', _count: { _all: 12 } }, ...]`.
   * @param {string} userId
   */
  async countByDifficultyForUser(userId) {
    return prisma.dsaProblem.groupBy({
      by: ['difficulty'],
      where: { userId, status: SOLVED_STATUS },
      _count: { _all: true },
    });
  }
}

export const dsaJourneyRepository = new DsaJourneyRepository();
