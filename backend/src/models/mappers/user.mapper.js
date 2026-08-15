import { toISODate } from '../../utils/dateMath.js';

/**
 * Maps a raw `User` Prisma row into the safe, frontend-facing shape
 * returned by every Auth endpoint (register/login/refresh/me) and
 * reusable anywhere else in the app a "current user" needs to be
 * serialized.
 *
 * Never includes `passwordHash`, refresh-token hashes, or any other
 * internal security field — this function is deliberately an allowlist
 * (only the fields listed below are copied over), not a
 * spread-and-delete, so a new sensitive column added to `User` later
 * can't silently leak through here by omission.
 *
 * Note: this is a different, smaller shape than
 * `models/mappers/dashboard.mapper.js`'s internal `mapUser()` — that one
 * additionally computes dashboard-specific fields like `currentDay`
 * (which needs a `today` reference point) and is only ever nested inside
 * the full dashboard view. The two aren't merged, since forcing one
 * shape to serve both call sites would mean either bloating this
 * lightweight auth payload with dashboard-only computed fields, or
 * threading a `today` parameter through every Auth endpoint that has no
 * use for it.
 */
export function toUserResponse(user) {
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl ?? null,
    title: user.title ?? null,
    targetRole: user.targetRole ?? null,
    targetCompany: user.targetCompany ?? null,
    joinedDate: toISODate(user.joinedDate),
    level: user.level,
    xp: user.xp,
    xpToNextLevel: user.xpToNextLevel,
    streakCurrent: user.streakCurrent,
    streakLongest: user.streakLongest,
    overallProgress: user.overallProgress,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
