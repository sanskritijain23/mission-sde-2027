import { motion } from "framer-motion";
import AnimatedProgressBar from "./AnimatedProgressBar";


export default function DevelopmentTrackCard({title,items}) {


  return (

    <motion.div

      initial={{opacity:0,y:20}}
      animate={{opacity:1,y:0}}

      className="glass-card p-5"

    >

      <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-5">
        {title}
      </h2>


      <div className="space-y-4">


        {items.map((item, index)=>(


          <div
            key={`${item.name}-${index}`}
            className="rounded-xl border border-zinc-200 p-4 transition-colors duration-300 hover:border-emerald-500/30 dark:border-white/10"
          >


            <div className="flex justify-between mb-2">


              <h3 className="font-medium text-zinc-800 dark:text-white">
                {item.name}
              </h3>


              <span className="text-sm font-semibold text-emerald-500">
                {item.progress}%
              </span>


            </div>


            <AnimatedProgressBar progress={item.progress} color="emerald" />


            {
              item.status && (

                <p className="mt-2 text-xs text-zinc-500">
                  {item.status}
                </p>

              )
            }


          </div>


        ))}


      </div>


    </motion.div>

  );

}
