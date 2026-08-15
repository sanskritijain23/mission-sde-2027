import { resumeRepository } from '../repositories/resume.repository.js';
import {
  toResumeResponse,
  toSectionResponse,
  toImprovementResponse,
  toVersionResponse,
} from '../models/mappers/resume.mapper.js';
import { ApiError } from '../utils/ApiError.js';
import { isScoreInRange, SCORE_MIN, SCORE_MAX } from '../utils/resumeConstants.js';

/**
 * ResumeService — all business logic for the Resume Center domain.
 *
 * Ownership isolation: every method takes `userId` and every repository
 * call is scoped by it (updateSectionForUser / deleteVersionForUser /
 * etc. all filter by userId at the query level), so a user can never
 * read, edit, or delete another user's resume content — an unmatched id
 * always surfaces as 404, never a leak of another user's data.
 */
class ResumeService {
  /** @param {string} userId */
  async getView(userId) {
    const record = await resumeRepository.findViewByUserId(userId);
    return toResumeResponse(record);
  }

  // ---------------------------------------------------------------------
  // Profile
  // ---------------------------------------------------------------------

  /**
   * @param {string} userId
   * @param {object} input - validated updateProfileSchema output
   */
  async updateProfile(userId, input) {
    const { skills, ...profileFields } = input;
    const hasProfileFields = Object.keys(profileFields).length > 0;

    await Promise.all([
      hasProfileFields ? resumeRepository.upsertProfile(userId, profileFields) : Promise.resolve(),
      skills !== undefined ? resumeRepository.replaceSkills(userId, skills) : Promise.resolve(),
    ]);

    const record = await resumeRepository.findViewByUserId(userId);
    return toResumeResponse(record);
  }

  // ---------------------------------------------------------------------
  // Scores
  // ---------------------------------------------------------------------

  /**
   * @param {string} userId
   * @param {{overall?: number, ats?: number, impact?: number, completeness?: number}} input
   */
  async updateScores(userId, input) {
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined) this.#assertScoreInRange(key, value);
    }
    const score = await resumeRepository.upsertScores(userId, input);
    return {
      overall: score.overall,
      ats: score.ats,
      impact: score.impact,
      completeness: score.completeness,
    };
  }

  // ---------------------------------------------------------------------
  // Sections
  // ---------------------------------------------------------------------

  /**
   * @param {string} userId
   * @param {{name: string, status: string, score: number}} input
   */
  async createSection(userId, input) {
    this.#assertScoreInRange('score', input.score);
    await this.#assertSectionNameAvailable(userId, input.name);

    const row = await resumeRepository.createSection(userId, input);
    return toSectionResponse(row);
  }

  /**
   * @param {string} userId
   * @param {string} id
   * @param {object} input
   */
  async updateSection(userId, id, input) {
    if (input.score !== undefined) this.#assertScoreInRange('score', input.score);
    if (input.name !== undefined) await this.#assertSectionNameAvailable(userId, input.name, id);

    const row = await resumeRepository.updateSectionForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Resume section not found');
    }
    return toSectionResponse(row);
  }

  /** @param {string} userId @param {string} id */
  async deleteSection(userId, id) {
    const deleted = await resumeRepository.deleteSectionForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Resume section not found');
    }
  }

  // ---------------------------------------------------------------------
  // Improvements
  // ---------------------------------------------------------------------

  /** @param {string} userId @param {{text: string}} input */
  async createImprovement(userId, input) {
    const row = await resumeRepository.createImprovement(userId, input);
    return toImprovementResponse(row);
  }

  /** @param {string} userId @param {string} id */
  async deleteImprovement(userId, id) {
    const deleted = await resumeRepository.deleteImprovementForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Resume improvement not found');
    }
  }

  // ---------------------------------------------------------------------
  // Versions
  // ---------------------------------------------------------------------

  /**
   * @param {string} userId
   * @param {{name: string, version: string, status: string}} input
   */
  async createVersion(userId, input) {
    await this.#assertVersionNameAvailable(userId, input.name);
    const row = await resumeRepository.createVersion(userId, input);
    return toVersionResponse(row);
  }

  /**
   * Partial update. When `input.status` is 'Active', the repository
   * deactivates the previously-Active version in the same transaction —
   * see ResumeRepository.updateVersionForUser.
   * @param {string} userId
   * @param {string} id
   * @param {object} input
   */
  async updateVersion(userId, id, input) {
    if (input.name !== undefined) await this.#assertVersionNameAvailable(userId, input.name, id);

    const row = await resumeRepository.updateVersionForUser(userId, id, input);
    if (!row) {
      throw ApiError.notFound('Resume version not found');
    }
    return toVersionResponse(row);
  }

  /** @param {string} userId @param {string} id */
  async deleteVersion(userId, id) {
    const deleted = await resumeRepository.deleteVersionForUser(userId, id);
    if (!deleted) {
      throw ApiError.notFound('Resume version not found');
    }
  }

  // ---------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------

  /** @private */
  #assertScoreInRange(field, value) {
    if (!isScoreInRange(value)) {
      throw ApiError.badRequest(`${field} must be between ${SCORE_MIN} and ${SCORE_MAX}`);
    }
  }

  /**
   * @param {string} userId
   * @param {string} name
   * @param {string} [excludeId] - when updating, the section's own id is exempt
   * @private
   */
  async #assertSectionNameAvailable(userId, name, excludeId) {
    const existing = await resumeRepository.findSectionByNameForUser(userId, name);
    if (existing && existing.id !== excludeId) {
      throw ApiError.conflict('You already have a resume section with this name');
    }
  }

  /**
   * @param {string} userId
   * @param {string} name
   * @param {string} [excludeId] - when updating, the version's own id is exempt
   * @private
   */
  async #assertVersionNameAvailable(userId, name, excludeId) {
    const existing = await resumeRepository.findVersionByNameForUser(userId, name);
    if (existing && existing.id !== excludeId) {
      throw ApiError.conflict('You already have a resume version with this name');
    }
  }
}

export const resumeService = new ResumeService();
