import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { cn } from '../utils/cn';

export default function AchievementCard({
  title,
  description,
  icon,
  unlocked = false,
  date,
  delay = 0,
  className,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay }}
      whileHover={unlocked ? { scale: 1.03 } : undefined}
      className={cn(
        'glass-card relative overflow-hidden p-4 text-center',
        !unlocked && 'opacity-50 grayscale',
        className
      )}
    >
      {!unlocked && (
        <div className="absolute right-2 top-2">
          <Lock className="h-3.5 w-3.5 text-zinc-400" />
        </div>
      )}

      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/10 text-2xl">
        {icon}
      </div>

      <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{title}</h4>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{description}</p>

      {unlocked && date && (
        <p className="mt-2 font-mono text-[10px] text-emerald-500">{date}</p>
      )}
    </motion.div>
  );
}
