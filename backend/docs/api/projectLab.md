# Project Lab

Real per-user CRUD for a developer's project portfolio, backed by a
normalized `Project` <-> `Technology` many-to-many relation (ordered),
plus a separate personal "learning stack" list. Every endpoint below
requires `Authorization: Bearer <accessToken>` and only ever operates on
the authenticated user's own projects.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/project-lab` | Composed view: `projects` + `learningStack` |
| POST | `/api/v1/project-lab/projects` | Create a project |
| PATCH | `/api/v1/project-lab/projects/:id` | Partial update |
| DELETE | `/api/v1/project-lab/projects/:id` | Delete a project |
| PATCH | `/api/v1/project-lab/projects/:id/progress` | Update `progressCurrent` only |
| PATCH | `/api/v1/project-lab/projects/:id/status` | Update `status` only |

## Project shape

```json
{
  "id": "uuid",
  "title": "Mission SDE 2027 Dashboard",
  "description": "Personal growth OS...",
  "status": "In Progress",
  "progress": { "current": 65, "target": 100 },
  "tech": ["React", "Node.js", "PostgreSQL"],
  "githubUrl": "https://github.com/demo/mission-sde",
  "liveUrl": null,
  "isFeatured": true,
  "version": "v0.3.0",
  "currentSprint": "Wiring Project Lab to the real backend",
  "nextMilestone": "Ship Resume Center API",
  "createdAt": "2026-08-01T00:00:00.000Z",
  "updatedAt": "2026-08-02T00:00:00.000Z"
}
```

**`tech` ordering:** stored as a normalized `Technology` <-> `Project`
join (`ProjectTechnology`, with an `order` column) rather than a plain
JSON array, so the same technology row is shared/reused across every
user's projects while each project's own display order is preserved
exactly as set. See `models/mappers/projectLab.mapper.js`.

**`githubUrl` / `liveUrl`:** always `null` when absent — never a
placeholder like `"#"`. An empty string submitted by a form is
normalized to `null` by the Zod schema.

**`learningStack` items** (`{ id, name }`) are a separate concept from
a project's `tech` list — they represent technologies the user is
personally picking up right now, not tied to any one project.

## GET /api/v1/project-lab

```json
{
  "success": true,
  "data": {
    "projects": [ /* Project[] */ ],
    "learningStack": [ { "id": "uuid", "name": "Rust" } ]
  },
  "meta": { "timestamp": "..." }
}
```

## POST /api/v1/project-lab/projects

Body:

```json
{
  "title": "string, required, unique per user",
  "description": "string, optional",
  "status": "Planned | Building | In Progress | Completed",
  "tech": ["string", "..."],
  "githubUrl": "string | null, optional",
  "liveUrl": "string | null, optional",
  "isFeatured": "boolean, optional",
  "version": "string, optional",
  "currentSprint": "string, optional",
  "nextMilestone": "string, optional",
  "progressCurrent": "0-100, optional, default 0",
  "progressTarget": "0-100, optional, default 100"
}
```

- **Duplicate title** for the same user → `409 CONFLICT`.
- **`isFeatured: true`** atomically un-features every other project this
  user has, in the same database transaction — at most one featured
  project per user, always.
- Returns `201` with the created `Project` on success.

## PATCH /api/v1/project-lab/projects/:id

Same body as create, but every field optional (partial update). Renaming
into a title that collides with another of the user's projects →
`409 CONFLICT`. Omitting `tech` leaves the existing tech list untouched;
passing `tech: []` explicitly clears it.

## DELETE /api/v1/project-lab/projects/:id

```json
{ "success": true, "data": { "deleted": true }, "meta": { "timestamp": "..." } }
```

## PATCH /api/v1/project-lab/projects/:id/progress

Body: `{ "progressCurrent": 0-100 }`. Value outside `0-100` →
`400 VALIDATION_ERROR` (enforced by both the Zod schema and the service).

## PATCH /api/v1/project-lab/projects/:id/status

Body: `{ "status": "Planned" | "Building" | "In Progress" | "Completed" }`.

## Errors common to all `:id` routes

A project id that doesn't exist, or belongs to a different user, always
returns `404 NOT_FOUND` — never a `403`, so existence of another user's
project is never leaked.
