import { motion } from 'framer-motion';
import { cn } from '../utils/cn';

const colorMap = {
  emerald: {
    bar: 'bg-gradient-to-r from-emerald-500 to-cyan-400',
    glow: 'bar-glow-emerald',
    text: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
  },
  cyan: {
    bar: 'bg-gradient-to-r from-cyan-500 to-emerald-400',
    glow: 'bar-glow-cyan',
    text: 'text-cyan-500',
    bg: 'bg-cyan-500/10',
  },
  violet: {
    bar: 'bg-gradient-to-r from-violet-500 to-cyan-400',
    glow: 'bar-glow-violet',
    text: 'text-violet-500',
    bg: 'bg-violet-500/10',
  },
  amber: {
    bar: 'bg-gradient-to-r from-amber-500 to-rose-400',
    glow: 'bar-glow-amber',
    text: 'text-amber-500',
    bg: 'bg-amber-500/10',
  },
  rose: {
    bar: 'bg-gradient-to-r from-rose-500 to-amber-400',
    glow: 'bar-glow-rose',
    text: 'text-rose-500',
    bg: 'bg-rose-500/10',
  },
};

export default function AnimatedProgressBar({
  progress = 0,
  color = 'emerald',
  height = 'h-2',
  showLabel = false,
  delay = 0,
  className,
}) {
  const colors = colorMap[color] || colorMap.emerald;
  const clampedProgress = Math.min(100, Math.max(0, progress));

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-zinc-500 dark:text-zinc-400">Progress</span>
          <span className={cn('font-mono font-semibold', colors.text)}>
            {clampedProgress}%
          </span>
        </div>
      )}
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800/80',
          height
        )}
      >
        <motion.div
          className={cn('h-full rounded-full', colors.bar, colors.glow)}
          initial={{ width: 0 }}
          animate={{ width: `${clampedProgress}%` }}
          transition={{ duration: 1, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
        />
      </div>
    </div>
  );
}
