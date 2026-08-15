export function getTodayKey() {
  return new Date().toISOString().split('T')[0];
}

export function calculateCompletion(tasks) {
  if (!tasks.length) return 0;
  const completed = tasks.filter((t) => t.completed).length;
  return Math.round((completed / tasks.length) * 100);
}

export function calculateCategoryCompletion(tasks, categoryId) {
  const categoryTasks = tasks.filter((t) => t.category === categoryId);
  return calculateCompletion(categoryTasks);
}

export function formatDisplayDate(dateKey = getTodayKey()) {
  const date = new Date(`${dateKey}T12:00:00`);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}
