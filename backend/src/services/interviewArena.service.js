import { interviewArenaRepository } from '../repositories/interviewArena.repository.js';
import {
  mapChecklistItem,
  mapCompany,
  mapPrepArea,
  mapTopic,
  toInterviewArenaResponse,
} from '../models/mappers/interviewArena.mapper.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * InterviewArenaService — all business logic for interview prep areas,
 * target companies, and the interview checklist lives here.
 *
 * getView() composes everything the Interview Arena page needs in one
 * call, mirroring CsCoreService.getView()'s pattern. Every repository
 * call is scoped to `userId`, so a user can only ever see (or modify)
 * their own interview-prep data.
 */
class InterviewArenaService {
  /** @param {string} userId */
  async getView(userId) {
    const [stats, prepAreas, companies, checklist] = await Promise.all([
      interviewArenaRepository.findStatsByUserId(userId),
      interviewArenaRepository.findPrepAreasByUserId(userId),
      interviewArenaRepository.findCompaniesByUserId(userId),
      interviewArenaRepository.findChecklistByUserId(userId),
    ]);

    return toInterviewArenaResponse({ stats, prepAreas, companies, checklist });
  }

  /**
   * Flips (or sets) a checklist item's completion state.
   * @param {string} userId
   * @param {string} id
   * @param {{ completed: boolean }} input
   */
  async updateChecklistItem(userId, id, input) {
    const row = await interviewArenaRepository.updateChecklistItemForUser(userId, id, {
      completed: input.completed,
    });
    if (!row) {
      throw ApiError.notFound('Checklist item not found');
    }
    return mapChecklistItem(row);
  }

  async updatePrepTopicStatus(userId, id, status) {
    const row = await interviewArenaRepository.updatePrepTopicStatusForUser(userId, id, status);
    if (!row) {
      throw ApiError.notFound('Prep topic not found');
    }
    return mapTopic(row);
  }

  async updatePrepArea(userId, id, input) {
    const row = await interviewArenaRepository.updatePrepAreaForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Prep area not found');
    }
    return mapPrepArea(row);
  }

  async createCompany(userId, input) {
    await this.#assertCompanyNameAvailable(userId, input.name);
    const row = await interviewArenaRepository.createCompany(userId, input);
    return mapCompany(row);
  }

  async updateCompany(userId, id, input) {
    if (input.name !== undefined) {
      await this.#assertCompanyNameAvailable(userId, input.name, id);
    }

    const row = await interviewArenaRepository.updateCompanyForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Company not found');
    }
    return mapCompany(row);
  }

  async deleteCompany(userId, id) {
    const deleted = await interviewArenaRepository.deleteCompanyForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Company not found');
    }
  }

  async #assertCompanyNameAvailable(userId, name, excludeId) {
    const existing = await interviewArenaRepository.findCompanyByNameForUser(userId, name);
    if (existing && existing.id !== excludeId) {
      throw ApiError.conflict('You already have a target company with this name');
    }
  }
}

export const interviewArenaService = new InterviewArenaService();
