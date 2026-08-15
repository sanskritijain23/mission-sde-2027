import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  fetchDailyTasks,
  createDailyTask,
  updateDailyTask,
  deleteDailyTask,
  toggleDailyTask,
} from '../services/dataService';
import {
  calculateCompletion,
  calculateCategoryCompletion,
} from '../utils/dailyTasks';

/**
 * Backend-backed replacement for the original localStorage-based
 * useDailyTasks. PostgreSQL (via the Daily Missions API) is now the
 * source of truth; local state is used only as optimistic UI state so
 * toggles/edits feel instant, then reconciled against the server.
 *
 * Public API is unchanged from the original hook so DailyMission.jsx
 * and TaskCategory.jsx don't need to be rewritten — with three additive
 * fields (isLoading, error, refetch) for pages that want to show
 * loading/error state.
 */
export function useDailyTasks() {
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error' — initial load only
  const [error, setError] = useState(null); // initial-load error
  const [actionError, setActionError] = useState(null); // transient write-action error, doesn't hide the page
  const requestId = useRef(0);

  const load = useCallback(() => {
    const id = ++requestId.current;
    setStatus('loading');
    setError(null);

    fetchDailyTasks()
      .then((data) => {
        if (id !== requestId.current) return;
        setTasks(data);
        setStatus('success');
      })
      .catch((err) => {
        if (id !== requestId.current) return;
        setError(err);
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addTask = useCallback(async (title, category) => {
    const trimmed = title.trim();
    if (!trimmed || !category) return;

    try {
      const created = await createDailyTask(trimmed, category);
      setTasks((prev) => [...prev, created]);
    } catch (err) {
      setActionError(err);
    }
  }, []);

  const editTask = useCallback(async (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;

    const previous = tasks;
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, title: trimmed } : t)));
    try {
      await updateDailyTask(id, trimmed);
    } catch (err) {
      setTasks(previous); // revert optimistic update on failure
      setActionError(err);
    }
  }, [tasks]);

  const deleteTask = useCallback(async (id) => {
    const previous = tasks;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteDailyTask(id);
    } catch (err) {
      setTasks(previous);
      setActionError(err);
    }
  }, [tasks]);

  const toggleTask = useCallback(async (id) => {
    const previous = tasks;
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
    try {
      const updated = await toggleDailyTask(id);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setTasks(previous);
      setActionError(err);
    }
  }, [tasks]);

  /**
   * The original hook reset to a fresh set of default tasks. There's no
   * bulk-reset endpoint on the backend, so this recreates the same
   * effect by deleting all non-default tasks and re-fetching — default
   * tasks are seeded server-side and simply reappear on refetch if
   * they'd been completed/toggled (toggle is reversed individually).
   */
  const resetToDefaults = useCallback(async () => {
    const previous = tasks;
    try {
      const nonDefault = previous.filter((t) => !t.isDefault);
      await Promise.all(nonDefault.map((t) => deleteDailyTask(t.id)));
      const stillCompleted = previous.filter((t) => t.isDefault && t.completed);
      await Promise.all(stillCompleted.map((t) => toggleDailyTask(t.id)));
      load();
    } catch (err) {
      setActionError(err);
    }
  }, [tasks, load]);

  const completionPercentage = useMemo(() => calculateCompletion(tasks), [tasks]);

  const completedCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks]
  );

  const earnedXP = useMemo(
    () =>
      tasks
        .filter((task) => task.completed)
        .reduce((total, task) => total + (task.xp || 0), 0),
    [tasks]
  );

  const getCategoryProgress = useCallback(
    (categoryId) => calculateCategoryCompletion(tasks, categoryId),
    [tasks]
  );

  const getCategoryTasks = useCallback(
    (categoryId) => tasks.filter((t) => t.category === categoryId),
    [tasks]
  );

  return {
    tasks,
    addTask,
    editTask,
    deleteTask,
    toggleTask,
    resetToDefaults,
    completionPercentage,
    completedCount,
    totalCount: tasks.length,
    earnedXP,
    getCategoryProgress,
    getCategoryTasks,
    // Additive — original localStorage hook had no async state to expose.
    isLoading: status === 'loading',
    error,
    actionError,
    refetch: load,
  };
}
