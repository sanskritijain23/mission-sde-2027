import { developmentRoadmapRepository } from '../repositories/developmentRoadmap.repository.js';
import {
  mapGoal,
  mapItem,
  mapProject,
  toDevelopmentRoadmapResponse,
} from '../models/mappers/developmentRoadmap.mapper.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * DevelopmentRoadmapService — all business logic for the Development
 * Roadmap page lives here.
 *
 * getView() composes everything the page needs in one call, mirroring
 * CsCoreService.getView() / DsaJourneyService.getView()'s pattern. Every
 * repository call is scoped to `userId`, so a user can only ever see
 * their own roadmap data.
 */
class DevelopmentRoadmapService {
  /** @param {string} userId */
  async getView(userId) {
    const [items, projects, goals] = await Promise.all([
      developmentRoadmapRepository.findItemsByUserId(userId),
      developmentRoadmapRepository.findProjectsByUserId(userId),
      developmentRoadmapRepository.findGoalsByUserId(userId),
    ]);

    return toDevelopmentRoadmapResponse({ items, projects, goals });
  }

  async updateItem(userId, id, input) {
    const row = await developmentRoadmapRepository.updateItemForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Roadmap item not found');
    }
    return mapItem(row);
  }

  async createProject(userId, input) {
    await this.#assertProjectNameAvailable(userId, input.name);
    const row = await developmentRoadmapRepository.createProject(userId, {
      ...input,
      stack: input.stack ?? null,
    });
    return mapProject(row);
  }

  async updateProject(userId, id, input) {
    if (input.name !== undefined) {
      await this.#assertProjectNameAvailable(userId, input.name, id);
    }
    const row = await developmentRoadmapRepository.updateProjectForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Roadmap project not found');
    }
    return mapProject(row);
  }

  async deleteProject(userId, id) {
    const deleted = await developmentRoadmapRepository.deleteProjectForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Roadmap project not found');
    }
  }

  async createGoal(userId, input) {
    const row = await developmentRoadmapRepository.createGoal(userId, input);
    return mapGoal(row);
  }

  async updateGoal(userId, id, input) {
    const row = await developmentRoadmapRepository.updateGoalForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Roadmap goal not found');
    }
    return mapGoal(row);
  }

  async deleteGoal(userId, id) {
    const deleted = await developmentRoadmapRepository.deleteGoalForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Roadmap goal not found');
    }
  }

  async #assertProjectNameAvailable(userId, name, excludeId) {
    const existing = await developmentRoadmapRepository.findProjectByNameForUser(userId, name);
    if (existing && existing.id !== excludeId) {
      throw ApiError.conflict('You already have a roadmap project with this name');
    }
  }
}

export const developmentRoadmapService = new DevelopmentRoadmapService();
