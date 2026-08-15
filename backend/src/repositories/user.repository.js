import { prisma } from '../config/database.js';

/**
 * UserRepository — the only place in the app that talks to Prisma for
 * the authenticated user's own profile/account (as distinct from
 * `auth.repository.js`, which owns register/login/refresh-token
 * plumbing against the same `users` table).
 *
 * Repositories return raw Prisma rows — never the frontend-facing
 * shape. That reshaping is `models/mappers/user.mapper.js`'s job,
 * called from `UserService`.
 */
class UserRepository {
  /** @param {string} id */
  async findById(id) {
    return prisma.user.findUnique({ where: { id } });
  }

  /** @param {string} email - already normalized (trimmed/lowercased) by the Zod schema */
  async findByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  }

  /**
   * Partial update of allowlisted profile fields. `data` is expected to
   * already be exactly the safe, validated fields to change — this layer
   * does no further filtering, that's `UserService`'s job.
   * @param {string} id
   * @param {object} data
   */
  async updateProfile(id, data) {
    return prisma.user.update({ where: { id }, data });
  }

  /**
   * Sets a new `passwordHash` and revokes every one of this user's
   * existing refresh tokens in a single transaction, so the two never
   * observably happen out of step (a crash between them could otherwise
   * leave old sessions valid against a password that no longer matches).
   * @param {string} id
   * @param {string} passwordHash
   */
  async updatePasswordAndRevokeTokens(id, passwordHash) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({ where: { id }, data: { passwordHash } });
      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return user;
    });
  }

  /**
   * Deletes the user row. Every owned child row (refresh tokens, stats,
   * progress data, resume content, etc.) is declared `onDelete: Cascade`
   * in `schema.prisma`, so Postgres removes them as part of the same
   * delete — no manual per-table cleanup needed here.
   * @param {string} id
   */
  async deleteUser(id) {
    return prisma.user.delete({ where: { id } });
  }
}

export const userRepository = new UserRepository();
