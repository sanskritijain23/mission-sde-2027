# Daily Missions

Replaces the frontend's `useDailyTasks` hook's localStorage persistence
(`mission-sde-daily-tasks`) with real, per-user database storage. Every
endpoint below requires `Authorization: Bearer <accessToken>` and only
ever operates on the authenticated user's own tasks.

## Endpoints

| Method | Path | Frontend equivalent |
|---|---|---|
| GET | `/api/v1/daily-missions` | `useDailyTasks()`'s `tasks` state on load |
| POST | `/api/v1/daily-missions` | `addTask(title, category)` |
| PATCH | `/api/v1/daily-missions/:id` | `editTask(id, title)` |
| DELETE | `/api/v1/daily-missions/:id` | `deleteTask(id)` |
| PATCH | `/api/v1/daily-missions/:id/toggle` | `toggleTask(id)` |
| GET | `/api/v1/daily-missions/categories` | `TASK_CATEGORIES` / `CATEGORY_ORDER` |

## Task shape

```json
{
  "id": "uuid",
  "title": "Solve 2 LeetCode problems",
  "category": "dsa",
  "completed": false,
  "isDefault": true,
  "priority": "high",
  "estimatedMinutes": 60,
  "xp": 50,
  "createdAt": "2026-07-25T09:00:00.000Z"
}
```

**Normalization note:** the frontend's original model left `priority`,
`estimatedMinutes`, and `xp` as *absent keys* on user-created tasks (only
default/seeded tasks ever had them — `useDailyTasks.js`'s XP calculation
tolerated this via `task.xp || 0`). This API always includes all keys,
defaulting to `null`/`null`/`0` for user-created tasks — functionally
identical from the frontend's point of view, but a cleaner API contract
than sometimes-present keys. See `models/mappers/dailyMissions.mapper.js`.

## GET /api/v1/daily-missions

Query params: `date` (optional, `YYYY-MM-DD`, defaults to today).

**Auto-generates default tasks on first request for a date with none
yet** — this is the server-side replacement for the frontend's
`loadTasksForToday()` fallback to `createDefaultTasks()`. The default
titles come from each category's `TaskCategory.suggestions` (seeded
data); priority/XP rules are fixed business logic (DSA is always
`'high'`/50 XP, every other category is `'medium'`/30 XP — see
`utils/dailyMissionDefaults.js`), matching the frontend's original
`createDefaultTasks()` exactly.

```json
{ "success": true, "data": { "tasks": [ /* Task[] */ ] }, "meta": { "timestamp": "..." } }
```

## POST /api/v1/daily-missions

Body: `{ "title": string, "category": "dsa"|"development"|"cs-core"|"career" }`

Creates a user task for today (`isDefault: false`, `priority: null`,
`estimatedMinutes: null`, `xp: 0`) — matches `addTask(title, category)`
exactly; custom tasks were never assigned priority/XP on the frontend
either.

## PATCH /api/v1/daily-missions/:id

Body: `{ "title": string }` — title-only, matching `editTask(id, title)`.
Completion is changed through the dedicated toggle endpoint instead,
mirroring the frontend's separate `editTask`/`toggleTask` functions.

## DELETE /api/v1/daily-missions/:id

```json
{ "success": true, "data": { "deleted": true, "id": "uuid" }, "meta": { "timestamp": "..." } }
```

## PATCH /api/v1/daily-missions/:id/toggle

No body. Flips `completed`. Internally also syncs `progressCurrent` to
`0` or `progressTarget` — see "Convergence with the Dashboard" below.

## GET /api/v1/daily-missions/categories

Global config, not scoped to the user — same categories for everyone.

```json
{
  "success": true,
  "data": {
    "categories": [
      { "id": "dsa", "label": "DSA", "description": "Data Structures & Algorithms", "iconKey": "code2", "color": "emerald", "suggestions": ["Solve 2 LeetCode problems", "..."] }
    ]
  },
  "meta": { "timestamp": "..." }
}
```

## Errors

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid body/params — e.g. an unknown `category`, an empty `title`, a malformed `:id` (must be a UUID) |
| 401 | `UNAUTHORIZED` | Missing/invalid/expired access token |
| 404 | `NOT_FOUND` | The task doesn't exist, **or belongs to a different user** — both cases return the same 404, so a request can never be used to discover whether a given task ID exists for someone else |
| 500 | `INTERNAL_ERROR` | Unexpected failure |

## Convergence with the Dashboard domain

The same `daily_missions` table also backs the Dashboard's read-only
"Today's Missions" summary widget (`repositories/dashboard.repository.js`
`findMissionsForDate`). This is intentional: "today's tasks" is one
concept, viewed two ways. One consequence worth knowing: the Dashboard's
original hardcoded demo data had some tasks with *partial* progress
(e.g. 60% through, not done) — but the real, editable task model this
domain implements is strictly binary (done or not done; there was never
a UI for partial progress). `toggleTask` reflects that honestly:
`progressCurrent` is always either `0` or `progressTarget` (100), never a
partial value. The Dashboard's demo seed data was updated to match this
reality rather than keep a stale, misleading partial value.

## Implementation

```
routes/v1/dailyMissions.routes.js
  └─ controllers/dailyMissions.controller.js  (list, create, update, remove, toggle, listCategories)
       └─ services/dailyMissions.service.js    (ownership checks, progress sync, default-task orchestration)
            ├─ utils/dailyMissionDefaults.js    (pure default-generation rules — no DB dependency)
            ├─ repositories/dailyMissions.repository.js  (all Prisma queries, every one userId-scoped)
            └─ models/mappers/dailyMissions.mapper.js    (DB row -> frontend task/category shape)
```

`update`/`remove`/`toggle` all re-verify server-side that the target task
belongs to the requesting user before doing anything — via
`WHERE id = ? AND userId = ?` at the repository layer, not just by
trusting the route was reached with a valid token. A task ID from
another user's account behaves identically to a nonexistent ID: a 404.

## Testing

- **Unit** (`tests/unit/dailyMissions.mapper.test.js`, 5 tests;
  `tests/unit/dailyMissionDefaults.test.js`, 6 tests): pure logic, zero
  DB/network dependency, all 11 passing. Covers field normalization,
  default-task generation rules (priority/XP per category), and edge
  cases (empty/malformed category suggestions).
- **Integration** (`tests/integration/dailyMissions.test.js`, 6 tests):
  boots the real Express app and exercises all 6 endpoints over real
  HTTP, with `dailyMissionsRepository` swapped for an in-memory fake (no
  live database required). Covers default-task auto-generation,
  normalized task creation, Zod validation rejection, cross-user
  ownership enforcement (toggling someone else's task returns 404, not
  403 — it doesn't reveal the task exists), and deletion.
- The unit tests have been executed successfully in this environment.
  The integration test is syntactically valid but could not be executed
  in this sandbox — it imports real npm packages (Express, jsonwebtoken)
  that require `npm install` with network access, which this sandbox
  does not have. Run `npm test` locally to execute it for real.
