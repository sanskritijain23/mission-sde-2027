import { motion } from 'framer-motion';
import { CheckCircle2, Circle } from 'lucide-react';
import AnimatedProgressBar from './AnimatedProgressBar';
import { cn } from '../utils/cn';

const categoryColors = {
  DSA: 'emerald',
  Development: 'cyan',
  'CS Core': 'violet',
  Projects: 'amber',
  Career: 'rose',
};

export default function MissionCard({
  title,
  category,
  xp,
  completed = false,
  progress = 0,
  delay = 0,
  onToggle,
  className,
}) {
  const color = categoryColors[category] || 'emerald';

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay }}
      className={cn(
        'glass-card flex items-center gap-4 p-4 transition-all',
        completed && 'opacity-60',
        className
      )}
    >
      <button
        onClick={onToggle}
        className="shrink-0 transition-transform hover:scale-110"
        aria-label={completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {completed ? (
          <CheckCircle2 className="h-6 w-6 text-emerald-500" />
        ) : (
          <Circle className="h-6 w-6 text-zinc-400 dark:text-zinc-600" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              'truncate text-sm font-medium',
              completed
                ? 'text-zinc-400 line-through dark:text-zinc-500'
                : 'text-zinc-800 dark:text-zinc-200'
            )}
          >
            {title}
          </p>
          <span className="badge shrink-0 bg-emerald-500/10 font-mono text-xs font-semibold text-emerald-500">
            +{xp} XP
          </span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            {category}
          </span>
          {!completed && progress > 0 && (
            <div className="flex-1">
              <AnimatedProgressBar progress={progress} color={color} height="h-1" />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
