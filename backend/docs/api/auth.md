# Auth

Registration, login, refresh-token rotation, and logout. Access tokens
are returned in the JSON response body; refresh tokens are set as an
`httpOnly` cookie (`refreshToken`, scoped to `/api/auth/refresh`) —
never returned in a JSON body.

## Endpoints

| Method | Path | Auth required | Purpose |
|---|---|---|---|
| POST | `/api/v1/auth/register` | No | Create an account, return tokens + user |
| POST | `/api/v1/auth/login` | No | Authenticate, return tokens + user |
| POST | `/api/v1/auth/refresh` | Refresh cookie | Rotate tokens |
| POST | `/api/v1/auth/logout` | Access token | Revoke the current refresh token |
| GET | `/api/v1/auth/me` | Access token | Return the current authenticated user |

All five routes sit behind `authRateLimiter` (stricter than the global
rate limiter) or `requireAuth`, per `routes/v1/auth.routes.js`.

## Email normalization

Email is trimmed and lowercased in the Zod schema (`emailField` in
`validation/auth.schema.js`) before it ever reaches `AuthService`, so
`Foo@Bar.com` and `foo@bar.com ` are always the same account for both
the register-time uniqueness check and the login-time lookup.

## Password hashing

Registration hashes the password with `bcrypt` at `env.BCRYPT_SALT_ROUNDS`
(default 12). Login compares with `bcrypt.compare`. The plaintext
password is never logged, stored, or echoed back — `passwordHash` is
excluded from every response by `models/mappers/user.mapper.js`
(an explicit allowlist of safe fields, not a spread-and-delete).

## Refresh-token hashing — why not bcrypt

Refresh tokens are stored as a **SHA-256 hash** (`utils/tokenHash.js`),
not a bcrypt hash:

- Passwords are low-entropy, human-chosen secrets — bcrypt's slow,
  randomly-salted hashing exists specifically to resist brute-forcing a
  leaked hash. Verifying a password is "check one candidate against one
  known hash," which is what `bcrypt.compare` is built for.
- Refresh tokens are high-entropy, server-generated random values (a
  signed JWT). Verifying one means "does a row with this *exact* hash
  exist in the table" — an O(1) equality lookup. bcrypt can't do that at
  all: its random per-call salt means hashing the same input twice
  produces two different outputs, so it's unusable as a lookup key. A
  fast, deterministic digest is both sufficient (the token already
  supplies the entropy) and required (lookup-by-hash only works if
  hashing is deterministic).

## Refresh rotation

Every successful `POST /api/v1/auth/refresh`:

1. verifies the JWT signature/expiry of the supplied refresh token,
2. looks up its SHA-256 hash in `refresh_tokens` and checks it exists,
   is not revoked, is not expired, and belongs to the token's own
   subject (`userId` must match the JWT's `sub`),
3. revokes that stored row (`revokedAt = now`),
4. signs a new access token,
5. signs a new refresh token,
6. stores only the new refresh token's hash.

Because the presented token is revoked *before* a new pair is issued,
**reusing the same refresh token a second time always fails** — whether
that's a client retry or a stolen token being replayed. Revocation is a
soft delete (`revokedAt` set, row kept) rather than a hard delete, so
there's an audit trail of used tokens.

## Login errors are neutral

Both "no account with this email" and "wrong password" resolve to the
exact same response:

```json
{ "success": false, "error": { "code": "UNAUTHORIZED", "message": "Invalid email or password" }, "meta": { "timestamp": "..." } }
```

Same status code (`401`), same `code`, same `message` — so a client can
never use the login endpoint to enumerate which emails have accounts.

## POST /api/v1/auth/register

Body: `{ "email": "string", "password": "string, min 8 chars", "name": "string" }`

- Duplicate email (post-normalization) → `409 CONFLICT`.
- Returns `201` with `{ accessToken, user }` in the body and the refresh
  token set as an `httpOnly` cookie.

## POST /api/v1/auth/login

Body: `{ "email": "string", "password": "string" }`

- Unknown email or wrong password → `401 UNAUTHORIZED`, neutral message
  (see above).
- Returns `200` with `{ accessToken, user }`, refresh token cookie set.

## POST /api/v1/auth/refresh

No body — reads the `refreshToken` cookie. Missing, malformed, expired,
already-revoked, or user-mismatched tokens all return the same
`401 UNAUTHORIZED` with a neutral "no longer valid" message. Returns
`200` with a fresh `{ accessToken, user }` and a rotated refresh cookie
on success.

## POST /api/v1/auth/logout

Requires `Authorization: Bearer <accessToken>`. Revokes the `refreshToken`
cookie's token and clears the cookie. Safe/idempotent: a missing cookie,
an already-revoked token, or a garbled value all resolve the same way
(quietly succeed) rather than erroring or revealing which case it was.

## GET /api/v1/auth/me

Requires `Authorization: Bearer <accessToken>`. Returns the current
user via the same safe shape as register/login/refresh. `404 NOT_FOUND`
if the token's subject no longer exists (e.g. account deleted after the
access token was issued).

## User response shape

Every Auth endpoint that returns a user uses the same shape
(`models/mappers/user.mapper.js`):

```json
{
  "id": "uuid",
  "email": "demo@missionsde.dev",
  "name": "Sanskriti Sharma",
  "avatarUrl": null,
  "title": "Software Engineer",
  "targetRole": "SDE-2",
  "targetCompany": "Acme",
  "joinedDate": "2026-01-15",
  "level": 4,
  "xp": 3200,
  "xpToNextLevel": 4000,
  "streakCurrent": 12,
  "streakLongest": 30,
  "overallProgress": 62,
  "createdAt": "2026-01-15T09:00:00.000Z",
  "updatedAt": "2026-08-01T09:00:00.000Z"
}
```

`passwordHash` and every other internal/security field are never
present — the mapper is an explicit allowlist, not a filtered spread.

This is a deliberately different (smaller) shape than the `user` object
nested inside the Dashboard view (`models/mappers/dashboard.mapper.js`'s
internal `mapUser()`), which additionally computes dashboard-only fields
like `currentDay` from a `today` reference point. The two mappers are
not merged — see the file header comment in `user.mapper.js` for why.
