import { motion } from 'framer-motion';
import AnimatedProgressBar from './AnimatedProgressBar';
import { cn } from '../utils/cn';

const categoryColors = {
  DSA: 'emerald',
  Dev: 'cyan',
  CS: 'violet',
};

export default function SkillCard({
  name,
  level,
  category,
  delay = 0,
  className,
}) {
  const color = categoryColors[category] || 'emerald';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={cn('glass-card p-4', className)}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{name}</h4>
          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            {category}
          </span>
        </div>
        <span className="font-mono text-sm font-bold text-zinc-700 dark:text-zinc-300">
          {level}%
        </span>
      </div>
      <AnimatedProgressBar progress={level} color={color} height="h-1.5" delay={delay + 0.1} />
    </motion.div>
  );
}
