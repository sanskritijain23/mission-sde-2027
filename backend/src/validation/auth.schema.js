import { z } from 'zod';

/**
 * Normalizes email consistently at the validation boundary — trimmed and
 * lowercased — so `Foo@Bar.com` and `foo@bar.com ` are always treated as
 * the same account, for both the uniqueness check on register and the
 * lookup on login.
 *
 * Exported so other domains (e.g. `validation/user.schema.js`'s profile
 * update) normalize email identically instead of drifting.
 */
export const emailField = z
  .string()
  .trim()
  .email('Must be a valid email address')
  .toLowerCase();

/**
 * The project's one password strength rule. Exported so
 * `validation/user.schema.js`'s password-change schema validates new
 * passwords identically instead of duplicating (and risking drifting
 * from) this rule.
 */
export const passwordField = z.string().min(8, 'Password must be at least 8 characters');

export const registerSchema = z.object({
  email: emailField,
  password: passwordField,
  name: z.string().trim().min(1, 'Name is required').max(100),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
});
