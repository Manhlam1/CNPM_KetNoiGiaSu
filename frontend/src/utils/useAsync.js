// @ts-check
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Gọi API khi component mount / khi deps đổi.
 * const { data, loading, error, reload, setData } = useAsync(() => http.get('/x'), [id])
 * @template T
 * @param {() => Promise<T>} fn
 * @param {import('react').DependencyList} [deps]
 */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState(/** @type {{ data: T | null, loading: boolean, error: any }} */ ({ data: null, loading: true, error: null }));
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const seq = useRef(0);

  const run = useCallback(
    /** @param {{ silent?: boolean }} [opts] silent: tải lại ngầm, không hiện trạng thái đang tải */
    async ({ silent } = {}) => {
      const id = ++seq.current;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await fnRef.current();
        if (id === seq.current) setState({ data, loading: false, error: null });
        return data;
      } catch (error) {
        if (id === seq.current) setState((s) => ({ ...s, loading: false, error }));
        return undefined;
      }
    },
    [],
  );

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const setData = useCallback(
    /** @param {T | null | ((prev: T | null) => T | null)} updater */
    (updater) =>
      setState((s) => ({ ...s, data: typeof updater === 'function' ? /** @type {(prev: T | null) => T | null} */ (updater)(s.data) : updater })),
    [],
  );
  return { ...state, reload: run, setData };
}
