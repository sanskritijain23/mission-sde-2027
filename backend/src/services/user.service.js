import bcrypt from 'bcrypt';
import { userRepository } from '../repositories/user.repository.js';
import { toUserResponse } from '../models/mappers/user.mapper.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * UserService — business logic for the authenticated user's own
 * profile/account. Every method is scoped by the `userId` the controller
 * pulls off `req.user.id` (set by `requireAuth`), so a caller can only
 * ever read/change/delete their own account — there is no "look up by
 * arbitrary id" path anywhere in this class.
 */
class UserService {
  /** @param {string} userId */
  async getMe(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return toUserResponse(user);
  }

  /**
   * @param {string} userId
   * @param {object} input - validated `updateUserProfileSchema` output
   */
  async updateProfile(userId, input) {
    const { email, joinedDate, ...rest } = input;
    const data = { ...rest };

    if (email !== undefined) {
      await this.#assertEmailAvailable(userId, email);
      data.email = email;
    }

    if (joinedDate !== undefined) {
      data.joinedDate = new Date(joinedDate);
    }

    const user = await userRepository.updateProfile(userId, data);
    return toUserResponse(user);
  }

  /**
   * @param {string} userId
   * @param {{ currentPassword: string, newPassword: string }} input
   */
  async changePassword(userId, { currentPassword, newPassword }) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw ApiError.unauthorized('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
    // Revokes every existing refresh token for this user in the same
    // transaction as the password change — never exposes whether any
    // token rows actually existed, just that the operation succeeded.
    await userRepository.updatePasswordAndRevokeTokens(userId, passwordHash);
  }

  /** @param {string} userId */
  async deleteAccount(userId) {
    await userRepository.deleteUser(userId);
    // Prisma's cascading FKs (schema.prisma) remove every owned row —
    // refresh tokens, stats, progress data, resume content, etc. — as
    // part of this same delete.
  }

  /**
   * Friendly pre-check before hitting the DB's unique constraint: only
   * runs when the email is actually changing, and only flags a conflict
   * when the match belongs to a *different* user (so re-submitting your
   * own current email is never treated as a duplicate). The `@unique`
   * constraint on `User.email` remains the final authority — a race
   * between this check and the write still surfaces as a 409 via
   * `errorHandler.middleware.js`'s Prisma P2002 translation.
   * @param {string} userId
   * @param {string} email - already normalized by the Zod schema
   */
  async #assertEmailAvailable(userId, email) {
    const existing = await userRepository.findByEmail(email);
    if (existing && existing.id !== userId) {
      throw ApiError.conflict('An account with this email already exists');
    }
  }
}

export const userService = new UserService();
