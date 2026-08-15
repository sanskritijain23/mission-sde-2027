import { motion } from 'framer-motion';
import { cn } from '../utils/cn';

const colorMap = {
  emerald: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20 text-emerald-500',
  cyan: 'from-cyan-500/20 to-cyan-500/5 border-cyan-500/20 text-cyan-500',
  violet: 'from-violet-500/20 to-violet-500/5 border-violet-500/20 text-violet-500',
  amber: 'from-amber-500/20 to-amber-500/5 border-amber-500/20 text-amber-500',
  rose: 'from-rose-500/20 to-rose-500/5 border-rose-500/20 text-rose-500',
};

export default function StatCard({
  label,
  value,
  subValue,
  icon: Icon,
  color = 'emerald',
  delay = 0,
  className,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className={cn('glass-card p-5', className)}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {value}
          </p>
          {subValue && (
            <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{subValue}</p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-xl border bg-gradient-to-br',
              colorMap[color]
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
