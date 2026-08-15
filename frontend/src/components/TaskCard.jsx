import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Check,
  X,
  Clock,
  Zap,
} from 'lucide-react';
import { cn } from '../utils/cn';

export default function TaskCard({
  task,
  onToggle,
  onEdit,
  onDelete,
  delay = 0,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(task.title);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    if (editValue.trim()) {
      onEdit(task.id, editValue);
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setEditValue(task.title);
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') handleCancel();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12, height: 0 }}
      transition={{ duration: 0.3, delay }}
      className={cn(
        'group glass-card flex items-center gap-3 p-3.5 transition-all',
        task.completed && 'opacity-60'
      )}
    >
      <button
        onClick={() => onToggle(task.id)}
        className="shrink-0 transition-transform hover:scale-110 active:scale-95"
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {task.completed ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        ) : (
          <Circle className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait">
  {isEditing ? (
    <motion.div
      key="edit"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-2"
    >
      <input
        ref={inputRef}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full rounded-lg border border-zinc-200 bg-white/80 px-3 py-1.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200"
      />

      <button
        onClick={handleSave}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
      >
        <Check className="h-4 w-4" />
      </button>

      <button
        onClick={handleCancel}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5"
      >
        <X className="h-4 w-4 text-zinc-400" />
      </button>
    </motion.div>
  ) : (
    <div>
      <motion.p
        key="view"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={cn(
          'text-sm font-medium',
          task.completed
            ? 'text-zinc-400 line-through dark:text-zinc-500'
            : 'text-zinc-800 dark:text-zinc-200'
        )}
      >
        {task.title}
      </motion.p>

      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        {task.estimatedMinutes && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {task.estimatedMinutes} min
          </span>
        )}

        {task.xp && (
          <span className="flex items-center gap-1 text-emerald-500">
            <Zap className="h-3 w-3" />
            +{task.xp} XP
          </span>
        )}

        {task.priority && (
          <span
            className={cn(
              'badge px-2 py-0.5 text-[10px]',
              task.priority === 'high' &&
                'bg-rose-500/10 text-rose-500',
              task.priority === 'medium' &&
                'bg-amber-500/10 text-amber-500',
              task.priority === 'low' &&
                'bg-cyan-500/10 text-cyan-500'
            )}
          >
            {task.priority}
          </span>
        )}
      </div>
    </div>
  )}
</AnimatePresence>
  
  
      </div>

      {!isEditing && (
        <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 sm:opacity-100">
          <button
            onClick={() => {
              setEditValue(task.title);
              setIsEditing(true);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-white/5 dark:hover:text-zinc-300"
            aria-label="Edit task"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-rose-500/10 hover:text-rose-500"
            aria-label="Delete task"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </motion.div>
  );
}
