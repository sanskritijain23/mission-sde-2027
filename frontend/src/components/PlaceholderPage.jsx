import { motion } from 'framer-motion';
import { Construction } from 'lucide-react';

export default function PlaceholderPage({ title, description, icon: Icon = Construction }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex min-h-[60vh] flex-col items-center justify-center text-center"
    >
      <div className="glass-card mb-6 flex h-20 w-20 items-center justify-center rounded-2xl">
        <Icon className="h-10 w-10 text-emerald-500" />
      </div>
      <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">{title}</h1>
      <p className="mt-3 max-w-md text-zinc-500 dark:text-zinc-400">{description}</p>
      <div className="mt-6 rounded-full border border-dashed border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-400 dark:border-zinc-700">
        Coming Soon
      </div>
    </motion.div>
  );
}
