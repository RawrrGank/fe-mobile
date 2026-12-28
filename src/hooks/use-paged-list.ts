import { useInfiniteQuery, useQueryClient, type InfiniteData, type QueryKey } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { errorMessage } from "@/lib/errors";

/** Bentuk minimal halaman yang dibutuhkan; `Page` dari service pos/orders/payments semuanya memenuhinya. */
type Page<T> = { data: T[]; meta: { totalPages: number; total?: number } };
type Pages<T> = InfiniteData<Page<T>, number>;

/**
 * Endpoint berhalaman lewat `useInfiniteQuery`. `queryKey` harus memuat semua yang dipakai `load`
 * (outlet, filter, pencarian): kunci baru = daftar baru, daftar lama tidak tampil.
 * Daftar selalu dimuat ulang saat layar dibuka (`staleTime: 0`), data cache tampil dulu. Naikkan `staleTime`
 * bila memuat ulang berarti banyak permintaan, karena semua halaman yang sudah termuat diminta lagi.
 */
export function usePagedList<T>(queryKey: QueryKey, load: (page: number) => Promise<Page<T>>, keyOf: (item: T) => string, { staleTime = 0 }: { staleTime?: number } = {}) {
  const client = useQueryClient();
  // Kunci disalin ke string agar `refresh`/`updateItems` stabil walau pemanggil membuat array baru tiap render.
  const keyHash = JSON.stringify(queryKey);
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => load(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, _pages, lastParam) => (lastParam < last.meta.totalPages ? lastParam + 1 : undefined),
    staleTime,
  });
  const { data, fetchNextPage, refetch, isFetchNextPageError, isFetching, hasNextPage } = query;

  const items = useMemo(() => {
    const merged = new Map<string, T>();
    for (const page of data?.pages ?? []) for (const item of page.data) merged.set(keyOf(item), item);
    return Array.from(merged.values());
    // keyOf dianggap stabil: pemanggil memberi fungsi murni.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  /** Muat ulang dari halaman 1 saja (halaman lain dibuang, bukan dimuat ulang satu per satu). */
  const refresh = useCallback(() => {
    client.setQueryData<Pages<T>>(JSON.parse(keyHash) as QueryKey, (current) =>
      current && { pages: current.pages.slice(0, 1), pageParams: current.pageParams.slice(0, 1) });
    return refetch();
  }, [client, keyHash, refetch]);

  const retry = useCallback(() => {
    if (isFetchNextPageError) void fetchNextPage();
    else void refetch();
  }, [fetchNextPage, isFetchNextPageError, refetch]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetching]);

  /** Ubah item di cache tanpa memuat ulang (mis. tandai notifikasi dibaca). */
  const updateItems = useCallback((update: (item: T) => T) => {
    client.setQueryData<Pages<T>>(JSON.parse(keyHash) as QueryKey, (current) =>
      current && { ...current, pages: current.pages.map((page) => ({ ...page, data: page.data.map(update) })) });
  }, [client, keyHash]);

  return {
    items,
    loading: isFetching,
    error: query.isError && !isFetching ? errorMessage(query.error, "Gagal memuat data.") : "",
    hasNext: !!hasNextPage,
    total: data?.pages[0]?.meta.total,
    pageCount: data?.pages.length ?? 0,
    refresh,
    loadMore,
    retry,
    updateItems,
  };
}
