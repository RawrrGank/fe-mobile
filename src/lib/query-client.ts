import { QueryClient } from "@tanstack/react-query";

/**
 * Cache data server (TanStack Query v5). Kegagalan ditampilkan per bagian dengan tombol "Coba lagi",
 * jadi query tidak mengulang otomatis. Cache dikosongkan saat logout (lihat `useSession.logout`).
 */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15_000, refetchOnWindowFocus: false } },
});

/** Kunci query selalu memuat outlet agar data outlet lain tidak tercampur. */
export const queryKeys = {
  home: (outletId: string | null) => ["home", outletId] as const,
  revenue: (outletId: string | null) => ["revenue", outletId] as const,
};
