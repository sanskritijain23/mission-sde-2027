/**
 * Maps raw Project Lab repository rows/records into the frontend-facing
 * shape. Kept identical to the original frontend model's Project shape
 * (title/description/status/progress/tech/githubUrl/liveUrl/isFeatured/
 * version/currentSprint/nextMilestone) — the only change from the
 * original scaffold's raw JSON `tech` column is that `tech` is now
 * assembled from the normalized ProjectTechnology join, preserving the
 * `order` column so the array order a user set is exactly what's
 * returned.
 *
 * `githubUrl`/`liveUrl` are mapped to `null` when absent, never a
 * placeholder like `"#"` — the frontend is expected to conditionally
 * render the link only when the value is non-null.
 */
export function toProjectResponse(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? null,
    status: row.status,
    progress: {
      current: row.progressCurrent,
      target: row.progressTarget,
    },
    tech: (row.technologies ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((link) => link.technology.name),
    githubUrl: row.githubUrl ?? null,
    liveUrl: row.liveUrl ?? null,
    isFeatured: row.isFeatured,
    version: row.version ?? null,
    currentSprint: row.currentSprint ?? null,
    nextMilestone: row.nextMilestone ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toProjectListResponse(rows) {
  return rows.map(toProjectResponse);
}

/** Maps a raw LearningStackItem row into the frontend's stack-item shape. */
export function toLearningStackItemResponse(row) {
  return {
    id: row.id,
    name: row.name,
  };
}

export function toLearningStackListResponse(rows) {
  return rows.map(toLearningStackItemResponse);
}

/** GET /api/v1/project-lab response — composed view for the whole page. */
export function toProjectLabResponse({ projects, learningStack }) {
  return {
    projects: toProjectListResponse(projects),
    learningStack: toLearningStackListResponse(learningStack),
  };
}
