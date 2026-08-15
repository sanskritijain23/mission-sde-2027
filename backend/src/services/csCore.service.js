import { csCoreRepository } from '../repositories/csCore.repository.js';
import {
  mapGoal,
  mapSubject,
  mapTopic,
  toCsCoreResponse,
} from '../models/mappers/csCore.mapper.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * CsCoreService — all business logic for CS Core Academy subjects and
 * topics lives here.
 *
 * getView() composes everything the CS Core Academy page needs in one
 * call, mirroring DsaJourneyService.getView()'s pattern. Every repository
 * call is scoped to `userId`, so a user can only ever see their own CS
 * Core data.
 */
class CsCoreService {
  /** @param {string} userId */
  async getView(userId) {
    const [subjects, goals] = await Promise.all([
      csCoreRepository.findSubjectsByUserId(userId),
      csCoreRepository.findGoalsByUserId(userId),
    ]);

    return toCsCoreResponse({ subjects, goals });
  }

  async updateTopicStatus(userId, id, status) {
    const row = await csCoreRepository.updateTopicStatusForUser(userId, id, status);
    if (!row) {
      throw ApiError.notFound('Topic not found');
    }
    return mapTopic(row);
  }

  async updateSubjectProgress(userId, id, input) {
    const row = await csCoreRepository.updateSubjectForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Subject not found');
    }
    return mapSubject(row);
  }

  async createGoal(userId, input) {
    const row = await csCoreRepository.createGoal(userId, input);
    return mapGoal(row);
  }

  async updateGoal(userId, id, input) {
    const row = await csCoreRepository.updateGoalForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Goal not found');
    }
    return mapGoal(row);
  }

  async deleteGoal(userId, id) {
    const deleted = await csCoreRepository.deleteGoalForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Goal not found');
    }
  }
}

export const csCoreService = new CsCoreService();
