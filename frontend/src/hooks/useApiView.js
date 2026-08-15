import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Fetches a "view" (e.g. fetchDashboardView()) and exposes
 * { data, status, error, refetch } for pages to drive their
 * loading/error/retry UI (see components/PageState.jsx).
 *
 * status: 'loading' | 'success' | 'error'
 */
export function useApiView(fetchFn, deps = []) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const load = useCallback(() => {
    const id = ++requestId.current;
    setStatus('loading');
    setError(null);

    fetchFn()
      .then((result) => {
        if (id !== requestId.current) return; // stale response, ignore
        setData(result);
        setStatus('success');
      })
      .catch((err) => {
        if (id !== requestId.current) return;
        setError(err);
        setStatus('error');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { data, status, error, refetch: load };
}
