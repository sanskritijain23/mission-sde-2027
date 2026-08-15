import { motion } from "framer-motion";
import { Target, Code2, Rocket, BookOpen } from "lucide-react";

export default function CurrentFocusCard({ currentFocus }) {
  if (!currentFocus) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-3">

      {/* Learning */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-emerald-500" />
          <h3 className="font-bold text-zinc-900 dark:text-white">
            Currently Learning
          </h3>
        </div>

        <div className="space-y-4">
          {currentFocus.learning.map((item, index) => (
            <div key={`${item.title}-${index}`}>
              <p className="font-medium text-zinc-800 dark:text-zinc-200">
                {item.title}
              </p>

              <ul className="mt-1.5 space-y-1 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                {item.topics.map((topic, topicIndex) => (
                  <li key={`${topic}-${topicIndex}`} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                    {topic}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </motion.div>


      {/* Building */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="h-5 w-5 text-cyan-500" />
          <h3 className="font-bold text-zinc-900 dark:text-white">
            Building
          </h3>
        </div>

        <div className="space-y-2">
          {currentFocus.building.map((item, index) => (
            <p
              key={`${item}-${index}`}
              className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400"
            >
              {item}
            </p>
          ))}
        </div>
      </motion.div>


      {/* Milestones */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card p-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <Target className="h-5 w-5 text-amber-500" />
          <h3 className="font-bold text-zinc-900 dark:text-white">
            Next Milestones
          </h3>
        </div>

        <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {currentFocus.nextMilestones.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-start gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
              {item}
            </li>
          ))}
        </ul>
      </motion.div>

    </div>
  );
}
