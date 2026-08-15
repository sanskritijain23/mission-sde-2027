# Deadlines

Backs the "Upcoming Deadlines" feature — the full CRUD surface for the
same `deadlines` table the Dashboard's read-only "Upcoming Deadlines"
widget also reads from (see `docs/api/dashboard.md` /
`repositories/dashboard.repository.js`'s `findUpcomingDeadlines`). Every
endpoint below requires `Authorization: Bearer <accessToken>` and only
ever operates on the authenticated user's own deadlines.

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/deadlines` | All of the user's deadlines, soonest (including overdue) first |
| POST | `/api/v1/deadlines` | Create a deadline |
| PATCH | `/api/v1/deadlines/:id` | Partially update a deadline |
| DELETE | `/api/v1/deadlines/:id` | Delete a deadline |

## Deadline shape

```json
{
  "id": "uuid",
  "title": "Complete Mission SDE 2027 Dashboard",
  "category": "Project",
  "type": "goal",
  "date": "2026-08-20",
  "daysRemaining": 7,
  "priority": "high",
  "linkedGoalId": null
}
```

This is the exact shape already used by the Dashboard's
`upcomingDeadlines[]` (`models/mappers/dashboard.mapper.js`'s
`mapDeadlines`) — this domain is a second, full-CRUD view onto the same
underlying data, so it deliberately reuses that shape rather than
inventing a new one for the same concept.

`daysRemaining` is always computed from the real `date` column relative
to the current moment (`utils/dateMath.js`'s `computeDaysRemaining`) —
never stored. It is negative once the deadline has passed, so "overdue"
is simply `daysRemaining < 0` rather than a separately persisted,
independently-updatable flag that could drift out of sync with the real
date. A completed/cancelled concept is intentionally **not** part of
this shape — the existing scaffold, Prisma model, and frontend-facing
shape never represented one, so none was invented here.

## GET /api/v1/deadlines

Returns every deadline belonging to the authenticated user, sorted by
due date ascending (already-overdue dates sort first, since their date
is furthest in the past).

```json
{ "success": true, "data": { "deadlines": [ /* Deadline[] */ ] }, "meta": { "timestamp": "..." } }
```

## POST /api/v1/deadlines

Body:

```json
{
  "title": "string (1-200 chars)",
  "date": "YYYY-MM-DD",
  "category": "string (1-100 chars)",
  "type": "goal" | "exam" | "deadline",
  "priority": "low" | "medium" | "high"
}
```

Creates a deadline owned by the authenticated user. Returns the created
deadline in the shape above (`201 Created`).

## PATCH /api/v1/deadlines/:id

Body: any subset of the `POST` body's fields — only the fields present
are updated. `:id` must be a UUID.

## DELETE /api/v1/deadlines/:id

```json
{ "success": true, "data": { "deleted": true, "id": "uuid" }, "meta": { "timestamp": "..." } }
```

## Errors

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid body/params — e.g. a malformed date, an unknown `priority`/`type`, an empty `title`, a malformed `:id` (must be a UUID) |
| 401 | `UNAUTHORIZED` | Missing/invalid/expired access token |
| 404 | `NOT_FOUND` | The deadline doesn't exist, **or belongs to a different user** — both cases return the same 404, so a request can never be used to discover whether a given deadline ID exists for someone else |
| 500 | `INTERNAL_ERROR` | Unexpected failure |

## Business rules

- Every deadline is scoped by `userId` at the repository layer
  (`findByUserId`, `findByIdForUser`, and the `*ForUser` write methods,
  which use `updateMany`/`deleteMany` with a combined `{ id, userId }`
  `where` clause) — never trusted purely from the route having a valid
  token.
- `update`/`delete` re-verify ownership server-side; acting on another
  user's deadline id behaves identically to a nonexistent id (`404`),
  never a `403` — existence is never leaked.
- Completed/past deadlines are never mutated or hidden — their `date`
  stays exactly as entered, and `daysRemaining` simply goes negative.
  Nothing in the current scaffold represents a "mark complete" concept,
  so this domain does not add one.

## Convergence with the Dashboard domain

The same `deadlines` table backs the Dashboard's read-only "Upcoming
Deadlines" widget (`repositories/dashboard.repository.js`'s
`findUpcomingDeadlines`, which additionally filters to `date >= today`
and caps the result at 10). This domain is the unfiltered, full-CRUD
view onto the same concept — one table, two read paths for two
different UI needs, kept in sync automatically since there's no
duplicated data.

## Implementation

```
routes/v1/deadlines.routes.js
  └─ controllers/deadlines.controller.js  (getView, create, update, remove)
       └─ services/deadlines.service.js    (ownership checks, date parsing, business rules)
            ├─ repositories/deadlines.repository.js  (all Prisma queries, every one userId-scoped)
            └─ models/mappers/deadlines.mapper.js     (DB row -> frontend deadline shape, sorting)
```

`update`/`remove` re-verify server-side that the target deadline belongs
to the requesting user before doing anything — via
`WHERE id = ? AND userId = ?` at the repository layer.

## Testing

- **Unit** (`tests/unit/deadlines.mapper.test.js`, 8 tests): pure logic,
  zero DB/network dependency, all 8 passing. Covers field mapping,
  `daysRemaining` for future/today/overdue dates, null-field
  preservation, and list sorting (ascending by date, overdue first,
  without mutating the input array).
- **Integration** (`tests/integration/deadlines.test.js`, 7 tests): boots
  the real Express app and exercises all 4 endpoints over real HTTP,
  with `deadlinesRepository` swapped for an in-memory fake (no live
  database required). Covers user-scoped listing and sort order, create,
  Zod validation rejection (invalid `priority`, malformed `date`),
  cross-user ownership enforcement on `PATCH` (404, not 403 or a leaked
  200), delete, and a 404 on deleting a nonexistent id.
- The unit tests have been executed successfully in this environment.
  The integration test is syntactically valid and follows the same
  in-memory-repository-stub pattern already used throughout this
  project's integration suite, but — like every other integration test
  in this repo — it could not be executed in this sandbox: importing
  `repositories/deadlines.repository.js` transitively imports
  `config/database.js`, which constructs a `PrismaClient` at module load
  time, and generating that client's query engine requires downloading a
  binary from `binaries.prisma.sh`, a domain not reachable from this
  sandbox's network allowlist. This is a sandbox network limitation, not
  a defect in the test or the implementation. Run `npm test` locally
  (with `prisma generate` able to reach the network) to execute it for
  real.
