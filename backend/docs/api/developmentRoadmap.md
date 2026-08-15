# Development Roadmap

Real per-user view of the Development Roadmap page: frontend and
backend skill tracks, engineering tools, projects built, and free-text
upcoming goals, plus a derived overall completion figure. Requires
`Authorization: Bearer <accessToken>` and only ever returns the
authenticated user's own data.

## Endpoint

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/development-roadmap` | Composed Development Roadmap view |

## Response shape

```json
{
  "overview": {
    "description": "Track your growth across frontend, backend, and tooling skills as you build toward becoming a well-rounded SDE.",
    "overallCompletion": 62
  },
  "frontendDevelopment": [
    { "id": "uuid", "name": "React", "progress": { "current": 80, "target": 100 }, "status": "Learning" }
  ],
  "backendDevelopment": [
    { "id": "uuid", "name": "Node.js", "progress": { "current": 85, "target": 100 }, "status": "Completed" }
  ],
  "engineeringTools": [
    { "id": "uuid", "name": "Docker", "progress": { "current": 40, "target": 100 }, "status": null }
  ],
  "projectsBuilt": [
    { "id": "uuid", "name": "Mission SDE Platform", "stack": "React, Node.js, PostgreSQL", "status": "In Progress" }
  ],
  "upcomingGoals": [
    { "id": "uuid", "text": "Get comfortable with system design fundamentals" }
  ]
}
```

## Derived vs. stored fields

- `overview.overallCompletion` — computed at request time from every
  `dev_roadmap_items` row belonging to the user (frontend + backend +
  tools combined), weighted by each item's own `progressTarget` rather
  than averaging percentages flatly. This is never read off a stored
  counter column, so it can't drift out of sync with what's actually
  been logged (same principle as `csCore.mapper.js`'s `overallProgress`).
- `overview.description` — static page copy. There's no per-user
  "overview" table in the schema for this domain (`dev_roadmap_items` /
  `dev_roadmap_projects` / `dev_roadmap_goals` are the only tables), so
  this lives as a constant in `developmentRoadmap.mapper.js` rather than
  a stored value.
- `frontendDevelopment` / `backendDevelopment` / `engineeringTools` —
  all sourced from `dev_roadmap_items`, split by that row's `section`
  column (`'frontend' | 'backend' | 'tools'`), preserving stored order
  within each group.

What *is* stored directly: each item's `progress`
(`progressCurrent`/`progressTarget`), `name`, and `status` (`'Completed'
| 'Learning' | 'Planned'`, meaningful for frontend/backend items only —
tools items store `status: null`); each project's `name`, `stack`, and
`status`; and each goal's free-text `text`.

## Errors

A user with no `DevRoadmapItem`/`DevRoadmapProject`/`DevRoadmapGoal`
rows yet still gets a `200` with everything zeroed out
(`overview.overallCompletion: 0`, empty section/`projectsBuilt`/
`upcomingGoals` arrays) rather than an error — matching the empty-state
behavior of other domains (e.g. CS Core, DSA Journey) rather than
forcing a separate "no data yet" client-side case.
