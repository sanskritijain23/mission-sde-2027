import bcrypt from 'bcrypt';
import { authRepository } from '../repositories/auth.repository.js';
import { toUserResponse } from '../models/mappers/user.mapper.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken, decodeToken } from '../utils/jwt.js';
import { hashToken } from '../utils/tokenHash.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { userBootstrapService } from './userBootstrap.service.js';

/** Neutral message for both "email doesn't exist" and "wrong password" — never reveals which. */
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';
/** Neutral message for every way a refresh token can fail to be usable. */
const INVALID_REFRESH_TOKEN_MESSAGE = 'Refresh token is no longer valid';

/**
 * AuthService — registration, login, refresh, and logout.
 *
 * Ownership isolation for tokens: refresh() cross-checks that the
 * decoded JWT's `sub` matches the stored token row's `userId` before
 * trusting it, so a structurally-valid-but-mismatched pairing can never
 * authenticate as someone else.
 */
class AuthService {
  /** @param {{ email: string, password: string, name: string }} input - email already normalized by the Zod schema */
  async register(input) {
    const existing = await authRepository.findUserByEmail(input.email);
    if (existing) {
      throw ApiError.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
    const user = await authRepository.createUserWithBootstrap(
      {
        email: input.email,
        passwordHash,
        name: input.name,
      },
      (tx, createdUser) => userBootstrapService.bootstrapNewUser(tx, createdUser)
    );

    return this.#issueTokens(user);
  }

  /**
   * Unknown email and incorrect password return the identical error —
   * same message, same status code, same shape — so a caller can never
   * distinguish "no such account" from "wrong password" (no account
   * enumeration).
   * @param {{ email: string, password: string }} input - email already normalized by the Zod schema
   */
  async login(input) {
    const user = await authRepository.findUserByEmail(input.email);
    if (!user) {
      throw ApiError.unauthorized(INVALID_CREDENTIALS_MESSAGE);
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw ApiError.unauthorized(INVALID_CREDENTIALS_MESSAGE);
    }

    return this.#issueTokens(user);
  }

  /**
   * Refresh rotation: verify -> look up stored hash -> revoke the used
   * token -> issue and persist a brand new access+refresh pair. The
   * token just presented is revoked unconditionally before a new one is
   * issued, so replaying the same refresh token twice always fails on
   * the second attempt (whether that replay is the legitimate client
   * retrying or an attacker who intercepted it).
   * @param {string|undefined} rawRefreshToken
   */
  async refresh(rawRefreshToken) {
    if (!rawRefreshToken) {
      throw ApiError.unauthorized(INVALID_REFRESH_TOKEN_MESSAGE);
    }

    let payload;
    try {
      payload = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw ApiError.unauthorized(INVALID_REFRESH_TOKEN_MESSAGE);
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = await authRepository.findRefreshTokenByHash(tokenHash);

    const isUsable =
      stored && !stored.revokedAt && stored.expiresAt > new Date() && stored.userId === payload.sub;
    if (!isUsable) {
      throw ApiError.unauthorized(INVALID_REFRESH_TOKEN_MESSAGE);
    }

    const user = await authRepository.findUserById(payload.sub);
    if (!user) {
      throw ApiError.unauthorized(INVALID_REFRESH_TOKEN_MESSAGE);
    }

    // Rotate: the presented token is spent the moment it's used, whether
    // or not anything below this line succeeds.
    await authRepository.revokeRefreshToken(tokenHash);

    return this.#issueTokens(user);
  }

  /**
   * Revokes the submitted refresh token. Idempotent/safe by design: a
   * missing cookie, an already-revoked token, or a garbled value all
   * resolve the same way (quietly do nothing) rather than throwing or
   * revealing which case it was.
   * @param {string|undefined} rawRefreshToken
   */
  async logout(rawRefreshToken) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await authRepository.revokeRefreshToken(tokenHash);
  }

  /** @param {string} userId */
  async getCurrentUser(userId) {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return toUserResponse(user);
  }

  /**
   * Shared by register/login/refresh — signs a fresh access+refresh
   * pair and persists only the new refresh token's hash (never the
   * plaintext token itself).
   * @param {{ id: string, email: string }} user
   */
  async #issueTokens(user) {
    const accessToken = signAccessToken({ sub: user.id, email: user.email });
    const refreshToken = signRefreshToken({ sub: user.id });

    const { exp } = decodeToken(refreshToken);
    await authRepository.storeRefreshToken({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(exp * 1000),
    });

    return { accessToken, refreshToken, user: toUserResponse(user) };
  }
}

export const authService = new AuthService();
