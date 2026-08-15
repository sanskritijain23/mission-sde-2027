import { prisma } from '../config/database.js';

/**
 * DevelopmentRoadmapRepository — the only place in the app that talks to
 * Prisma for the Development Roadmap domain (dev_roadmap_items /
 * dev_roadmap_projects / dev_roadmap_goals).
 *
 * Repositories return raw Prisma rows — never the frontend-facing nested
 * shape. That reshaping is models/mappers/developmentRoadmap.mapper.js's
 * job, called from the service layer (same split as csCore.repository.js
 * / dsaJourney.repository.js).
 */
class DevelopmentRoadmapRepository {
  /**
   * All roadmap items for a user (frontend/backend/tools sections
   * together), in stored order. The mapper groups these by `section`.
   * @param {string} userId
   */
  async findItemsByUserId(userId) {
    return prisma.devRoadmapItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateItemForUser(userId, id, data) {
    const { count } = await prisma.devRoadmapItem.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.devRoadmapItem.findFirst({ where: { id, userId } });
  }

  /**
   * Projects built, in stored order.
   * @param {string} userId
   */
  async findProjectsByUserId(userId) {
    return prisma.devRoadmapProject.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** @param {string} userId @param {string} name */
  async findProjectByNameForUser(userId, name) {
    return prisma.devRoadmapProject.findFirst({ where: { userId, name } });
  }

  /** @param {string} userId @param {object} data */
  async createProject(userId, data) {
    return prisma.devRoadmapProject.create({ data: { ...data, userId } });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateProjectForUser(userId, id, data) {
    const { count } = await prisma.devRoadmapProject.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.devRoadmapProject.findFirst({ where: { id, userId } });
  }

  /** @param {string} userId @param {string} id */
  async deleteProjectForUser(userId, id) {
    const result = await prisma.devRoadmapProject.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  /**
   * Free-text upcoming goals, in stored order.
   * @param {string} userId
   */
  async findGoalsByUserId(userId) {
    return prisma.devRoadmapGoal.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** @param {string} userId @param {{ text: string }} data */
  async createGoal(userId, data) {
    return prisma.devRoadmapGoal.create({ data: { ...data, userId } });
  }

  /** @param {string} userId @param {string} id @param {{ text?: string }} data */
  async updateGoalForUser(userId, id, data) {
    const { count } = await prisma.devRoadmapGoal.updateMany({
      where: { id, userId },
      data,
    });
    if (count === 0) return null;
    return prisma.devRoadmapGoal.findFirst({ where: { id, userId } });
  }

  /** @param {string} userId @param {string} id */
  async deleteGoalForUser(userId, id) {
    const result = await prisma.devRoadmapGoal.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }
}

export const developmentRoadmapRepository = new DevelopmentRoadmapRepository();
