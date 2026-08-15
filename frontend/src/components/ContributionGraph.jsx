import { motion } from 'framer-motion';
import { cn } from '../utils/cn';

const intensityColors = {
  0: 'bg-zinc-200 dark:bg-zinc-800/60',
  1: 'bg-emerald-200 dark:bg-emerald-900/40',
  2: 'bg-emerald-400 dark:bg-emerald-700/60',
  3: 'bg-emerald-500 dark:bg-emerald-600/80',
  4: 'bg-emerald-600 dark:bg-emerald-500',
};

export default function ContributionGraph({ data, className }) {
  const weeks = 52;
  const days = 7;

  return (
    <div className={cn('overflow-x-auto', className)}>
      <div className="inline-flex flex-col gap-1">
        <div className="flex gap-[3px]">
          {Array.from({ length: weeks }).map((_, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-[3px]">
              {Array.from({ length: days }).map((_, dayIndex) => {
                const cell = data.find(
                  (d) => d.week === weekIndex && d.day === dayIndex
                );
                const intensity = cell?.intensity ?? 0;

                return (
                  <motion.div
                    key={`${weekIndex}-${dayIndex}`}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: 0.2,
                      delay: (weekIndex * days + dayIndex) * 0.002,
                    }}
                    title={`Activity level: ${intensity}`}
                    className={cn(
                      'h-[11px] w-[11px] rounded-sm transition-colors',
                      intensityColors[intensity]
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-zinc-400">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <div
              key={level}
              className={cn('h-[11px] w-[11px] rounded-sm', intensityColors[level])}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
