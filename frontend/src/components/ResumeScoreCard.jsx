import { motion } from "framer-motion";
import { FileCheck } from "lucide-react";
import AnimatedProgressBar from "./AnimatedProgressBar";


export default function ResumeScoreCard({ score }) {

  const scores = [
    {
      title: "Overall",
      value: score.overall,
    },
    {
      title: "ATS",
      value: score.ats,
    },
    {
      title: "Impact",
      value: score.impact,
    },
    {
      title: "Complete",
      value: score.completeness,
    },
  ];


  return (
    <motion.div
      initial={{opacity:0,y:20}}
      animate={{opacity:1,y:0}}
      className="glass-card gradient-border p-6"
    >

      <div className="mb-6 flex items-center gap-3">

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">

          <FileCheck className="h-5 w-5 text-emerald-500"/>

        </div>


        <div>

          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
            Resume Score
          </h2>

          <p className="text-xs text-zinc-500">
            Profile strength analysis
          </p>

        </div>

      </div>



      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">


        {
          scores.map((item,index)=>(

            <ScoreBox
              key={`${item.title}-${index}`}
              {...item}
              delay={index*0.1}
            />

          ))
        }


      </div>


    </motion.div>
  );
}




function ScoreBox({title,value,delay}){

  return (

    <motion.div

      initial={{
        opacity:0,
        scale:0.9
      }}

      animate={{
        opacity:1,
        scale:1
      }}

      transition={{
        delay
      }}

      whileHover={{
        y:-4
      }}

      className="rounded-xl border border-zinc-200 bg-white/5 p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/30 dark:border-white/10"

    >


      <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">

        <span className="text-2xl font-bold text-emerald-500">
          {value}%
        </span>

      </div>



      <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {title}
      </p>

      <div className="mt-3">
        <AnimatedProgressBar progress={value} color="emerald" delay={delay} />
      </div>


    </motion.div>

  );

}
