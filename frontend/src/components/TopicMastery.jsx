import { motion } from "framer-motion";
import AnimatedProgressBar from "./AnimatedProgressBar";

export default function TopicMastery({ topics = [] }) {

  return (
    <div className="grid gap-4 md:grid-cols-2">

      {topics.map((topic, index) => (

        <motion.div
          key={topic.id}
          initial={{opacity:0, y:20}}
          animate={{opacity:1, y:0}}
          transition={{
            delay:index * 0.1
          }}
          className="
          glass-card 
          p-5
          transition-all
          hover:-translate-y-1
          hover:border-emerald-500/30
          "
          >

          <div className="mb-3 flex justify-between items-center">

            <h3 className="font-semibold text-zinc-900 dark:text-white">
              {topic.name}
            </h3>


            <span className="text-emerald-500 font-bold">
              {topic.progress.target > 0 ? Math.round((topic.progress.current / topic.progress.target) * 100) : 0}%
            </span>

          </div>



          <AnimatedProgressBar
            progress={topic.progress.target > 0 ? Math.round((topic.progress.current / topic.progress.target) * 100) : 0}
            color="emerald"
            delay={index * 0.1}
          />


          <div className="mt-4 flex items-center justify-between text-xs">

            <span className="text-zinc-500">
            {topic.solvedCount} problems solved
            </span>

            <span className="badge bg-emerald-500/10 text-emerald-500">
            {topic.levelLabel}
            </span>

          </div>

          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            Focus: {topic.focus}
          </p>


        </motion.div>

      ))}

    </div>
  );
}