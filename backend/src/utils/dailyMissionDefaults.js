/**
 * Pure business rules for generating a fresh day of default tasks,
 * matching the frontend's original createDefaultTasks() 1:1 (see
 * mission-sde frontend: src/models/tasks.model.js).
 *
 * Deliberately has zero dependencies on Prisma/the repository layer, so
 * it can be unit-tested in complete isolation — see
 * tests/unit/dailyMissionDefaults.test.js. services/dailyMissions.service.js
 * calls buildDefaultTaskRows() and is responsible for actually persisting
 * whatever it returns.
 */

export const DEFAULT_ESTIMATED_MINUTES = 60;

/**
 * DSA tasks were always 'high' priority in the original frontend model;
 * every other category was 'medium'. A fixed business rule, not
 * per-category content — the content that *does* vary per category (the
 * suggested task titles) comes from TaskCategory.suggestions instead.
 * @param {string} categoryId
 */
export function defaultPriorityFor(categoryId) {
  return categoryId === 'dsa' ? 'high' : 'medium';
}

/** @param {string} categoryId */
export function defaultXpFor(categoryId) {
  return categoryId === 'dsa' ? 50 : 30;
}

/**
 * @param {string} userId
 * @param {Array<{ id: string, suggestions: string[] }>} categories
 * @param {Date} missionDate
 * @returns {Array<object>} plain row objects ready for Prisma's createMany
 */
export function buildDefaultTaskRows(userId, categories, missionDate) {
  return categories.flatMap((category) => {
    const suggestions = Array.isArray(category.suggestions) ? category.suggestions : [];
    return suggestions.map((title) => ({
      userId,
      title,
      category: category.id,
      completed: false,
      isDefault: true,
      priority: defaultPriorityFor(category.id),
      estimatedMinutes: DEFAULT_ESTIMATED_MINUTES,
      xp: defaultXpFor(category.id),
      progressCurrent: 0,
      progressTarget: 100,
      missionDate,
    }));
  });
}
