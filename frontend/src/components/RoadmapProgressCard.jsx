import { motion } from "framer-motion";
import AnimatedProgressBar from "./AnimatedProgressBar";

export default function RoadmapProgressCard({item}) {
  const percent = item.progress.target > 0
    ? Math.round((item.progress.current / item.progress.target) * 100)
    : 0;

  return (
    <motion.div
      whileHover={{y:-4}}
      className="glass-card p-5"
    >

      <div className="flex justify-between mb-3">

        <h3 className="font-semibold text-zinc-900 dark:text-white">
          {item.name}
        </h3>

        <span className="text-sm font-semibold text-emerald-500">
          {percent}%
        </span>

      </div>

      <AnimatedProgressBar progress={percent} color="emerald" />

      {item.status && (
        <p className="mt-3 text-xs text-zinc-500">
          {item.status}
        </p>
      )}

    </motion.div>
  );
}