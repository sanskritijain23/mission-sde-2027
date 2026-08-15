/**
 * Maps raw DailyMission Prisma rows into the exact shape the frontend's
 * useDailyTasks hook already manages (see mission-sde frontend:
 * src/hooks/useDailyTasks.js, src/models/tasks.model.js).
 *
 * Normalization decision: the original frontend model left `xp`,
 * `priority`, and `estimatedMinutes` as *absent keys* on user-created
 * tasks (only default/seeded tasks ever had them) — `useDailyTasks.js`'s
 * earnedXP calculation tolerated this via `task.xp || 0`. A real API
 * contract shouldn't have keys that sometimes exist and sometimes don't,
 * so every task here always carries all keys, with `0`/`null` defaults
 * for user-created tasks. This is functionally identical from the
 * frontend's point of view (`task.xp || 0` treats an explicit `0` the
 * same as `undefined`) and is documented here and in the API docs.
 */
export function toTaskResponse(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    completed: row.completed,
    isDefault: row.isDefault,
    priority: row.priority ?? null,
    estimatedMinutes: row.estimatedMinutes ?? null,
    xp: row.xp ?? 0,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toTaskListResponse(rows) {
  return rows.map(toTaskResponse);
}

/** Maps a raw TaskCategory row into the frontend's category shape. */
export function toCategoryResponse(row) {
  return {
    id: row.id,
    label: row.label,
    description: row.description,
    iconKey: row.iconKey,
    color: row.color,
    suggestions: row.suggestions ?? [],
  };
}

export function toCategoryListResponse(rows) {
  return rows.map(toCategoryResponse);
}
