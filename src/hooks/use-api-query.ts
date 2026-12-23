import { useQuery, type QueryKey } from "@tanstack/react-query";
import { useCallback } from "react";

import { errorMessage } from "@/lib/errors";

/**
 * Pembungkus tipis `useQuery` dengan bentuk hasil yang sama seperti hook lama `usePaymentRequest` (sudah dihapus)
 * (`value`, `error`, `retry`), supaya layar cukup mengganti pemanggilan dan memberi kunci cache.
 * Kunci harus memuat semua yang dipakai `load` (outlet, filter, id). `load` tidak boleh mengembalikan `undefined`
 * (TanStack menganggapnya galat): pakai `enabled` untuk melewati pemuatan, atau kembalikan `null`.
 * Bawaan `staleTime: 0`: data cache tampil dulu, lalu dimuat ulang saat layar dibuka.
 */
export function useApiQuery<T>(queryKey: QueryKey, load: () => Promise<T>, options: { enabled?: boolean; staleTime?: number } = {}) {
  const query = useQuery({ queryKey, queryFn: () => load(), enabled: options.enabled ?? true, staleTime: options.staleTime ?? 0 });
  const { refetch } = query;
  const retry = useCallback(() => void refetch(), [refetch]);
  return {
    value: query.data,
    updatedAt: query.dataUpdatedAt,
    // Galat hilang selama memuat ulang, seperti perilaku lama (tombol "Coba lagi" tidak menampilkan galat basi).
    error: query.isError && !query.isFetching ? errorMessage(query.error) : undefined,
    loading: query.isPending && query.fetchStatus !== "idle",
    retry,
    /** Seperti `retry`, tetapi bisa ditunggu (tarik untuk memuat ulang). */
    refresh: refetch,
  };
}
