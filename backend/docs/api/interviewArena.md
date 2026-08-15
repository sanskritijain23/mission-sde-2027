# Interview Arena

Real per-user view of interview readiness: preparation areas (e.g. DSA /
Coding, CS Core, System Design, Behavioral / HR) each with their own
topics, a target-company tracker, and a completion checklist. Requires
`Authorization: Bearer <accessToken>` and only ever returns the
authenticated user's own data.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/interview-arena` | Composed Interview Arena view |
| PATCH | `/api/v1/interview-arena/checklist/:id` | Set a checklist item's completion state |

## GET /api/v1/interview-arena

### Response shape

```json
{
  "overview": {
    "mockInterviews": { "current": 8, "target": 20 },
    "questionsPracticed": 213,
    "companiesTargeted": 4,
    "readiness": 40
  },
  "preparationAreas": [
    {
      "id": "uuid",
      "name": "DSA / Coding",
      "icon": "code2",
      "progress": { "current": 58, "target": 100 },
      "topics": [
        { "id": "uuid", "name": "Arrays & Strings", "status": "Completed" },
        { "id": "uuid", "name": "Dynamic Programming", "status": "Learning" },
        { "id": "uuid", "name": "Backtracking", "status": "Planned" }
      ]
    }
  ],
  "targetCompanies": [
    { "id": "uuid", "name": "Google", "status": "Target" }
  ],
  "checklist": [
    { "id": "uuid", "task": "Update resume with latest project", "completed": true }
  ],
  "checklistSummary": { "completed": 2, "total": 5 }
}
```

### Derived vs. stored fields

Following the same principle used by DSA Journey and CS Core, values
that could drift out of sync with what's actually been logged are
**computed at request time**, not read off a stored counter column:

- `overview.companiesTargeted` — the count of the user's `InterviewCompany` rows, not a separately stored total.
- `overview.readiness` — a weighted completion ratio (`sum(progressCurrent) / sum(progressTarget) * 100`, rounded and clamped to 0–100) across every preparation area. `0` for a fresh user with no preparation areas yet.
- `checklistSummary` — `completed`/`total` counted from the user's actual `InterviewChecklistItem` rows.

`overview.mockInterviews` and `overview.questionsPracticed` are **not**
duplicated Interview-Arena-only counters — they're read off the same
per-user `UserStats` row the Dashboard's "Career" widget already uses
(`interviewsTakenCurrent`/`interviewsTakenTarget` and
`problemsSolvedCurrent`), so Interview Arena's overview can never drift
out of sync with the numbers shown elsewhere in the app.

What *is* stored directly: each preparation area's `progress`
(current/target), `icon`, and `name`; each topic's `status`; each
target company's `name`/`status`; and each checklist item's
`task`/`completed`.

### Preparation-topic status vocabulary

`'Completed' | 'Learning' | 'Planned'` — same three-value vocabulary
used by CS Core's topics, so the frontend can reuse one status-badge
component across both domains. Statuses are stored as-is and never
re-derived.

### Empty state

A user with no `InterviewPrepArea`/`InterviewCompany`/
`InterviewChecklistItem` rows (and no `UserStats` row) yet still gets a
`200` with everything zeroed out (`readiness: 0`, empty
`preparationAreas`/`targetCompanies`/`checklist` arrays) rather than an
error — matching the empty-state behavior of other domains.

## PATCH /api/v1/interview-arena/checklist/:id

### Body

```json
{ "completed": true }
```

### Response

```json
{ "id": "uuid", "task": "Update resume with latest project", "completed": true }
```

### Behavior

- `completed` must be a boolean (`Zod` `z.boolean()`); anything else returns `400 VALIDATION_ERROR`.
- `:id` must be a valid UUID; a malformed id returns `400 VALIDATION_ERROR`.
- The update is scoped to the authenticated user via a `WHERE id = :id AND userId = :userId` update — a checklist item that doesn't exist, or belongs to another user, returns `404 NOT_FOUND` either way, so the endpoint never leaks whether a given id exists for someone else.
