import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';
import TaskCard from './TaskCard';
import ProgressRing from './ProgressRing';
import AnimatedProgressBar from './AnimatedProgressBar';
import { cn } from '../utils/cn';

const colorMap = {
  emerald: {
    icon: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    ring: 'emerald',
  },
  cyan: {
    icon: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20',
    ring: 'cyan',
  },
  violet: {
    icon: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
    ring: 'violet',
  },
  rose: {
    icon: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
    ring: 'rose',
  },
};

export default function TaskCategory({
  category,
  tasks,
  progress,
  onToggle,
  onEdit,
  onDelete,
  onAdd,
  delay = 0,
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const colors = colorMap[category.color] || colorMap.emerald;
  const completedCount = tasks.filter((t) => t.completed).length;

  const handleAdd = () => {
    if (newTitle.trim()) {
      onAdd(newTitle, category.id);
      setNewTitle('');
      setIsAdding(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleAdd();
    if (e.key === 'Escape') {
      setNewTitle('');
      setIsAdding(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="glass-card gradient-border p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-xl border',
              colors.icon
            )}
          >
            <category.icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-zinc-900 dark:text-white">
              {category.label}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {category.description}
            </p>
          </div>
        </div>

        <ProgressRing
          progress={progress}
          size={64}
          strokeWidth={5}
          color={colors.ring}
          showPercentage={true}
          delay={delay + 0.2}
          className="hidden sm:block"
        />
      </div>

      {/* Progress bar (mobile + detail) */}
      <div className="mt-4 flex items-center gap-3">
        <div className="flex-1">
          <AnimatedProgressBar
            progress={progress}
            color={category.color}
            showLabel
            delay={delay + 0.15}
          />
        </div>
        <span className="shrink-0 font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {completedCount}/{tasks.length}
        </span>
      </div>

      {/* Task list */}
      <div className="mt-4 space-y-2">
        <AnimatePresence mode="popLayout">
          {tasks.map((task, index) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={onToggle}
              onEdit={onEdit}
              onDelete={onDelete}
              delay={index * 0.03}
            />
          ))}
        </AnimatePresence>

        {tasks.length === 0 && (
          <p className="py-4 text-center text-sm text-zinc-400">
            No tasks yet. Add one below.
          </p>
        )}
      </div>

      {/* Add task */}
      <div className="mt-3">
        <AnimatePresence>
          {isAdding ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2"
            >
              <input
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`New ${category.label} task...`}
                className="flex-1 rounded-xl border border-zinc-200 bg-white/80 px-4 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200"
              />
              <button
                onClick={handleAdd}
                disabled={!newTitle.trim()}
                className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-600 disabled:opacity-40"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setNewTitle('');
                  setIsAdding(false);
                }}
                className="rounded-xl px-3 py-2.5 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5"
              >
                Cancel
              </button>
            </motion.div>
          ) : (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onClick={() => setIsAdding(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 py-2.5 text-sm font-medium text-zinc-500 transition-colors hover:border-emerald-500/40 hover:bg-emerald-500/5 hover:text-emerald-500 dark:border-zinc-700 dark:hover:border-emerald-500/30"
            >
              <Plus className="h-4 w-4" />
              Add task
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
