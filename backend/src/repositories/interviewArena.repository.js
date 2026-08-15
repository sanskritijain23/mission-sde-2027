import { prisma } from '../config/database.js';

/**
 * InterviewArenaRepository — the only place in the app that talks to Prisma
 * for interview prep areas, target companies, and the interview checklist.
 *
 * Repositories return raw Prisma rows/records — never the frontend-facing
 * nested shape. That reshaping is models/mappers/interviewArena.mapper.js's
 * job, called from the service layer. `mockInterviews`/`questionsPracticed`
 * are intentionally *not* stored on an Interview Arena table of their own —
 * they're read off the same per-user `UserStats` row the Dashboard's
 * "Career" widget already uses (`interviewsTakenCurrent/Target` and
 * `problemsSolvedCurrent`), so Interview Arena's overview can never drift
 * out of sync with the numbers shown elsewhere in the app.
 */
class InterviewArenaRepository {
  /** @param {string} userId */
  async findStatsByUserId(userId) {
    return prisma.userStats.findUnique({ where: { userId } });
  }

  /**
   * Preparation areas with their topics attached, so the
   * service/mapper can derive per-area/overall readiness without N+1
   * queries (same technique as csCore.repository.js's subject/topic include).
   * @param {string} userId
   */
  async findPrepAreasByUserId(userId) {
    return prisma.interviewPrepArea.findMany({
      where: { userId },
      include: { topics: { orderBy: { name: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  /** @param {string} userId */
  async findCompaniesByUserId(userId) {
    return prisma.interviewCompany.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });
  }

  /** @param {string} userId @param {string} name */
  async findCompanyByNameForUser(userId, name) {
    return prisma.interviewCompany.findFirst({ where: { userId, name } });
  }

  /** @param {string} userId */
  async findChecklistByUserId(userId) {
    return prisma.interviewChecklistItem.findMany({ where: { userId } });
  }

  /** @param {string} userId @param {string} id @param {string} status */
  async updatePrepTopicStatusForUser(userId, id, status) {
    const existing = await prisma.interviewPrepTopic.findFirst({
      where: { id, area: { userId } },
    });
    if (!existing) return null;
    return prisma.interviewPrepTopic.update({
      where: { id },
      data: { status },
    });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updatePrepAreaForUser(userId, id, data) {
    const { count } = await prisma.interviewPrepArea.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.interviewPrepArea.findFirst({
      where: { id, userId },
      include: { topics: { orderBy: { name: 'asc' } } },
    });
  }

  /** @param {string} userId @param {{ name: string, status: string }} data */
  async createCompany(userId, data) {
    return prisma.interviewCompany.create({ data: { ...data, userId } });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateCompanyForUser(userId, id, data) {
    const { count } = await prisma.interviewCompany.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.interviewCompany.findFirst({ where: { id, userId } });
  }

  /** @param {string} userId @param {string} id */
  async deleteCompanyForUser(userId, id) {
    const result = await prisma.interviewCompany.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  /**
   * Ownership-scoped update: only ever affects a row that belongs to
   * `userId`, so a request can never toggle another user's checklist item
   * even if an id were guessed or leaked (same pattern as
   * dailyMissions.repository.js's updateForUser).
   * @param {string} userId
   * @param {string} id
   * @param {{ completed: boolean }} data
   * @returns {Promise<object|null>} the updated row, or null if no row matched
   */
  async updateChecklistItemForUser(userId, id, data) {
    const { count } = await prisma.interviewChecklistItem.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.interviewChecklistItem.findUnique({ where: { id } });
  }
}

export const interviewArenaRepository = new InterviewArenaRepository();
