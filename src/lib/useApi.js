import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

/**
 * GET an /api path and track loading / error state.
 * Refetches when `path` changes. `reload()` refetches without showing the skeleton again.
 */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const controller = useRef(null);

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      if (!path) return;
      controller.current?.abort();
      const ctrl = new AbortController();
      controller.current = ctrl;
      if (!quiet) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await api(path, { signal: ctrl.signal });
        if (!ctrl.signal.aborted) setState({ data, error: null, loading: false });
      } catch (error) {
        if (error.name !== 'AbortError' && !ctrl.signal.aborted) setState((s) => ({ ...s, error, loading: false }));
      }
    },
    [path],
  );

  useEffect(() => {
    load();
    return () => controller.current?.abort();
  }, [load]);

  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), []);

  return { ...state, reload: () => load({ quiet: true }), retry: () => load(), setData };
}
