import { prisma } from '../config/database.js';

/**
 * ProjectLabRepository — the only place in the app that talks to Prisma
 * for project lab entries (projects, their technologies, and the user's
 * separate learning stack).
 *
 * Repositories return raw Prisma rows/records — never the frontend-facing
 * nested shape. That reshaping is models/mappers/projectLab.mapper.js's
 * job, called from the service layer.
 */
const PROJECT_INCLUDE = {
  technologies: {
    orderBy: { order: 'asc' },
    include: { technology: true },
  },
};

class ProjectLabRepository {
  /** @param {string} userId */
  async findProjectsByUserId(userId) {
    return prisma.project.findMany({
      where: { userId },
      include: PROJECT_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });
  }

  /** @param {string} userId */
  async findLearningStackByUserId(userId) {
    return prisma.learningStackItem.findMany({
      where: { userId },
      orderBy: { order: 'asc' },
    });
  }

  /** @param {string} userId @param {string} id */
  async findProjectByIdForUser(userId, id) {
    return prisma.project.findFirst({
      where: { id, userId },
      include: PROJECT_INCLUDE,
    });
  }

  /** @param {string} userId @param {string} title */
  async findProjectByTitleForUser(userId, title) {
    return prisma.project.findFirst({ where: { userId, title } });
  }

  /**
   * Creates a project together with its ordered technology links, all
   * inside one transaction. If `isFeatured` is true, atomically un-features
   * every other project this user has first, so at most one project is
   * ever featured per user.
   * @param {string} userId
   * @param {object} data
   * @param {string[]} data.tech - ordered technology names
   */
  async create(userId, { tech = [], isFeatured = false, ...data }) {
    return prisma.$transaction(async (tx) => {
      if (isFeatured) {
        await tx.project.updateMany({
          where: { userId, isFeatured: true },
          data: { isFeatured: false },
        });
      }

      const project = await tx.project.create({
        data: { ...data, userId, isFeatured },
      });

      await this.#syncTechnologies(tx, project.id, tech);

      return tx.project.findFirst({
        where: { id: project.id },
        include: PROJECT_INCLUDE,
      });
    });
  }

  /**
   * Partial update. Only touches the `technologies` join rows when `tech`
   * is explicitly provided (undefined = leave tech list untouched). When
   * `isFeatured` is set to true, un-features every other project for this
   * user in the same transaction.
   * @param {string} userId
   * @param {string} id
   * @param {object} data
   * @param {string[]} [data.tech]
   */
  async updateForUser(userId, id, { tech, isFeatured, ...data }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.project.findFirst({ where: { id, userId } });
      if (!existing) return null;

      if (isFeatured === true) {
        await tx.project.updateMany({
          where: { userId, isFeatured: true, NOT: { id } },
          data: { isFeatured: false },
        });
      }

      await tx.project.update({
        where: { id },
        data: {
          ...data,
          ...(isFeatured !== undefined ? { isFeatured } : {}),
        },
      });

      if (tech !== undefined) {
        await tx.projectTechnology.deleteMany({ where: { projectId: id } });
        await this.#syncTechnologies(tx, id, tech);
      }

      return tx.project.findFirst({ where: { id }, include: PROJECT_INCLUDE });
    });
  }

  /** @param {string} userId @param {string} id */
  async deleteForUser(userId, id) {
    const result = await prisma.project.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  /**
   * Upserts Technology rows by name and creates ProjectTechnology join
   * rows preserving the given order. Assumes any previous join rows for
   * this project have already been cleared by the caller when replacing.
   * @private
   */
  async #syncTechnologies(tx, projectId, techNames) {
    if (!techNames || techNames.length === 0) return;

    const unique = [...new Set(techNames)];
    const technologies = await Promise.all(
      unique.map((name) =>
        tx.technology.upsert({ where: { name }, update: {}, create: { name } })
      )
    );
    const byName = new Map(technologies.map((t) => [t.name, t]));

    await tx.projectTechnology.createMany({
      data: unique.map((name, index) => ({
        projectId,
        technologyId: byName.get(name).id,
        order: index,
      })),
    });
  }
}

export const projectLabRepository = new ProjectLabRepository();
