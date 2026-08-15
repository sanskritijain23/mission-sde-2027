import { motion } from 'framer-motion';
import { cn } from '../utils/cn';

const colorMap = {
  emerald: { stroke: '#10b981', glow: 'shadow-emerald-500/20' },
  cyan: { stroke: '#06b6d4', glow: 'shadow-cyan-500/20' },
  violet: { stroke: '#8b5cf6', glow: 'shadow-violet-500/20' },
  amber: { stroke: '#f59e0b', glow: 'shadow-amber-500/20' },
  rose: { stroke: '#f43f5e', glow: 'shadow-rose-500/20' },
  gradient: { stroke: 'url(#ringGradient)', glow: 'shadow-emerald-500/20' },
};

export default function ProgressRing({
  progress = 0,
  size = 120,
  strokeWidth = 8,
  color = 'gradient',
  label,
  sublabel,
  showPercentage = true,
  delay = 0,
  className,
}) {
  const clamped = Math.min(100, Math.max(0, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const colors = colorMap[color] || colorMap.gradient;
  const center = size / 2;

  return (
    <div className={cn('relative inline-flex', className)}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        {color === 'gradient' && (
          <defs>
            <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-200 dark:text-zinc-800"
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {showPercentage && (
          <span className="font-mono text-2xl font-bold text-zinc-900 dark:text-white">
            {clamped}%
          </span>
        )}
        {label && (
          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            {label}
          </span>
        )}
        {sublabel && (
          <span className="mt-0.5 text-[10px] text-zinc-500">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
