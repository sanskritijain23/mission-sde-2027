import { motion } from "framer-motion";
import AnimatedProgressBar from "./AnimatedProgressBar";

export default function SubjectProgressCard({ subject }) {
  const percent = subject.progress.target > 0
    ? Math.round((subject.progress.current / subject.progress.target) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5"
    >

      {/* Header */}
      <div className="flex items-center justify-between mb-4">

        <div className="flex items-center gap-3">

          <span className="text-2xl">
            {subject.icon}
          </span>

          <h3 className="font-bold text-zinc-900 dark:text-white">
            {subject.name}
          </h3>

        </div>


        <span className="text-emerald-500 font-semibold">
          {percent}%
        </span>

      </div>

      {/* Progress Bar */}
      <div className="mb-5">
        <AnimatedProgressBar progress={percent} color="emerald" />
      </div>




      {/* Topics */}

      <div className="space-y-3">

        {
          subject.topics.map((topic)=>(
            
            <div
              key={topic.id}
              className="flex items-center justify-between text-sm"
            >

              <span className="text-zinc-600 dark:text-zinc-300">
                {topic.name}
              </span>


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

          ))
        }

      </div>


    </motion.div>
  );
}