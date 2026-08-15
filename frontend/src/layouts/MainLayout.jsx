import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-surface-900">
      <Sidebar />
      <main className="flex-1 overflow-x-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="mesh-bg min-h-screen"
        >
          <div className="mx-auto max-w-7xl px-4 py-8 pt-16 lg:px-8 lg:py-10 lg:pt-10">
            <Outlet />
          </div>
        </motion.div>
      </main>
    </div>
  );
}
