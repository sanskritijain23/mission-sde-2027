# GET /api/v1/analytics

The final backend business domain. Returns a composed, read-only view for
the frontend's Analytics page — the real-world counterpart to the
frontend's `fetchAnalyticsView()`.

Analytics is a pure aggregation/composition layer: there is no
Analytics-specific table. Every field below is read from, or derived
from, tables that already back other domains (`User`, `UserStats`,
`ProgressArea`, `DsaOverview`/`DsaProblem`, `WeeklyActivity`, `Skill`,
`Achievement`).

## Auth

Required. `Authorization: Bearer <accessToken>` header.

All data returned is scoped to the authenticated user (`req.user.id`) —
enforced at the repository layer, where every query filters by `userId`.
There is no way to request another user's analytics through this
endpoint, and no cross-user aggregation is exposed.

## Request

```
GET /api/v1/analytics
```

No query parameters, path parameters, or request body. Analytics is
GET-only — no Zod write schema is attached for that reason.

## Response — success (200)

```json
{
  "success": true,
  "data": {
    "quickStats": {
      "problemsSolved": { "current": 213, "target": 300 },
      "projectsBuilt": { "current": 3, "target": 6 },
      "hoursCoded": { "current": 312, "target": 500 },
      "interviewsTaken": { "current": 8, "target": 15 }
    },
    "dsaProgress": {
      "totalSolved": 213,
      "difficultyBreakdown": { "easy": 100, "medium": 90, "hard": 23 },
      "goal": { "current": 213, "target": 300 },
      "streak": 5
    },
    "streak": { "current": 23, "longest": 31 },
    "overallGrowth": 46,
    "growthTracks": [
      {
        "id": "dsa",
        "title": "DSA",
        "progress": { "current": 58, "target": 100 },
        "color": "emerald",
        "icon": "code2"
      }
    ],
    "weeklyActivity": [
      { "day": "Mon", "dsa": 3, "dev": 2, "cs": 1, "hours": 2.5 }
    ],
    "skillMastery": [
      { "name": "Arrays & Hashing", "level": 85, "category": "DSA" }
    ],
    "achievements": {
      "unlockedCount": 1,
      "total": 2,
      "items": [
        {
          "id": "uuid",
          "title": "Week Warrior",
          "description": "7-day streak",
          "icon": "🔥",
          "unlocked": true,
          "date": "2026-03-15"
        }
      ]
    },
    "achievementsTimeline": [
      {
        "id": "uuid",
        "title": "Week Warrior",
        "description": "7-day streak",
        "icon": "🔥",
        "date": "2026-03-15"
      }
    ]
  },
  "meta": { "timestamp": "2026-08-13T00:00:00.000Z" }
}
```

## Where each field comes from

| Field | Source | Derived? |
|---|---|---|
| `quickStats.*` | `UserStats` row | No — stored current/target pairs |
| `dsaProgress.totalSolved` | `COUNT(DsaProblem)` where `status = 'Solved'` | Yes — never a stored counter, mirrors `dsaJourney.mapper.js` |
| `dsaProgress.difficultyBreakdown` | `GROUP BY difficulty` over solved `DsaProblem` rows | Yes — reuses `dsaJourney.mapper.js`'s `mapDifficultyBreakdown` directly, so the two pages can never disagree |
| `dsaProgress.goal.target` | `DsaOverview.problemsSolvedTarget` | No |
| `dsaProgress.streak` | `DsaOverview.streakCurrent` (DSA-specific streak) | No |
| `streak.current` / `streak.longest` | `User.streakCurrent` / `User.streakLongest` (overall coding streak) | No |
| `growthTracks` | `ProgressArea` rows — the same rows the Dashboard's progress cards read | No — reused as-is, not duplicated |
| `overallGrowth` | Weighted completion ratio across `growthTracks` (`sum(current) / sum(target) * 100`) | Yes — same weighting principle as `developmentRoadmap.mapper.js`'s `deriveOverallCompletion`, so it can never drift out of sync with the tracks shown alongside it |
| `weeklyActivity` | `WeeklyActivity` rows for the trailing 7 days, real `activityDate` mapped to a weekday name | Partially — real dates, not frozen labels |
| `skillMastery` | `Skill` rows | No |
| `achievements.items` / `achievementsTimeline` | `Achievement` rows | `achievementsTimeline` filters to `unlocked = true` and sorts by `unlockedDate` descending (most recent first); `achievements.unlockedCount`/`total` are derived counts |

## Intentional limitations

- **DSA streak vs. overall streak**: the response intentionally exposes
  two different streak figures — `streak.current`/`streak.longest`
  (the user's overall coding streak, `User.streakCurrent`/`streakLongest`)
  and `dsaProgress.streak` (a DSA-specific streak from `DsaOverview`).
  These are legitimately different numbers in the schema; Analytics does
  not collapse them into one to avoid misrepresenting either.
- **`achievements.items[].unlocked === false` entries have `date: null`**,
  matching the same convention `dashboard.mapper.js` already uses for
  locked achievements — there's no unlock date to report.
- **No historical analytics snapshots**: this endpoint reports the
  current state of each underlying domain, not a point-in-time history
  (e.g. "growth over the last month" as a single trend line). Building
  that would require a genuinely new time-series model, which is out of
  scope for this phase per the "avoid duplicate storage" architecture
  rule — `weeklyActivity` is the one place real historical granularity
  already exists and is reused here.
