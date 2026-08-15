import { dailyMissionsRepository } from '../repositories/dailyMissions.repository.js';
import { toTaskResponse, toTaskListResponse, toCategoryListResponse } from '../models/mappers/dailyMissions.mapper.js';
import { buildDefaultTaskRows } from '../utils/dailyMissionDefaults.js';
import { startOfDay } from '../utils/dateMath.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * DailyMissionsService — replaces the frontend's localStorage-backed
 * useDailyTasks hook with real, per-user persistence.
 *
 * Every method is scoped to `userId`; update/delete/toggle additionally
 * re-verify the target row actually belongs to that user before doing
 * anything, so no request can act on another user's task even if an ID
 * were guessed or leaked.
 */
class DailyMissionsService {
  /**
   * Returns the task list for a given date, auto-generating and
   * persisting a default set first if the user has no tasks for that
   * date yet — this replaces the frontend's original
   * `loadTasksForToday()` fallback-to-createDefaultTasks() behavior,
   * just moved server-side so it survives across devices/sessions
   * instead of being tied to one browser's localStorage.
   *
   * @param {string} userId
   * @param {Date} [date] - defaults to today
   */
  async getTasksForDate(userId, date = new Date()) {
    const missionDate = startOfDay(date);
    let rows = await dailyMissionsRepository.findForDate(userId, missionDate);

    if (rows.length === 0) {
      const categories = await dailyMissionsRepository.findAllCategories();
      const defaultRows = buildDefaultTaskRows(userId, categories, missionDate);
      if (defaultRows.length > 0) {
        await dailyMissionsRepository.createMany(defaultRows);
        rows = await dailyMissionsRepository.findForDate(userId, missionDate);
      }
    }

    return toTaskListResponse(rows);
  }

  /**
   * @param {string} userId
   * @param {{ title: string, category: string }} input
   */
  async createTask(userId, input) {
    const row = await dailyMissionsRepository.create({
      userId,
      title: input.title,
      category: input.category,
      completed: false,
      isDefault: false,
      priority: null,
      estimatedMinutes: null,
      xp: 0,
      progressCurrent: 0,
      progressTarget: 100,
      missionDate: startOfDay(new Date()),
    });
    return toTaskResponse(row);
  }

  /**
   * Title-only edit, matching the frontend's editTask(id, title) exactly
   * — category, priority, xp, etc. were never editable through this path.
   * @param {string} userId
   * @param {string} id
   * @param {{ title: string }} input
   */
  async updateTask(userId, id, input) {
    const row = await dailyMissionsRepository.updateForUser(userId, id, {
      title: input.title,
    });
    if (!row) {
      throw ApiError.notFound('Task not found');
    }
    return toTaskResponse(row);
  }

  /** @param {string} userId @param {string} id */
  async deleteTask(userId, id) {
    const deleted = await dailyMissionsRepository.deleteForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Task not found');
    }
  }

  /**
   * Flips `completed`, keeping progressCurrent in sync (0 or
   * progressTarget) so the Dashboard's summary widget — which reads the
   * same table — stays consistent with the real, binary task model
   * rather than exposing a partial-progress concept the frontend's
   * actual task editor never supported.
   * @param {string} userId
   * @param {string} id
   */
  async toggleTask(userId, id) {
    const existing = await dailyMissionsRepository.findByIdForUser(userId, id);
    if (!existing) {
      throw ApiError.notFound('Task not found');
    }

    const completed = !existing.completed;
    const row = await dailyMissionsRepository.updateForUser(userId, id, {
      completed,
      progressCurrent: completed ? existing.progressTarget : 0,
    });
    return toTaskResponse(row);
  }

  /** Global config — same for every user, not scoped by userId. */
  async getCategories() {
    const rows = await dailyMissionsRepository.findAllCategories();
    return toCategoryListResponse(rows);
  }
}

export const dailyMissionsService = new DailyMissionsService();
