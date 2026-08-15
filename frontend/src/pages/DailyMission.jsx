import { motion } from 'framer-motion';
import {
  Target,
  CheckCircle2,
  ListTodo,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import ProgressRing from '../components/ProgressRing';
import TaskCategory from '../components/TaskCategory';
import StatCard from '../components/StatCard';
import PageState from '../components/PageState';
import { useDailyTasks } from '../hooks/useDailyTasks';
import { TASK_CATEGORIES, CATEGORY_ORDER } from '../data/dailyMissionData';
import { formatDisplayDate } from '../utils/dailyTasks';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

export default function DailyMission() {
  const {
    addTask,
    editTask,
    deleteTask,
    toggleTask,
    resetToDefaults,
    completionPercentage,
    completedCount,
    totalCount,
    earnedXP,
    getCategoryProgress,
    getCategoryTasks,
    isLoading,
    error,
    refetch,
  } = useDailyTasks();

  const remaining = totalCount - completedCount;
  const isComplete = completionPercentage === 100 && totalCount > 0;

  return (
    <PageState status={isLoading ? 'loading' : error ? 'error' : 'success'} error={error} onRetry={refetch}>
      <DailyMissionContent
        addTask={addTask}
        editTask={editTask}
        deleteTask={deleteTask}
        toggleTask={toggleTask}
        resetToDefaults={resetToDefaults}
        completionPercentage={completionPercentage}
        completedCount={completedCount}
        totalCount={totalCount}
        earnedXP={earnedXP}
        getCategoryProgress={getCategoryProgress}
        getCategoryTasks={getCategoryTasks}
        remaining={remaining}
        isComplete={isComplete}
      />
    </PageState>
  );
}

function DailyMissionContent({
  addTask,
  editTask,
  deleteTask,
  toggleTask,
  resetToDefaults,
  completionPercentage,
  completedCount,
  totalCount,
  earnedXP,
  getCategoryProgress,
  getCategoryTasks,
  remaining,
  isComplete,
}) {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Hero */}
      <motion.section
        variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
        className="glass-card gradient-border relative overflow-hidden p-6 sm:p-8"
      >
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-500">
              <Target className="h-4 w-4" />
              Daily Mission
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
              {isComplete ? (
                <>
                  Mission <span className="gradient-text">Complete!</span> 🎉
                </>
              ) : (
                <>
                  Today&apos;s <span className="gradient-text">Checklist</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              {formatDisplayDate()} — Complete your daily tasks to maintain your streak
              and earn XP.
            </p>
          </div>

          <ProgressRing
            progress={completionPercentage}
            size={140}
            strokeWidth={10}
            color="gradient"
            label="Complete"
            sublabel={`${completedCount}/${totalCount}`}
            delay={0.3}
          />
        </div>
      </motion.section>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Completed"
          value={completedCount}
          subValue={`of ${totalCount} tasks`}
          icon={CheckCircle2}
          color="emerald"
          delay={0.1}
        />
        <StatCard
          label="Remaining"
          value={remaining}
          subValue="Tasks left today"
          icon={ListTodo}
          color="cyan"
          delay={0.15}
        />
        <StatCard
          label="Progress"
          value={`${completionPercentage}%`}
          subValue="Daily completion"
          icon={Sparkles}
          color="violet"
          delay={0.2}
        />
        <StatCard
          label="Categories"
          value={CATEGORY_ORDER.length}
          subValue="Active tracks"
          icon={Target}
          color="amber"
          delay={0.25}
        />
        <StatCard
          label="XP Earned"
          value={`${earnedXP} XP`}
          subValue="Today's reward"
          icon={Zap}
          color="emerald"
          delay={0.3}
        />
      </div>

      {/* Actions bar */}
      <motion.div
        variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {isComplete
            ? 'All tasks done for today. Great work!'
            : `${remaining} task${remaining !== 1 ? 's' : ''} remaining — keep going!`}
        </p>
        <button
          onClick={resetToDefaults}
          className="flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/5"
        >
          <RotateCcw className="h-4 w-4" />
          Reset to defaults
        </button>
      </motion.div>

      {/* Category sections */}
      <div className="grid gap-5 lg:grid-cols-2">
        {CATEGORY_ORDER.map((categoryId, index) => {
          const category = TASK_CATEGORIES[categoryId];
          const categoryTasks = getCategoryTasks(categoryId);

          return (
            <TaskCategory
              key={categoryId}
              category={category}
              tasks={categoryTasks}
              progress={getCategoryProgress(categoryId)}
              onToggle={toggleTask}
              onEdit={editTask}
              onDelete={deleteTask}
              onAdd={addTask}
              delay={0.1 + index * 0.08}
            />
          );
        })}
      </div>
    </motion.div>
  );
}
