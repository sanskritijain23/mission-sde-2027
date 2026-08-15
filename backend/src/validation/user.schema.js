import { z } from 'zod';
import { emailField, passwordField } from './auth.schema.js';

/**
 * Profile fields a user may PATCH on their own account.
 *
 * `email` reuses the exact same `emailField` Auth uses (trim + lowercase),
 * so an email changed here normalizes identically to one set at
 * registration — no drift between the two entry points.
 *
 * `.trim()` on every free-text field rejects whitespace-only values (a
 * bare `.min(1)` would accept `"   "`); `name`'s existing `.min(1)` combined
 * with `.trim()` makes an empty-after-trim string fail validation instead
 * of silently persisting blank.
 *
 * `avatarUrl` stays nullable-only (clearing it back to "no avatar" is a
 * legitimate update); other optional text fields simply omit-to-leave-
 * unchanged, matching `updateProfile`'s partial-update semantics.
 *
 * This is an explicit allowlist, not a passthrough — any field not listed
 * here (id, passwordHash, level, xp, streaks, overallProgress,
 * createdAt/updatedAt, ...) is stripped by Zod's default behavior and can
 * never be mass-assigned through this endpoint.
 */
export const updateUserProfileSchema = z
  .object({
    name: z.string().trim().min(1, 'Name cannot be blank').max(100).optional(),
    email: emailField.optional(),
    title: z.string().trim().max(150).optional(),
    avatarUrl: z.string().url().nullable().optional(),
    targetRole: z.string().trim().max(150).optional(),
    targetCompany: z.string().trim().max(150).optional(),
    // "Journey start date" in the product surface — maps to User.joinedDate.
    joinedDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'joinedDate must be an ISO date (YYYY-MM-DD)')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

/**
 * Reuses Auth's exact `passwordField` rule for `newPassword`, so a
 * password set here would have been equally acceptable at registration
 * (and vice versa) — one password policy, enforced in one place.
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordField,
});
