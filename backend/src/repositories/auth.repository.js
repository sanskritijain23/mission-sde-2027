import { prisma } from '../config/database.js';

/**
 * AuthRepository — the only place that queries the `users` and
 * `refresh_tokens` tables directly.
 *
 * Password hashing/comparison and refresh-token verification/rotation
 * logic live in AuthService, not here — this layer only ever does plain
 * Prisma reads/writes.
 */
class AuthRepository {
  /** @param {string} email - already normalized (trimmed/lowercased) by the Zod schema */
  async findUserByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  }

  /** @param {string} id */
  async findUserById(id) {
    return prisma.user.findUnique({ where: { id } });
  }

  /** @param {{ email: string, passwordHash: string, name: string }} data */
  async createUser(data) {
    return prisma.user.create({ data });
  }

  /**
   * Creates a user and runs caller-supplied bootstrap work in the same
   * transaction. If bootstrap fails, the user row is rolled back too.
   * @param {{ email: string, passwordHash: string, name: string }} data
   * @param {(tx: object, user: object) => Promise<void>} bootstrap
   */
  async createUserWithBootstrap(data, bootstrap) {
  return prisma.$transaction(
    async (tx) => {
      const user = await tx.user.create({ data });
      await bootstrap(tx, user);
      return user;
    },
    { timeout: 15000 }
  );
}

  /** @param {{ userId: string, tokenHash: string, expiresAt: Date }} data */
  async storeRefreshToken(data) {
    return prisma.refreshToken.create({ data });
  }

  /** @param {string} tokenHash */
  async findRefreshTokenByHash(tokenHash) {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  /**
   * Marks a stored refresh token revoked (soft delete, preserving the
   * row as an audit trail rather than hard-deleting it). Uses
   * `updateMany` scoped to `revokedAt: null` rather than `update`, so
   * calling this twice on the same hash (e.g. a double logout, or a
   * reused/rotated token) is a safe no-op instead of a Prisma "record
   * not found" throw.
   * @param {string} tokenHash
   * @returns {Promise<boolean>} true if a token was actually revoked just now
   */
  async revokeRefreshToken(tokenHash) {
    const result = await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count > 0;
  }
}

export const authRepository = new AuthRepository();
