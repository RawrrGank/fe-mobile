import { useCallback, useEffect, useRef, useState } from "react";

import type { Page } from "@/services/pos";

/**
 * Loads a paginated endpoint page by page. `load` must be memoized: a new function resets the list.
 * Stale responses (after a reset) are ignored.
 */
export function usePagedList<T>(load: (page: number) => Promise<Page<T>>, keyOf: (item: T) => string) {
  const [items, setItems] = useState<T[]>([]);
  const [loadedFor, setLoadedFor] = useState<typeof load>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasNext, setHasNext] = useState(false);
  const [total, setTotal] = useState<number>();
  const state = useRef({ id: 0, inFlight: false, page: 0, attempted: 1, load: undefined as typeof load | undefined });

  const fetchPage = useCallback(async (page: number) => {
    const current = state.current;
    if (current.inFlight && page !== 1) return;
    current.inFlight = true;
    current.attempted = page;
    const id = ++current.id;
    if (page === 1 && current.load !== load) {
      current.load = load;
      setLoadedFor(() => load);
      setItems([]);
      setHasNext(false);
      setTotal(undefined);
      current.page = 0;
    }
    setLoading(true);
    setError("");
    try {
      const result = await load(page);
      if (id !== current.id) return;
      setItems((list) => {
        const merged = new Map((page === 1 ? [] : list).map((item) => [keyOf(item), item]));
        for (const item of result.data) merged.set(keyOf(item), item);
        return Array.from(merged.values());
      });
      current.page = page;
      setHasNext(page < result.meta.totalPages);
      setTotal(result.meta.total);
    } catch (failure) {
      if (id === current.id) setError(failure instanceof Error ? failure.message : "Gagal memuat data.");
    } finally {
      if (id === current.id) {
        current.inFlight = false;
        setLoading(false);
      }
    }
    // keyOf is treated as stable; callers pass a module-level or inline pure function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  useEffect(() => {
    const current = state.current;
    const timer = setTimeout(() => void fetchPage(1), 0);
    return () => {
      clearTimeout(timer);
      current.id += 1;
      current.inFlight = false;
    };
  }, [fetchPage]);

  return {
    items: loadedFor === load ? items : [],
    setItems,
    loading: loadedFor !== load || loading,
    error: loadedFor === load ? error : "",
    hasNext: loadedFor === load && hasNext,
    total: loadedFor === load ? total : undefined,
    refresh: useCallback(() => void fetchPage(1), [fetchPage]),
    loadMore: useCallback(() => {
      if (!state.current.inFlight) void fetchPage(state.current.page + 1);
    }, [fetchPage]),
    retry: useCallback(() => void fetchPage(state.current.attempted), [fetchPage]),
  };
}
