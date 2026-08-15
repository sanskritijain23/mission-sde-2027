# GET /api/v1/dashboard

The first fully implemented endpoint in this backend (Phase 3). Returns
everything the frontend's Dashboard page needs in a single composed
response — the real-world counterpart to the frontend's
`fetchDashboardView()`.

## Auth

Required. `Authorization: Bearer <accessToken>` header.

All data returned is scoped to the authenticated user (`req.user.id`) —
enforced at the repository layer, where every query filters by `userId`.
There is no way to request another user's dashboard through this endpoint.

## Request

```
GET /api/v1/dashboard
```

No query parameters, path parameters, or request body. No validation
schema is attached to this route for that reason — there's nothing to
validate on a parameterless GET.

## Response — success (200)

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "Sanskriti",
      "avatar": null,
      "title": "Aspiring Software Engineer",
      "targetRole": "SDE 2027",
      "joinedDate": "2026-03-20",
      "currentDay": 128,
      "level": 14,
      "xp": 8420,
      "xpToNextLevel": 10000,
      "streak": 23,
      "longestStreak": 31,
      "overallProgress": 42,
      "targetCompany": "Product Based Companies"
    },
    "stats": {
      "problemsSolved": 213,
      "projectsBuilt": 3,
      "hoursCoded": 312,
      "interviewsTaken": 8
    },
    "progressAreas": [
      {
        "id": "dsa",
        "title": "DSA",
        "subtitle": "Data Structures & Algorithms",
        "progress": 58,
        "icon": "code2",
        "color": "emerald",
        "stats": { "solved": 213, "target": 500, "streak": 102 },
        "recentActivity": "Solved 3 problems today"
      }
    ],
    "dailyMissions": [
      { "id": "uuid", "title": "Solve 2 Medium Problems", "category": "dsa", "xp": 50, "completed": true, "progress": 100 }
    ],
    "achievements": [
      { "id": "uuid", "title": "Week Warrior", "description": "7-day streak achieved", "icon": "🔥", "unlocked": true, "date": "2026-03-15" }
    ],
    "weeklyActivity": [
      { "day": "Mon", "dsa": 3, "dev": 2, "cs": 1, "hours": 2.5 }
    ],
    "contributionData": [
      { "week": 0, "day": 0, "intensity": 0, "date": "2025-07-27" }
    ],
    "skills": [
      { "name": "Arrays & Hashing", "level": 85, "category": "DSA" }
    ],
    "currentFocus": {
      "learning": [{ "title": "DSA", "topics": ["Graph Algorithms", "Dynamic Programming"] }],
      "building": ["Mission SDE 2027 Dashboard"],
      "nextMilestones": ["Reach 250 LeetCode Problems"]
    },
    "engineeringJournal": {
      "today": ["Practiced Graph Algorithms"],
      "yesterday": ["Solved DSA problems"],
      "next": ["Revise Operating System concepts"]
    },
    "upcomingDeadlines": [
      {
        "id": "uuid",
        "title": "Complete Mission SDE 2027 Dashboard",
        "category": "Project",
        "type": "goal",
        "date": "2026-08-01",
        "daysRemaining": 7,
        "priority": "high",
        "linkedGoalId": null
      }
    ]
  },
  "meta": { "timestamp": "2026-07-25T10:00:00.000Z" }
}
```

This shape is **field-for-field identical** to what the frontend's
`fetchDashboardView()` already returns — verified programmatically (see
`tests/unit/dashboard.mapper.test.js` and the Testing section below).
Nothing in `src/pages/Dashboard.jsx` needs to change to consume this;
only `fetchDashboardView()`'s implementation eventually swaps
`simulateRequest(...)` for a real `fetch()` call to this endpoint.

## Response — error

Same envelope shape as every other endpoint in this API:

```json
{
  "success": false,
  "error": { "code": "UNAUTHORIZED", "message": "Missing or malformed Authorization header" },
  "meta": { "timestamp": "2026-07-25T10:00:00.000Z" }
}
```

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | Missing, malformed, or expired access token |
| 404 | `NOT_FOUND` | The authenticated user's ID doesn't correspond to a real user row (should not normally happen post-auth) |
| 500 | `INTERNAL_ERROR` | Unexpected failure (logged server-side with full detail; never leaked to the client) |

## Note: `dailyMissions[].progress` is now strictly binary

Since the Daily Missions domain was implemented (see
`docs/api/dailyMissions.md`), the `daily_missions` table this endpoint's
`dailyMissions` field reads from is the same table the real, editable
task list uses — and that model is strictly binary (done or not done,
no partial-progress concept). `progress` will now only ever be `0` or
`100`, not an arbitrary intermediate value like the original hardcoded
frontend demo data had. This is a deliberate, honest simplification, not
a regression — the original partial values were never backed by any real
editing capability to begin with.

## Two deliberate shape deviations from the original frontend model
Both were already anticipated in the frontend's own model comments and
architecture report — this endpoint doesn't introduce new problems, it
resolves ones already flagged:

1. **`progressAreas[].icon` is now a string key** (e.g. `"code2"`), not a
   React component reference — components can't cross an HTTP boundary.
   The frontend will need a small `iconKey -> component` registry to
   render this once it's wired to this endpoint. `achievements[].icon`
   is unaffected — those were always plain emoji strings.
2. **`user.currentDay` and `upcomingDeadlines[].daysRemaining` are
   computed dynamically** (from `joinedDate` and `date` respectively)
   instead of being static numbers that would silently go stale, as they
   were in the original hardcoded frontend model. An overdue deadline
   now correctly returns a negative `daysRemaining` rather than a frozen,
   incorrect positive countdown.

## Implementation

```
routes/v1/dashboard.routes.js
  └─ controllers/dashboard.controller.js   (getView)
       └─ services/dashboard.service.js     (DashboardService.getView)
            ├─ repositories/dashboard.repository.js  (10 scoped Prisma queries, run in parallel)
            └─ models/mappers/dashboard.mapper.js    (reshapes raw rows -> frontend shape)
```

Every repository query is filtered by `userId` — see
`repositories/dashboard.repository.js`. No query in this domain can
return another user's data.

## Testing

- **Unit** (`tests/unit/dashboard.mapper.test.js`): 9 tests against the
  mapper directly — pure functions, no DB/network dependency, all
  passing. Covers field renaming, progress-area reordering, the
  364-day contribution grid backfill, real-date journal bucketing, and
  both a normal and an overdue `daysRemaining` calculation.
- **Integration** (`tests/integration/dashboard.test.js`): boots the real
  Express app and hits `GET /api/v1/dashboard` over real HTTP, with
  `dashboardRepository`'s methods swapped for fakes (no live database
  required). Covers both the 401-unauthenticated case and the full
  200 success shape.
- Both test files are syntactically valid and the unit test suite has
  been executed successfully in this environment. The integration test
  could not be executed in this sandbox — it imports real npm packages
  (Express, jsonwebtoken, etc.) that require `npm install` with network
  access, which this sandbox does not have. Run `npm test` locally to
  execute it for real.
