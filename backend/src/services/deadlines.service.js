import { deadlinesRepository } from '../repositories/deadlines.repository.js';
import { toDeadlineResponse, toDeadlineListResponse } from '../models/mappers/deadlines.mapper.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * DeadlinesService — all business logic for deadline CRUD lives here.
 *
 * Every method is scoped to `userId`; update/delete additionally
 * re-verify (via the repository's `*ForUser` queries) that the target
 * row actually belongs to that user before doing anything, so no request
 * can act on another user's deadline even if an ID were guessed or
 * leaked — a mismatch behaves identically to a nonexistent ID (404),
 * never a 403, so existence is never leaked either.
 */
class DeadlinesService {
  /** @param {string} userId */
  async getView(userId) {
    const rows = await deadlinesRepository.findByUserId(userId);
    return { deadlines: toDeadlineListResponse(rows) };
  }

  /**
   * @param {string} userId
   * @param {{ title: string, date: string, category?: string, type?: string, priority?: string }} input
   */
  async createDeadline(userId, input) {
    const row = await deadlinesRepository.create({
      userId,
      title: input.title,
      date: new Date(`${input.date}T00:00:00.000Z`),
      category: input.category ?? null,
      type: input.type ?? null,
      priority: input.priority ?? null,
    });
    return toDeadlineResponse(row);
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @param {object} input - partial; only provided fields are updated
   */
  async updateDeadline(userId, id, input) {
    const data = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.date !== undefined) data.date = new Date(`${input.date}T00:00:00.000Z`);
    if (input.category !== undefined) data.category = input.category;
    if (input.type !== undefined) data.type = input.type;
    if (input.priority !== undefined) data.priority = input.priority;

    const row = await deadlinesRepository.updateForUser(userId, id, data);
    if (!row) {
      throw ApiError.notFound('Deadline not found');
    }
    return toDeadlineResponse(row);
  }

  /** @param {string} userId @param {string} id */
  async deleteDeadline(userId, id) {
    const deleted = await deadlinesRepository.deleteForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Deadline not found');
    }
  }
}

export const deadlinesService = new DeadlinesService();
