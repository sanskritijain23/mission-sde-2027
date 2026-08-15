# Integration Notes

Working notes from wiring the Mission SDE frontend to the Mission SDE
backend. Documents what was actually found in each ZIP versus assumed, and
every contract mismatch that had to be fixed.

## Starting point (what the ZIPs actually contained)

The backend matched its own description closely: Express + Prisma,
`/api/v1` routes for all 12 domains, a `{ success, data, meta }` /
`{ success, error }` response envelope, JWT access token in the response
body plus a refresh token in an httpOnly cookie.

The frontend did **not** have the async data-service layer its own task
brief described. There was no `src/services/dataService.js`, no
`simulateRequest`, and no `fetchDashboardView()`-style functions anywhere.
Every page imported plain static arrays/objects directly from
`src/data/*.js`. There was also no auth code, no login/register pages, no
route protection, and no loading/error/retry UI to reuse. `useDailyTasks`
was the one piece that matched the brief — a real hook backed by
`localStorage`.

Given that, this was less "swap mock calls for real ones inside an existing
async layer" and more "build that layer, then wire ~9 pages to it."

## Backend bug fixed

`src/controllers/auth.controller.js` set the refresh-token cookie's `path`
to `/api/auth/refresh`, but the route is actually mounted at
`/api/v1/auth/refresh` (see `src/routes/index.js` / `src/routes/v1/index.js`).
Cookie paths must be an exact prefix match — the browser would never have
sent this cookie back on the real refresh request, silently breaking the
refresh flow. Fixed to `/api/v1/auth/refresh`.

## Frontend/backend field mismatches (documented + fixed at the smallest boundary)

The backend's mappers were written *for* this frontend (several mapper
files literally reference `fetchDashboardView()` by name in their
docstrings), so most response shapes matched what the original static data
looked like. A handful of deliberate, documented deviations remained,
each fixed at the component/page level rather than by adding a global
transformation layer:

1. **Icon keys instead of components.** `dashboard.mapper.js` and
   `analytics.mapper.js` send `icon` as a string key (e.g. `"code2"`)
   because a React component reference can't cross JSON. Added
   `frontend/src/utils/iconRegistry.js` — a small key → `lucide-react`
   component lookup — used wherever a card previously received an `icon`
   component directly from static data.

2. **Category slugs instead of display labels.** Daily Missions'
   `category` field is a lowercase slug (`dsa`, `development`, `cs-core`,
   `career`, `projects` — see `prisma/seed.js`), but `MissionCard`'s color
   lookup expected the original display labels (`DSA`, `Development`, ...).
   Added `resolveCategoryLabel()` in the same registry file.

3. **`{ current, target }` progress objects instead of a plain percent.**
   Dashboard's `progressAreas[].progress` is a plain 0–100 number (matches
   original), but `analytics.mapper.js`'s `growthTracks[].progress`, DSA
   Journey's `topics[].progress` / `nextTargets[].progress`, CS Core's
   `subjects[].progress`, Development Roadmap's roadmap-item progress, and
   Interview Arena's `preparationAreas[].progress` are all
   `{ current, target }` objects. Each affected component now computes
   `Math.round((current / target) * 100)` locally instead of assuming a
   plain number.

4. **Unified Project Lab shape.** The original frontend had a separate
   `featuredProject` object (with `techStack`/`github`/`live` fields) and a
   `projects` list (with `tech` field, no links). The backend returns one
   flat `projects` array per project with `tech`, `githubUrl`, `liveUrl`,
   and an `isFeatured` flag. `ProjectLab.jsx` now derives the featured
   project via `.find(p => p.isFeatured)`, and `ProjectCard.jsx` uses the
   unified field names for both featured and non-featured rendering,
   conditionally rendering the GitHub/Live links only when non-null (the
   backend's convention for "no link" is `null`, never a placeholder
   string).

5. **DSA difficulty stats reference totals.** The backend tracks *solved*
   counts per difficulty but has no concept of "total problems available on
   LeetCode" (that's platform data, not something this app's schema
   models). Kept the original static totals (953/2081/951) as fixed
   reference constants in `DifficultyStats.jsx` so the "% of all problems"
   framing still works; only the solved counts come from the API now.

None of these required a new transformation layer — each was a one- or
two-line fix at the component that consumes the field, per the "smallest
appropriate boundary" rule.

## What was intentionally left static

- `frontend/src/data/dailyMissionData.js` — `TASK_CATEGORIES` /
  `CATEGORY_ORDER` (icons, labels, ordering for the Daily Missions category
  UI). The backend does expose `GET /daily-missions/categories`, but this
  is UI configuration rather than user data, and swapping it out would have
  meant re-deriving icon components from another key registry for no
  behavior change. Task rows themselves are fully backend-backed.
- `frontend/src/data/navigation.js` — sidebar nav items/icons/routes. Pure
  routing configuration, not data the backend has any reason to own.

## Auth architecture

- Access token: kept in memory only (a JS module-level variable in
  `apiClient.js`), never in `localStorage`/`sessionStorage` — avoids XSS
  token theft. Lost on hard refresh by design; recovered via the silent
  refresh below.
- Refresh token: httpOnly cookie set by the backend (`credentials:
  'include'` on every request). The frontend never reads or stores it
  directly — it can't, since it's httpOnly.
- On mount, `AuthContext` attempts one silent `POST /auth/refresh` to
  restore a session after a page reload, before falling back to
  "unauthenticated."
- `apiClient.js` de-dupes concurrent refresh attempts: if multiple requests
  hit a 401 simultaneously, they all await the same in-flight refresh
  promise instead of each firing their own `/auth/refresh` call. Each
  request is retried exactly once after a successful refresh; a second
  401 is not retried again, preventing infinite loops.
- `Sidebar.jsx` previously imported a static `user` object with no way to
  log out. It now reads the real authenticated user from `useAuth()` and a
  logout button was added next to the theme toggle — the smallest addition
  that makes the now-real auth session actually usable from the UI.

## Verification performed

- `npm run build` in `frontend/` completes with no errors (2712 modules
  transformed).
- `node --check` against every file under `backend/src/` — no syntax
  errors, including the cookie-path fix.
- Full-project grep confirms no remaining imports from the removed static
  `src/data/*.js` files, and no leftover `simulateRequest`/mock-runtime
  code (the frontend never had a mock runtime layer to remove — see
  "Starting point" above).
- Not run: an actual end-to-end request against a live PostgreSQL instance
  — no database is available in this environment. The backend's own route/
  controller/service/mapper wiring was not modified beyond the one cookie
  fix, and was not re-audited beyond what was needed to build the
  frontend's data-service function → endpoint map.

## Addendum: targeted integration/security pass

A follow-up pass focused only on frontend↔backend integration correctness,
not a full re-audit:

1. **Refresh cookie path was still wrong.** The earlier fix set it to
   `/api/v1/auth/refresh`, which covers `POST /auth/refresh` but **not**
   `POST /auth/logout` — cookie `path` must be an exact-prefix match, and
   `/auth/refresh` is not a prefix of `/auth/logout`. Logout would never
   have received the refresh token, so it could never revoke it.
   Corrected to `/api/v1/auth`, which covers every route mounted under
   `router.use('/auth', authRoutes)` — `register`, `login`, `refresh`,
   `logout`, `me`. Cookie set (`res.cookie`) and clear
   (`res.clearCookie`) both read from the same `REFRESH_COOKIE_OPTIONS`
   constant, so they can't drift apart.

2. **SameSite/Secure made environment-aware.** Was hardcoded to
   `sameSite: 'lax'`. Local dev (`http://localhost:5173` calling
   `http://localhost:4000`) is same-site despite the different port, so
   `lax` works there. A production deployment with the frontend and
   backend on different domains is cross-site, which browsers require
   `SameSite=None; Secure` for. Changed to
   `sameSite: isProduction ? 'none' : 'lax'` (paired with the existing
   `secure: isProduction`, so `None` is never sent without `Secure`).
   `httpOnly: true` was left untouched.

3. **CORS/credentials — verified, no change needed.** `CORS_ORIGIN` is a
   single concrete origin (never `'*'`) with `credentials: true`, and
   every frontend request already sends `credentials: 'include'`
   (`apiClient.js`, both the general request path and the refresh path).

4. **Auth lifecycle — verified against `auth.service.js` /
   `auth.controller.js` / `AuthContext.jsx`, no logic change needed:**
   register/login/refresh all issue token pairs through the same
   `#issueTokens`; `refresh()` looks up the stored token hash, checks
   `!revokedAt`, `expiresAt > now`, and `userId` match, then
   unconditionally revokes the presented token *before* issuing a new
   pair — so a reused (already-rotated) refresh token always fails, both
   for a legitimate retry and a replay. `apiClient.js`'s single
   module-level `refreshPromise` de-dupes concurrent 401s into one
   refresh call; the `_isRetry` flag caps every request to exactly one
   retry, so a persistent 401 can't loop.

5. **Env files** — added a comment to `backend/.env.example` explaining
   `CORS_ORIGIN` must be an exact origin and noting the SameSite/Secure
   behavior switch; added an equivalent production note to
   `frontend/.env.example`. No new variables introduced — the existing
   `NODE_ENV` already drives both `secure` and `sameSite`.

6. **API contract spot-check** — re-confirmed `dataService.js` endpoint
   paths against every `routes/v1/*.routes.js` file (user, daily-missions,
   interview-arena, project-lab, resume, deadlines); all match. Confirmed
   `apiClient.js`'s `parseResponse` matches both `sendSuccess()`'s and
   `errorHandler.middleware.js`'s envelope shape exactly
   (`success`/`data`/`meta` and `success`/`error.code`/`error.message`/
   `error.details`).

**Verification for this pass:** `node --check` on every backend `src/`
file (including the touched `auth.controller.js`) — no syntax errors.
`npm run build` in `frontend/` — succeeds, 2712 modules, no errors. No
domain logic outside auth/CORS/cookies was touched or re-tested.
