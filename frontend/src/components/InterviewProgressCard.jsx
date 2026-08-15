import { motion } from "framer-motion";
import AnimatedProgressBar from "./AnimatedProgressBar";

export default function InterviewProgressCard({ area }) {
  const current = Number(area?.progress?.current ?? 0);
  const target = Number(area?.progress?.target ?? 100);
  const percent = target > 0 ? Math.round((current / target) * 100) : 0;
  const topics = Array.isArray(area.topics) ? area.topics : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5 transition-all hover:-translate-y-1 hover:border-emerald-500/30"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{area.icon}</span>
          <h3 className="font-bold text-zinc-900 dark:text-white">{area.name}</h3>
        </div>
        <span className="font-semibold text-emerald-500">{percent}%</span>
      </div>

      <div className="mb-5">
        <AnimatedProgressBar progress={percent} color="emerald" />
      </div>

      <div className="space-y-3">
        {topics.map((topic) => (
          <div key={topic.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="text-zinc-600 dark:text-zinc-300">{topic.name}</span>
            <span
              className={
                "badge " +
                (topic.status === "Completed"
                  ? "bg-emerald-500/10 text-emerald-500"
                  : topic.status === "Learning"
                  ? "bg-amber-500/10 text-amber-500"
                  : "bg-zinc-500/10 text-zinc-400")
              }
            >
              {topic.status}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
