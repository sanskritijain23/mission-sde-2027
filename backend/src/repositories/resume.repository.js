import { prisma } from '../config/database.js';

/**
 * ResumeRepository — the only place in the app that talks to Prisma
 * for resume center content.
 *
 * Repositories return raw Prisma rows/records — never the frontend-facing
 * nested shape. That reshaping is models/mappers/resume.mapper.js's job,
 * called from the service layer.
 */
class ResumeRepository {
  // ---------------------------------------------------------------------
  // Composed view
  // ---------------------------------------------------------------------

  /** @param {string} userId */
  async findViewByUserId(userId) {
    const [profile, score, sections, skills, improvements, versions] = await Promise.all([
      prisma.resumeProfile.findUnique({ where: { userId } }),
      prisma.resumeScore.findUnique({ where: { userId } }),
      prisma.resumeSection.findMany({ where: { userId }, orderBy: { order: 'asc' } }),
      prisma.resumeSkill.findMany({ where: { userId }, orderBy: { order: 'asc' } }),
      prisma.resumeImprovement.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      prisma.resumeVersion.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
    ]);
    return { profile, score, sections, skills, improvements, versions };
  }

  // ---------------------------------------------------------------------
  // Profile
  // ---------------------------------------------------------------------

  /**
   * Creates the profile row on first write, otherwise patches it.
   * @param {string} userId
   * @param {object} data - partial ResumeProfile fields
   */
  async upsertProfile(userId, data) {
    return prisma.resumeProfile.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  }

  /**
   * Replaces this user's entire skill list, preserving the given order.
   * Runs delete + recreate inside one transaction so the list is never
   * observed half-updated.
   * @param {string} userId
   * @param {string[]} skills
   */
  async replaceSkills(userId, skills) {
    const unique = [...new Set(skills)];
    return prisma.$transaction(async (tx) => {
      await tx.resumeSkill.deleteMany({ where: { userId } });
      if (unique.length > 0) {
        await tx.resumeSkill.createMany({
          data: unique.map((skill, order) => ({ userId, skill, order })),
        });
      }
      return tx.resumeSkill.findMany({ where: { userId }, orderBy: { order: 'asc' } });
    });
  }

  // ---------------------------------------------------------------------
  // Scores
  // ---------------------------------------------------------------------

  /**
   * Creates the score row (defaulting unspecified fields to 0) on first
   * write, otherwise patches only the given fields.
   * @param {string} userId
   * @param {{overall?: number, ats?: number, impact?: number, completeness?: number}} data
   */
  async upsertScores(userId, data) {
    return prisma.resumeScore.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  }

  // ---------------------------------------------------------------------
  // Sections
  // ---------------------------------------------------------------------

  /** @param {string} userId @param {string} name */
  async findSectionByNameForUser(userId, name) {
    return prisma.resumeSection.findFirst({ where: { userId, name } });
  }

  /** @param {string} userId @param {object} data */
  async createSection(userId, data) {
    const count = await prisma.resumeSection.count({ where: { userId } });
    return prisma.resumeSection.create({ data: { userId, order: count, ...data } });
  }

  /** @param {string} userId @param {string} id @param {object} data */
  async updateSectionForUser(userId, id, data) {
    const result = await prisma.resumeSection.updateMany({ where: { id, userId }, data });
    if (result.count === 0) return null;
    return prisma.resumeSection.findFirst({ where: { id, userId } });
  }

  /** @param {string} userId @param {string} id */
  async deleteSectionForUser(userId, id) {
    const result = await prisma.resumeSection.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  // ---------------------------------------------------------------------
  // Improvements
  // ---------------------------------------------------------------------

  /** @param {string} userId @param {object} data */
  async createImprovement(userId, data) {
    return prisma.resumeImprovement.create({ data: { userId, ...data } });
  }

  /** @param {string} userId @param {string} id */
  async deleteImprovementForUser(userId, id) {
    const result = await prisma.resumeImprovement.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  // ---------------------------------------------------------------------
  // Versions
  // ---------------------------------------------------------------------

  /** @param {string} userId @param {string} name */
  async findVersionByNameForUser(userId, name) {
    return prisma.resumeVersion.findFirst({ where: { userId, name } });
  }

  /**
   * Creating a version as Active deactivates any currently-Active version
   * for this user first (set to 'Draft', so it stays editable rather than
   * being implicitly archived), all inside one transaction.
   * @param {string} userId @param {object} data
   */
  async createVersion(userId, data) {
    return prisma.$transaction(async (tx) => {
      if (data.status === 'Active') {
        await tx.resumeVersion.updateMany({
          where: { userId, status: 'Active' },
          data: { status: 'Draft' },
        });
      }
      return tx.resumeVersion.create({ data: { userId, ...data } });
    });
  }

  /**
   * Partial update. When `data.status` is set to 'Active', every other
   * Active version for this user is deactivated (set back to 'Draft') in
   * the same transaction first, so at most one version is ever Active.
   * @param {string} userId
   * @param {string} id
   * @param {object} data
   */
  async updateVersionForUser(userId, id, data) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.resumeVersion.findFirst({ where: { id, userId } });
      if (!existing) return null;

      if (data.status === 'Active') {
        await tx.resumeVersion.updateMany({
          where: { userId, status: 'Active', NOT: { id } },
          data: { status: 'Draft' },
        });
      }

      return tx.resumeVersion.update({ where: { id }, data });
    });
  }

  /** @param {string} userId @param {string} id */
  async deleteVersionForUser(userId, id) {
    const result = await prisma.resumeVersion.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }
}

export const resumeRepository = new ResumeRepository();
