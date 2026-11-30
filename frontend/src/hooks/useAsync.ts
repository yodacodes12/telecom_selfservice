import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

interface Settled<T> {
  key: string;
  data: T | null;
  error: string | null;
}

/**
 * Runs an async loader on mount, whenever `deps` change, and on reload().
 * Loading is derived (the latest request has not settled yet) rather than set
 * synchronously inside the effect, and stale responses are ignored.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
  const [tick, setTick] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const loaderRef = useRef(loader);
  useLayoutEffect(() => {
    loaderRef.current = loader;
  });

  const key = JSON.stringify([tick, ...deps]);

  useEffect(() => {
    let cancelled = false;
    loaderRef
      .current()
      .then((data) => !cancelled && setSettled({ key, data, error: null }))
      .catch((err) => !cancelled && setSettled({ key, data: null, error: getErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const current = settled?.key === key ? settled : null;
  return { data: current?.data ?? null, error: current?.error ?? null, loading: !current, reload };
}
