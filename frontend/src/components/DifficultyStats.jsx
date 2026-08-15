import { motion } from "framer-motion";
import { CircleCheck, CircleAlert, Flame } from "lucide-react";

// The backend tracks solved counts per difficulty but has no concept of
// a global "total problems available" per difficulty (that's LeetCode's
// own platform data, not something this app's schema models). These
// totals are kept as fixed reference constants — same values the
// original static mock used — so the "% of all LeetCode problems"
// framing still works; only the solved counts below come from the API.
const DIFFICULTY_TOTALS = { Easy: 953, Medium: 2081, Hard: 951 };

export default function DifficultyStats({ difficultyBreakdown }) {
  const { easy = 0, medium = 0, hard = 0 } = difficultyBreakdown || {};

  const stats = [
    {
      name: "Easy",
      solved: easy,
      total: DIFFICULTY_TOTALS.Easy,
      icon: CircleCheck,
      gradient: "from-emerald-500 to-green-400",
      glow: "bar-glow-emerald",
    },
    {
      name: "Medium",
      solved: medium,
      total: DIFFICULTY_TOTALS.Medium,
      icon: CircleAlert,
      gradient: "from-amber-500 to-yellow-400",
      glow: "bar-glow-amber",
    },
    {
      name: "Hard",
      solved: hard,
      total: DIFFICULTY_TOTALS.Hard,
      icon: Flame,
      gradient: "from-rose-500 to-red-400",
      glow: "bar-glow-rose",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {stats.map((item, index) => {
        const percentage = ((item.solved / item.total) * 100).toFixed(1);

        return (
          <motion.div
            key={`${item.name}-${index}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass-card p-5"
          >
            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 dark:bg-white/5">
                <item.icon className="h-5 w-5 text-zinc-500" />
              </div>

              <div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {item.name}
                </p>

                <h3 className="text-3xl font-bold text-zinc-900 dark:text-white">
                  {item.solved}
                </h3>

                <p className="text-xs text-zinc-500">
                  {percentage}% Completed
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-700/80">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{
                  duration: 1,
                  delay: index * 0.2,
                }}
                className={`h-full rounded-full bg-gradient-to-r ${item.gradient} ${item.glow}`}
              />
            </div>

            {/* Footer */}
            <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
              <div>
                <span>
                  {item.solved} / {item.total}
                </span>
                <p>
                  Remaining: {item.total - item.solved}
                </p>
              </div>

              <span>Solved</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
