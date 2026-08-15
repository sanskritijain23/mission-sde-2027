import { motion } from "framer-motion";
import { Target } from "lucide-react";
import AnimatedProgressBar from "./AnimatedProgressBar";

export default function NextTargets({ nextTargets = [] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5"
    >

      <div className="mb-5 flex items-center gap-2">
        <Target className="h-5 w-5 text-amber-500" />

        <h2 className="font-bold text-zinc-900 dark:text-white">
          Next Targets
        </h2>
      </div>


      <div className="space-y-4">

        {nextTargets.map((target,index)=>{

          const percentage = target.progress.target > 0
            ? Math.round((target.progress.current / target.progress.target) * 100)
            : 0;

          return (

            <div
            key={target.id}
            className="
            rounded-xl 
            border border-zinc-200 
            p-4
            transition-all
            hover:-translate-y-1
            hover:border-emerald-500/30
            dark:border-white/10
            "
            >

              <div className="flex justify-between mb-2">

                <h3 className="font-medium text-zinc-800 dark:text-white">
                  {target.title}
                </h3>


                <span
                className={
                "badge " +
                (target.priority === "high"
                ? "bg-rose-500/10 text-rose-500"
                : "bg-amber-500/10 text-amber-500")
                }
                >
                {target.priority}
                </span>

              </div>


              <div className="flex justify-between text-xs text-zinc-500 mb-2">

                <span>
                  {target.progress.current}/{target.progress.target}
                </span>

                <span>
                  {percentage}% • {Math.max(target.progress.target - target.progress.current, 0)} left
                </span>

               </div>


              <AnimatedProgressBar progress={percentage} color="emerald" />


            </div>

          );

        })}

      </div>

    </motion.div>
  );
}