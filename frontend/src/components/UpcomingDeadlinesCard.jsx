import { motion } from "framer-motion";
import { CalendarDays, Clock } from "lucide-react";

export default function UpcomingDeadlinesCard({ upcomingDeadlines }) {
  if (!upcomingDeadlines) return null;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {upcomingDeadlines.map((deadline, index) => (
        <motion.div
          key={deadline.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="glass-card p-5"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-white">
                {deadline.title}
              </h3>

              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {deadline.category}
              </p>
            </div>

            <CalendarDays className="h-5 w-5 text-emerald-500" />
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="flex items-center gap-1 text-zinc-500">
              <Clock className="h-4 w-4" />
              {deadline.daysRemaining} days left
            </span>

            <span
              className={`badge
              ${
                deadline.priority === "high"
                  ? "bg-red-500/10 text-red-500"
                  : "bg-yellow-500/10 text-yellow-500"
              }`}
            >
              {deadline.priority}
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}