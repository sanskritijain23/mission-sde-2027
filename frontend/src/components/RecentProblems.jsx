import { motion } from "framer-motion";
import { CheckCircle2, Clock } from "lucide-react";

export default function RecentProblems({ recentProblems = [] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5"
    >
      <div className="mb-5 flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-emerald-500" />

        <h2 className="font-bold text-zinc-900 dark:text-white">
          Recent Coding Activity
        </h2>
      </div>

      <div className="space-y-4">
        {recentProblems.map((problem, index) => (
          <div
            key={problem.id}
            className="rounded-xl border border-zinc-200 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/30 dark:border-zinc-700"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-zinc-400">
                  #{index + 1} Recent Practice
                </p>
                <h3 className="mt-0.5 truncate font-semibold text-zinc-900 dark:text-white">
                  {problem.title}
                </h3>
              </div>

              <span
                className={`badge shrink-0 ${
                  problem.difficulty === "Easy"
                    ? "bg-emerald-500/10 text-emerald-500"
                    : problem.difficulty === "Medium"
                    ? "bg-amber-500/10 text-amber-500"
                    : "bg-rose-500/10 text-rose-500"
                }`}
              >
                {problem.difficulty}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="badge bg-cyan-500/10 text-cyan-500">
                {problem.topic}
              </span>

              <span className="badge bg-emerald-500/10 text-emerald-500">
                <CheckCircle2 className="h-3 w-3" />
                {problem.status}
              </span>

              <span className="badge bg-zinc-500/10 text-zinc-500">
                {problem.solvedDate}
              </span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}