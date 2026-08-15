import { Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';

/** Full-section loading spinner, styled to match the app's glass-card language. */
export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="glass-card flex flex-col items-center justify-center gap-3 p-12 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
    </div>
  );
}

/** Full-section error state with a retry button. */
export function ErrorState({ message, onRetry }) {
  return (
    <div className="glass-card flex flex-col items-center justify-center gap-3 p-12 text-center">
      <AlertTriangle className="h-6 w-6 text-red-500" />
      <p className="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
        {message || 'Something went wrong while loading this page.'}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-2 rounded-lg bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-500 transition-colors hover:bg-emerald-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}

/**
 * Wraps a page's content with loading/error/retry handling driven by
 * useApiView's { status, error, refetch }. Renders children only once
 * data has successfully loaded.
 */
export default function PageState({ status, error, onRetry, children }) {
  if (status === 'loading') {
    return <LoadingState />;
  }
  if (status === 'error') {
    return <ErrorState message={error?.message} onRetry={onRetry} />;
  }
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      {children}
    </motion.div>
  );
}
