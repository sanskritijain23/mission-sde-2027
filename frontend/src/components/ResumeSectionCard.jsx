import { motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Clock } from "lucide-react";
import AnimatedProgressBar from "./AnimatedProgressBar";


export default function ResumeSectionCard({ sections }) {

  return (

    <motion.div

      initial={{opacity:0,y:20}}
      animate={{opacity:1,y:0}}

      className="glass-card gradient-border p-6"

    >

      <h2 className="mb-5 text-xl font-bold text-zinc-900 dark:text-white">
        Resume Sections
      </h2>



      <div className="grid gap-4 md:grid-cols-2">


        {
          sections.map((section,index)=>(

            <motion.div

              key={section.id}

              initial={{
                opacity:0,
                y:15
              }}

              animate={{
                opacity:1,
                y:0
              }}

              transition={{
                delay:index*0.1
              }}

              whileHover={{
                y:-4
              }}

              className="rounded-xl border border-zinc-200 p-5 transition-colors duration-300 hover:border-emerald-500/30 dark:border-white/10"

            >



              <div className="flex items-center justify-between mb-4">


                <h3 className="font-semibold text-zinc-900 dark:text-white">
                  {section.name}
                </h3>


                <StatusBadge status={section.status}/>


              </div>




              <div className="flex justify-between mb-2 text-sm">

                <span className="text-zinc-500">
                  Strength
                </span>


                <span className="font-semibold text-emerald-500">
                  {section.score}%
                </span>


              </div>




              <AnimatedProgressBar
                progress={section.score}
                color="emerald"
                delay={index * 0.1}
              />



            </motion.div>


          ))
        }


      </div>


    </motion.div>

  );
}




function StatusBadge({status}){


  const styles = {

    Complete:
    "bg-emerald-500/10 text-emerald-500",

    "Needs Improvement":
    "bg-amber-500/10 text-amber-500",

    Pending:
    "bg-rose-500/10 text-rose-500",

  };


  const Icon =

    status === "Complete"
    ? CheckCircle2
    : status === "Pending"
    ? Clock
    : AlertCircle;



  return (

    <span

      className={`badge ${styles[status] || styles.Pending}`}

    >

      <Icon className="h-3 w-3"/>

      {status}

    </span>

  );

}