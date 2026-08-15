# DSA Journey

Real per-user aggregation of DSA (Data Structures & Algorithms) practice
progress: overall solve counts, goals, topic mastery, recently solved
problems, and next targets. Requires
`Authorization: Bearer <accessToken>` and only ever returns the
authenticated user's own data.

## Endpoint

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/dsa-journey` | Composed DSA Journey view |

## Response shape

```json
{
  "totalProblemsSolved": 213,
  "currentGoal": { "current": 213, "target": 250 },
  "ultimateGoal": { "current": 213, "target": 500 },
  "difficultyBreakdown": { "easy": 98, "medium": 87, "hard": 28 },
  "topics": [
    {
      "id": "uuid",
      "name": "Arrays & Hashing",
      "progress": { "current": 82, "target": 100 },
      "solvedCount": 5,
      "levelLabel": "Expert",
      "focus": null
    }
  ],
  "recentProblems": [
    {
      "id": "uuid",
      "title": "Two Sum",
      "difficulty": "Easy",
      "topic": "Arrays & Hashing",
      "status": "Solved",
      "solvedDate": "2026-08-01"
    }
  ],
  "nextTargets": [
    {
      "id": "uuid",
      "title": "Finish Dynamic Programming set",
      "progress": { "current": 38, "target": 100 },
      "priority": "high"
    }
  ],
  "streak": { "current": 12 }
}
```

## Derived vs. stored fields

To avoid counters silently drifting out of sync with what's actually
been logged, three values below are **computed at request time from
`dsa_problems` rows**, not read off a stored column:

- `totalProblemsSolved` — `COUNT(*)` of this user's `dsa_problems` where `status = 'Solved'`.
- `difficultyBreakdown` — the same count, `GROUP BY difficulty`.
- `topics[].solvedCount` — per-topic solved-problem count, via each `DsaTopic`'s relation to `DsaProblem`.

`currentGoal.current` and `ultimateGoal.current` both reuse the same
`totalProblemsSolved` value — there's only one "problems solved"
number in this response, just paired with two different target values
(`DsaOverview.currentGoalTarget` and `DsaOverview.problemsSolvedTarget`
respectively).

What *is* stored directly: each topic's `progress` (mastery percentage,
not derivable from raw counts), `levelLabel`, `focus`; each target's
`progress` and `priority`; and `streak.current` (day-streak tracking,
kept as a maintained counter rather than recomputed from problem dates
on every request).

## Topic relationships

`DsaProblem.topicId` is a real foreign key into `DsaTopic` (previously a
free-text `topic` string with no referential integrity). Deleting a
topic cascades to delete its logged problems. `recentProblems[].topic`
is the joined topic's `name`.

## Errors

A user with no `DsaOverview` row yet still gets a `200` with everything
zeroed out (`currentGoal`/`ultimateGoal` targets `0`, `streak.current`
`0`) rather than an error — matching the empty-state behavior of other
domains (e.g. Daily Missions auto-generating defaults) rather than
forcing a separate "no data yet" client-side case.
