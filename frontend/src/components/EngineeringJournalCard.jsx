import { motion } from "framer-motion";
import { BookOpen, CalendarDays, Rocket, CheckCircle2, ArrowRight } from "lucide-react";

export default function EngineeringJournalCard({ engineeringJournal }) {
  if (!engineeringJournal) return null;
  return (
    <div className="grid gap-4 md:grid-cols-3">

      {/* Today */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-emerald-500" />

          <h3 className="font-bold text-zinc-900 dark:text-white">
            Today I Learned
          </h3>
        </div>

        <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {engineeringJournal.today.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
              {item}
            </li>
          ))}
        </ul>
      </motion.div>


      {/* Yesterday */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-cyan-500" />

          <h3 className="font-bold text-zinc-900 dark:text-white">
            Recent Progress
          </h3>
        </div>

        <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {engineeringJournal.yesterday.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-500" />
              {item}
            </li>
          ))}
        </ul>
      </motion.div>


      {/* Next */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card p-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="h-5 w-5 text-amber-500" />

          <h3 className="font-bold text-zinc-900 dark:text-white">
            Next Steps
          </h3>
        </div>

        <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
          {engineeringJournal.next.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
              {item}
            </li>
          ))}
        </ul>
      </motion.div>

    </div>
  );
}
