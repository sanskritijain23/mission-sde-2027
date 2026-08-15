import { createHash } from 'node:crypto';

/**
 * Deterministic SHA-256 hash of a refresh token, used as the DB lookup
 * key in RefreshToken.tokenHash.
 *
 * This intentionally does NOT use bcrypt, unlike password hashing in
 * AuthService:
 *
 *   - Passwords are low-entropy, human-chosen secrets. bcrypt is slow
 *     and salted *on purpose*, so brute-forcing a leaked hash is
 *     computationally expensive, and salting means the same password
 *     never produces the same hash twice. Verifying a password means
 *     "check this one candidate against one known hash" — bcrypt.compare
 *     is built for exactly that.
 *   - Refresh tokens are high-entropy, server-generated random values
 *     (a signed JWT with a random signature), not something a human
 *     picks. Verifying a refresh token means "does a row with this exact
 *     hash exist in the table" — an O(1) equality lookup — which bcrypt
 *     cannot do at all (its random per-call salt means hashing the same
 *     input twice gives two different outputs, so it's unusable as a
 *     lookup key). A fast, deterministic digest is both sufficient
 *     (the token itself already supplies the entropy) and required
 *     (lookup-by-hash only works if hashing is deterministic).
 *
 * @param {string} token
 * @returns {string} lowercase hex digest
 */
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
