import { prisma } from '../config/database.js';

/**
 * DeadlinesRepository — the only place in the app that talks to Prisma
 * for deadline CRUD.
 *
 * Repositories return raw Prisma rows/records — never the frontend-facing
 * nested shape. That reshaping is models/mappers/deadlines.mapper.js's
 * job, called from the service layer.
 *
 * Every read/write that targets a specific record is scoped by `userId`
 * (either in the `where` clause directly, or via the `*ForUser` /
 * `*IdForUser` naming convention used elsewhere in the app, e.g.
 * repositories/dailyMissions.repository.js) — a user can only ever
 * read/write their own deadlines.
 */
class DeadlinesRepository {
  /** @param {string} userId */
  async findByUserId(userId) {
    return prisma.deadline.findMany({
      where: { userId },
      orderBy: { date: 'asc' },
    });
  }

  /** @param {string} userId @param {string} id */
  async findByIdForUser(userId, id) {
    return prisma.deadline.findFirst({ where: { id, userId } });
  }

  /** @param {object} data */
  async create(data) {
    return prisma.deadline.create({ data });
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @param {object} data
   * @returns {Promise<object|null>} the updated row, or null if no row
   *   matched (either it doesn't exist or belongs to another user)
   */
  async updateForUser(userId, id, data) {
    const { count } = await prisma.deadline.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.deadline.findUnique({ where: { id } });
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @returns {Promise<boolean>} whether a row was actually deleted
   */
  async deleteForUser(userId, id) {
    const { count } = await prisma.deadline.deleteMany({ where: { id, userId } });
    return count > 0;
  }
}

export const deadlinesRepository = new DeadlinesRepository();
