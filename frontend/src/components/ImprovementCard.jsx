import { motion } from "framer-motion";
import { Lightbulb, Trash2 } from "lucide-react";


export default function ImprovementCard({ improvements, onDelete }) {

  return (

    <motion.div

      initial={{opacity:0,y:20}}
      animate={{opacity:1,y:0}}

      className="glass-card gradient-border p-6"

    >


      <div className="mb-5 flex items-center gap-3">


        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">

          <Lightbulb className="h-5 w-5 text-amber-500"/>

        </div>


        <div>

          <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
            Improvement Suggestions
          </h2>

          <p className="text-xs text-zinc-500">
            Steps to strengthen your resume
          </p>

        </div>


      </div>





      <div className="space-y-3">


        {
          improvements.map((item,index)=>{
            const text = typeof item === "string" ? item : item?.text;
            if (!text) return null;
            return (

            <motion.div

              key={item.id || text}

              initial={{
                opacity:0,
                x:-15
              }}

              animate={{
                opacity:1,
                x:0
              }}

              transition={{
                delay:index*0.1
              }}

              whileHover={{
                x:5
              }}


              className="flex items-start gap-3 rounded-xl border border-zinc-200 dark:border-white/10 p-4"

            >



              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-sm font-semibold text-amber-500">

                {index+1}

              </div>




              <div className="flex-1">

                <p className="text-sm text-zinc-700 dark:text-zinc-300">
                  {text}
                </p>


              </div>



              {onDelete && item.id && (
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-500"
                  aria-label="Delete improvement"
                >
                  <Trash2 className="h-4 w-4"/>
                </button>
              )}


            </motion.div>


          )})
        }


      </div>


    </motion.div>

  );

}
