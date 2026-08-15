import { dsaJourneyRepository } from '../repositories/dsaJourney.repository.js';
import {
  mapProblem,
  mapTarget,
  mapTopic,
  toDsaJourneyResponse,
} from '../models/mappers/dsaJourney.mapper.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * DsaJourneyService — all business logic for DSA Journey progress,
 * topics, problems, and targets lives here.
 *
 * getView() composes everything the DSA Journey page needs in one call,
 * mirroring DashboardService.getView()'s pattern. Every repository call
 * is scoped to `userId`, so a user can only ever see their own DSA data.
 */
class DsaJourneyService {
  /** @param {string} userId */
  async getView(userId) {
    const [overview, totalProblemsSolved, difficultyGroups, topics, recentProblems, targets] =
      await Promise.all([
        dsaJourneyRepository.findOverviewByUserId(userId),
        dsaJourneyRepository.countSolvedByUserId(userId),
        dsaJourneyRepository.countByDifficultyForUser(userId),
        dsaJourneyRepository.findTopicsByUserId(userId),
        dsaJourneyRepository.findRecentProblemsByUserId(userId),
        dsaJourneyRepository.findTargetsByUserId(userId),
      ]);

    return toDsaJourneyResponse({
      overview,
      totalProblemsSolved,
      difficultyGroups,
      topics,
      recentProblems,
      targets,
    });
  }

  async updateOverview(userId, input) {
    const row = await dsaJourneyRepository.updateOverviewForUser(userId, input);
    return {
      currentGoalTarget: row.currentGoalTarget,
      problemsSolvedTarget: row.problemsSolvedTarget,
    };
  }

  async createProblem(userId, input) {
    const topic = await dsaJourneyRepository.findTopicByIdForUser(userId, input.topicId);
    if (!topic) {
      throw ApiError.notFound('Topic not found');
    }

    const row = await dsaJourneyRepository.createProblem(userId, input);
    return mapProblem(row);
  }

  async updateProblem(userId, id, input) {
    if (input.topicId !== undefined) {
      const topic = await dsaJourneyRepository.findTopicByIdForUser(userId, input.topicId);
      if (!topic) {
        throw ApiError.notFound('Topic not found');
      }
    }

    const row = await dsaJourneyRepository.updateProblemForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Problem not found');
    }
    return mapProblem(row);
  }

  async deleteProblem(userId, id) {
    const deleted = await dsaJourneyRepository.deleteProblemForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Problem not found');
    }
  }

  async updateTopic(userId, id, input) {
    const row = await dsaJourneyRepository.updateTopicForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Topic not found');
    }
    return mapTopic(row);
  }

  async createTarget(userId, input) {
    const row = await dsaJourneyRepository.createTarget(userId, input);
    return mapTarget(row);
  }

  async updateTarget(userId, id, input) {
    const row = await dsaJourneyRepository.updateTargetForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Target not found');
    }
    return mapTarget(row);
  }

  async deleteTarget(userId, id) {
    const deleted = await dsaJourneyRepository.deleteTargetForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Target not found');
    }
  }
}

export const dsaJourneyService = new DsaJourneyService();
