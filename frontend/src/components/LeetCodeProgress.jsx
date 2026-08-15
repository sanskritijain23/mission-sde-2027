import { motion } from "framer-motion";
import { Code2, Target, Flame } from "lucide-react";
import AnimatedProgressBar from "./AnimatedProgressBar";

export default function LeetCodeProgress({ totalProblemsSolved, ultimateGoal, streak, difficultyBreakdown }) {
  const target = ultimateGoal?.target ?? 0;
  const { easy, medium, hard } = difficultyBreakdown || { easy: 0, medium: 0, hard: 0 };

  const completionPercent = target > 0 ? Math.min(Math.round((totalProblemsSolved / target) * 100), 100) : 0;

  const remaining = Math.max(target - totalProblemsSolved, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6"
    >

      <div className="flex items-center justify-between mb-6">

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
            <Code2 className="h-5 w-5 text-emerald-500" />
          </div>


          <div>
            <p className="text-sm text-zinc-500">
              LeetCode Progress
            </p>

            <h2 className="text-2xl font-bold">
              {totalProblemsSolved}
              <span className="text-zinc-400">
                /{target}
              </span>
            </h2>
          </div>

        </div>


        <div className="text-right space-y-2">

          <h2 className="text-3xl font-bold text-emerald-500">
             {completionPercent}%
         </h2>

         <p className="text-xs text-zinc-500">
            completed
          </p>

          <div className="flex items-center gap-1 justify-end rounded-full bg-orange-500/10 px-3 py-1 text-xs text-orange-500">
            <Flame className="h-3.5 w-3.5"/>
              {streak} days streak
          </div>

        </div>

      </div>



      <AnimatedProgressBar progress={completionPercent} color="emerald" height="h-3" />




      <div className="grid grid-cols-3 gap-3 mt-6">


        <div className="glass-card p-3 text-center">
          <h3 className="text-xl font-bold text-green-500">
            {easy}
          </h3>
          <p className="text-xs">
            Easy
          </p>
        </div>


        <div className="glass-card p-3 text-center">
          <h3 className="text-xl font-bold text-yellow-500">
            {medium}
          </h3>
          <p className="text-xs">
            Medium
          </p>
        </div>


        <div className="glass-card p-3 text-center">
          <h3 className="text-xl font-bold text-red-500">
            {hard}
          </h3>
          <p className="text-xs">
            Hard
          </p>
        </div>


      </div>




      <div className="mt-5 flex justify-between items-center">

        <div className="flex items-center gap-2">

          <Target className="h-4 w-4 text-emerald-500"/>

          <span className="text-sm text-zinc-500">
            Remaining
          </span>

        </div>


        <span className="font-bold">
          {remaining} problems
        </span>


      </div>


    </motion.div>
  );
}
