# CS Core

Real per-user view of CS Core Academy progress: subjects (e.g.
Operating Systems, DBMS, Computer Networks, OOP), each with its own
topics, plus free-text goals and a derived "what to study next"
pointer. Requires `Authorization: Bearer <accessToken>` and only ever
returns the authenticated user's own data.

## Endpoint

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/cs-core` | Composed CS Core Academy view |

## Response shape

```json
{
  "overallProgress": 33,
  "totalSubjects": 4,
  "completedTopics": 12,
  "totalTopics": 36,
  "subjects": [
    {
      "id": "uuid",
      "name": "Operating Systems",
      "icon": "cpu",
      "status": "Learning",
      "progress": { "current": 38, "target": 100 },
      "completedTopics": 3,
      "totalTopics": 9,
      "topics": [
        { "id": "uuid", "name": "Process Management", "status": "Completed" },
        { "id": "uuid", "name": "Process Scheduling", "status": "Learning" },
        { "id": "uuid", "name": "Virtual Memory", "status": "Planned" }
      ]
    }
  ],
  "currentFocus": {
    "subjectId": "uuid",
    "subjectName": "Operating Systems",
    "topicId": "uuid",
    "topicName": "Process Scheduling"
  },
  "goals": [
    { "id": "uuid", "text": "Finish OS: Deadlocks & Virtual Memory by end of month" }
  ]
}
```

## Derived vs. stored fields

As with DSA Journey, values that could drift out of sync with what's
actually been logged are **computed at request time from
`cs_core_subjects`/`cs_core_topics` rows**, not read off a stored
counter column:

- `overallProgress` — `completedTopics / totalTopics * 100` (rounded), across every subject.
- `completedTopics` / `totalTopics` (top-level) — counted from all topics belonging to the user's subjects.
- `subjects[].completedTopics` / `subjects[].totalTopics` — the same count, scoped to one subject.
- `subjects[].status` — derived from that subject's topic statuses, reusing the same `'Completed' | 'Learning' | 'Planned'` vocabulary as `topics[].status`: `Completed` once every topic is `Completed`, `Learning` once any topic is `Learning` or `Completed`, otherwise `Planned`.
- `currentFocus` — the first `Learning` topic found (subject order, then topic order), falling back to the first `Planned` topic if none are in progress, or `null` once every topic is `Completed`.

What *is* stored directly: each subject's `progress` (mastery
percentage — an independent figure from topic-completion ratio, same
pattern as `DsaTopic.progress`), `icon`, and `name`; each topic's
`status`; and each goal's free-text `text`.

## Errors

A user with no `CsCoreSubject`/`CsCoreGoal` rows yet still gets a `200`
with everything zeroed out (`overallProgress: 0`, empty `subjects`/`goals`
arrays, `currentFocus: null`) rather than an error — matching the
empty-state behavior of other domains (e.g. DSA Journey) rather than
forcing a separate "no data yet" client-side case.
