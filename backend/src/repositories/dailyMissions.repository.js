import { prisma } from '../config/database.js';

/**
 * DailyMissionsRepository — real Prisma queries for the editable per-day
 * task list (replaces the frontend's old localStorage persistence).
 *
 * The same `daily_missions` table also backs the read-only "Today's
 * Missions" widget on the Dashboard (see repositories/dashboard.repository.js
 * findMissionsForDate) — this is intentional convergence, not a
 * collision: "today's tasks" is one concept, viewed two ways (a full CRUD
 * page here, a summary widget there). progressCurrent/progressTarget stay
 * in sync with `completed` for that reason — see the mapper for how
 * that's kept binary (0 or target) rather than an independently editable
 * percentage, since the real task model has no partial-progress concept.
 *
 * Every query is scoped by `userId` — a user can only ever read/write
 * their own tasks.
 */
class DailyMissionsRepository {
  /**
   * @param {string} userId
   * @param {Date} missionDate - normalized to midnight
   */
  async findForDate(userId, missionDate) {
    return prisma.dailyMission.findMany({
      where: { userId, missionDate },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** @param {string} userId @param {string} id */
  async findByIdForUser(userId, id) {
    return prisma.dailyMission.findFirst({ where: { id, userId } });
  }

  /**
   * @param {string} userId
   * @param {Array<object>} tasks - plain data objects, already shaped for
   *   Prisma's `createMany` input (see service.#buildDefaultTaskRows)
   */
  async createMany(tasks) {
    await prisma.dailyMission.createMany({ data: tasks });
  }

  /** @param {object} data */
  async create(data) {
    return prisma.dailyMission.create({ data });
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @param {object} data
   * @returns {Promise<object|null>} the updated row, or null if no row
   *   matched (either it doesn't exist or belongs to another user)
   */
  async updateForUser(userId, id, data) {
    const { count } = await prisma.dailyMission.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.dailyMission.findUnique({ where: { id } });
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @returns {Promise<boolean>} whether a row was actually deleted
   */
  async deleteForUser(userId, id) {
    const { count } = await prisma.dailyMission.deleteMany({ where: { id, userId } });
    return count > 0;
  }

  /** Global config, not user-scoped — same categories for every user. */
  async findAllCategories() {
    return prisma.taskCategory.findMany({ orderBy: { sortOrder: 'asc' } });
  }
}

export const dailyMissionsRepository = new DailyMissionsRepository();
