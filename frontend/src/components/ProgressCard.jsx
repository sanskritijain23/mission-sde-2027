import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import AnimatedProgressBar from './AnimatedProgressBar';
import { cn } from '../utils/cn';

const colorMap = {
  emerald: {
    icon: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    accent: 'group-hover:border-emerald-500/30',
  },
  cyan: {
    icon: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20',
    accent: 'group-hover:border-cyan-500/30',
  },
  violet: {
    icon: 'text-violet-500 bg-violet-500/10 border-violet-500/20',
    accent: 'group-hover:border-violet-500/30',
  },
  amber: {
    icon: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    accent: 'group-hover:border-amber-500/30',
  },
  rose: {
    icon: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
    accent: 'group-hover:border-rose-500/30',
  },
};

export default function ProgressCard({
  title,
  subtitle,
  progress,
  icon: Icon,
  color = 'emerald',
  stats,
  recentActivity,
  delay = 0,
  onClick,
  className,
}) {
  const colors = colorMap[color] || colorMap.emerald;
  const statEntries = stats ? Object.entries(stats) : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className={cn(
        'group glass-card glass-card-hover gradient-border cursor-pointer p-6',
        colors.accent,
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {Icon && (
            <div
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-xl border',
                colors.icon
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div>
            <h3 className="font-semibold text-zinc-900 dark:text-white">{title}</h3>
            {subtitle && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="font-mono text-lg font-bold text-zinc-900 dark:text-white">
            {progress}%
          </span>
          <ArrowUpRight className="h-4 w-4 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </div>

      <div className="mt-5">
        <AnimatedProgressBar progress={progress} color={color} delay={delay + 0.2} />
      </div>

      {statEntries.length > 0 && (
        <div className="mt-4 flex gap-4">
          {statEntries.map(([key, value]) => (
            <div key={key} className="text-center">
              <p className="font-mono text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {value}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-zinc-400 capitalize">
                {key}
              </p>
            </div>
          ))}
        </div>
      )}

      {recentActivity && (
        <p className="mt-4 truncate text-xs text-zinc-400 dark:text-zinc-500">
          {recentActivity}
        </p>
      )}
    </motion.div>
  );
}
