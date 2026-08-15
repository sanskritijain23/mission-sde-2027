# User

The authenticated user's own profile and account. Every endpoint below
requires `Authorization: Bearer <accessToken>` and only ever operates
on the caller's own account — there is no `:id` route parameter
anywhere in this domain, so one user's token can never read or change
another user's data.

This domain is deliberately separate from `Auth`
(`services/auth.service.js`, `repositories/auth.repository.js`): Auth
owns register/login/refresh/logout and the token lifecycle; User owns
reading and mutating the profile itself. Both share the same
`models/mappers/user.mapper.js` serializer and the same `User` Prisma
model, so the response shape is identical whether it comes back from
`POST /api/v1/auth/login` or `GET /api/v1/user/me`.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/user/me` | Return the authenticated user's safe profile |
| PATCH | `/api/v1/user/me` | Partial update to profile fields |
| PATCH | `/api/v1/user/me/password` | Change password; revokes all existing refresh tokens |
| DELETE | `/api/v1/user/me` | Permanently delete the account |

## GET /api/v1/user/me

Returns the same safe, flat shape documented in `docs/api/auth.md`
(`toUserResponse()` in `models/mappers/user.mapper.js`) — `passwordHash`
and all other internal/security fields are never included, by
allowlist rather than by deleting known-bad keys off a spread.

## PATCH /api/v1/user/me

Body (all optional, but at least one field is required):

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "title": "Software Engineer",
  "avatarUrl": "https://example.com/avatar.png",
  "targetRole": "SDE-2",
  "targetCompany": "Acme",
  "joinedDate": "2026-01-15"
}
```

- `email` is normalized (trimmed + lowercased) with the exact same
  `emailField` Zod rule Auth uses, so an email set here and one set at
  registration are always compared the same way.
- Changing `email` runs a friendly pre-check (is another user already
  using it?) before writing, but the `@unique` constraint on
  `User.email` is the actual final protection — a race between the
  check and the write still surfaces as `409 CONFLICT`, translated from
  Prisma's `P2002` by `errorHandler.middleware.js`.
- `name`, `title`, `targetRole`, and `targetCompany` are trimmed;
  whitespace-only values are rejected rather than silently accepted.
- `joinedDate` ("journey start date" in the product surface) accepts an
  ISO date (`YYYY-MM-DD`) and maps to `User.joinedDate`.
- This is an explicit Zod allowlist — fields like `id`, `passwordHash`,
  `level`, `xp`, streaks, `overallProgress`, or timestamps can never be
  mass-assigned through this endpoint, even if included in the request
  body.

## PATCH /api/v1/user/me/password

```json
{
  "currentPassword": "old-password",
  "newPassword": "new-password"
}
```

1. `currentPassword` is verified with `bcrypt.compare` against the
   stored hash. A mismatch returns `401 UNAUTHORIZED` with a generic
   "Current password is incorrect" message.
2. `newPassword` must pass the exact same `passwordField` rule Auth
   uses at registration (min. 8 characters) — one password policy,
   enforced in one place.
3. The new password is hashed with the same `env.BCRYPT_SALT_ROUNDS`
   Auth uses, and the hash update + revocation of every existing
   refresh token for this user happen in a single Prisma transaction
   (`UserRepository.updatePasswordAndRevokeTokens`), so the two can
   never be observed out of step.
4. The response never indicates whether any refresh-token rows actually
   existed to revoke — just that the change succeeded.

## DELETE /api/v1/user/me

Deletes the `User` row for the authenticated account. Every row it owns
— refresh tokens, stats, progress data, resume content, and every other
domain's per-user rows — is declared `onDelete: Cascade` in
`prisma/schema.prisma`, so Postgres removes all of it as part of the
same delete; no manual per-table cleanup is needed in
`UserRepository.deleteUser`.

## Error shape

Every error from this domain uses the app-wide envelope
(`utils/ApiError.js` / `middleware/errorHandler.middleware.js`):

```json
{
  "success": false,
  "error": { "code": "CONFLICT", "message": "..." },
  "meta": { "timestamp": "..." }
}
```
