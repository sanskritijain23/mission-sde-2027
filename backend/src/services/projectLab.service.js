import { projectLabRepository } from '../repositories/projectLab.repository.js';
import {
  toProjectLabResponse,
  toProjectResponse,
} from '../models/mappers/projectLab.mapper.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * ProjectLabService — all business logic for the Project Lab domain.
 *
 * Ownership isolation: every method takes `userId` and every repository
 * call is scoped by it (findProjectByIdForUser / updateForUser /
 * deleteForUser all filter by userId at the query level), so a user can
 * never read, edit, or delete another user's project — an unmatched id
 * always surfaces as 404, never a leak of another user's data.
 */
class ProjectLabService {
  /** @param {string} userId */
  async getView(userId) {
    const [projects, learningStack] = await Promise.all([
      projectLabRepository.findProjectsByUserId(userId),
      projectLabRepository.findLearningStackByUserId(userId),
    ]);
    return toProjectLabResponse({ projects, learningStack });
  }

  /**
   * @param {string} userId
   * @param {{ title: string, description?: string, status: string, tech: string[], githubUrl?: string|null, liveUrl?: string|null, isFeatured?: boolean }} input
   */
  async createProject(userId, input) {
    await this.#assertTitleAvailable(userId, input.title);

    const row = await projectLabRepository.create(userId, {
      title: input.title,
      description: input.description ?? null,
      status: input.status,
      tech: input.tech ?? [],
      githubUrl: input.githubUrl ?? null,
      liveUrl: input.liveUrl ?? null,
      isFeatured: input.isFeatured ?? false,
      version: input.version ?? null,
      currentSprint: input.currentSprint ?? null,
      nextMilestone: input.nextMilestone ?? null,
      progressCurrent: input.progressCurrent ?? 0,
      progressTarget: input.progressTarget ?? 100,
    });

    return toProjectResponse(row);
  }

  /**
   * Partial update. If `title` is included and differs from the current
   * title, re-checks the per-user uniqueness constraint before writing.
   * @param {string} userId
   * @param {string} id
   * @param {object} input
   */
  async updateProject(userId, id, input) {
    if (input.title !== undefined) {
      await this.#assertTitleAvailable(userId, input.title, id);
    }

    const data = { ...input };
    if (data.progressCurrent !== undefined) this.#assertProgressInRange(data.progressCurrent);
    if (data.progressTarget !== undefined) this.#assertProgressInRange(data.progressTarget);

    const row = await projectLabRepository.updateForUser(userId, id, data);
    if (!row) {
      throw ApiError.notFound('Project not found');
    }
    return toProjectResponse(row);
  }

  /** @param {string} userId @param {string} id */
  async deleteProject(userId, id) {
    const deleted = await projectLabRepository.deleteForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Project not found');
    }
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @param {number} progressCurrent - validated 0-100 by projectLab.schema.js
   */
  async updateProgress(userId, id, progressCurrent) {
    this.#assertProgressInRange(progressCurrent);

    const row = await projectLabRepository.updateForUser(userId, id, { progressCurrent });
    if (!row) {
      throw ApiError.notFound('Project not found');
    }
    return toProjectResponse(row);
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @param {string} status - one of 'Planned' | 'Building' | 'In Progress' | 'Completed'
   */
  async updateStatus(userId, id, status) {
    const row = await projectLabRepository.updateForUser(userId, id, { status });
    if (!row) {
      throw ApiError.notFound('Project not found');
    }
    return toProjectResponse(row);
  }

  /**
   * @param {string} userId
   * @param {string} title
   * @param {string} [excludeId] - when updating, the project's own id is exempt
   * @private
   */
  async #assertTitleAvailable(userId, title, excludeId) {
    const existing = await projectLabRepository.findProjectByTitleForUser(userId, title);
    if (existing && existing.id !== excludeId) {
      throw ApiError.conflict('You already have a project with this title');
    }
  }

  /** @private */
  #assertProgressInRange(value) {
    if (value < 0 || value > 100) {
      throw ApiError.badRequest('progress must be between 0 and 100');
    }
  }
}

export const projectLabService = new ProjectLabService();
