import { useCallback, useState } from "react";

/** State untuk `<Screen refreshing onRefresh>`: indikator tampil sampai semua pemuatan selesai. */
export function usePullRefresh(...refreshers: (() => unknown)[]) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled(refreshers.map((refresh) => Promise.resolve(refresh())));
    setRefreshing(false);
  }, [refreshers]);
  return { refreshing, onRefresh: () => void onRefresh() };
}
