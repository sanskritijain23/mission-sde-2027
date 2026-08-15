import { prisma } from '../config/database.js';

/**
 * CsCoreRepository — the only place in the app that talks to Prisma
 * for CS Core Academy subjects, topics, and goals.
 *
 * Repositories return raw Prisma rows/records — never the frontend-facing
 * nested shape. That reshaping is models/mappers/csCore.mapper.js's job,
 * called from the service layer. Subjects are returned with their topics
 * included so the service/mapper can derive per-subject and overall
 * completion counts without N+1 queries (same technique as
 * dsaJourney.repository.js's `_count` includes).
 */
class CsCoreRepository {
  /**
   * Subjects for a user, each with its topics attached.
   * @param {string} userId
   */
  async findSubjectsByUserId(userId) {
    return prisma.csCoreSubject.findMany({
      where: { userId },
      include: { topics: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** @param {string} userId */
  async findGoalsByUserId(userId) {
    return prisma.csCoreGoal.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** @param {string} userId @param {string} id @param {string} status */
  async updateTopicStatusForUser(userId, id, status) {
    const existing = await prisma.csCoreTopic.findFirst({
      where: { id, subject: { userId } },
    });
    if (!existing) return null;
    return prisma.csCoreTopic.update({
      where: { id },
      data: { status },
    });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateSubjectForUser(userId, id, data) {
    const { count } = await prisma.csCoreSubject.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.csCoreSubject.findFirst({
      where: { id, userId },
      include: { topics: { orderBy: { createdAt: 'asc' } } },
    });
  }

  /** @param {string} userId @param {{ text: string }} data */
  async createGoal(userId, data) {
    return prisma.csCoreGoal.create({ data: { ...data, userId } });
  }

  /** @param {string} userId @param {string} id @param {{ text?: string }} data */
  async updateGoalForUser(userId, id, data) {
    const { count } = await prisma.csCoreGoal.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.csCoreGoal.findFirst({ where: { id, userId } });
  }

  /** @param {string} userId @param {string} id */
  async deleteGoalForUser(userId, id) {
    const result = await prisma.csCoreGoal.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }
}

export const csCoreRepository = new CsCoreRepository();
