import { QueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";

/**
 * Cache data server (TanStack Query v5). Kegagalan ditampilkan per bagian dengan tombol "Coba lagi",
 * jadi query tidak mengulang otomatis (`retry: false`). Cache dikosongkan saat logout (lihat `store/logout-reset.ts`).
 *
 * - `staleTime` 15 dtk, lebih pendek dari saran materi (30-60 dtk): status pembayaran dan stok cepat berubah.
 * - `gcTime` memakai bawaan 5 menit.
 * - Data basi dimuat ulang saat app kembali aktif atau jaringan pulih (lihat `query-lifecycle.ts`).
 * - `offlineFirst`: tanpa jaringan permintaan tetap dicoba dan berakhir galat + "Coba lagi", bukan loading tanpa akhir.
 * - Mutasi `always`: aksi uang tidak boleh ditahan lalu terkirim sendiri saat jaringan pulih.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 15_000, refetchOnWindowFocus: Platform.OS !== "web", networkMode: "offlineFirst" },
    mutations: { networkMode: "always" },
  },
});

/** Kunci query selalu memuat outlet agar data outlet lain tidak tercampur. */
export const queryKeys = {
  home: (outletId: string | null) => ["home", outletId] as const,
  revenue: (outletId: string | null) => ["revenue", outletId] as const,
  /** Awalan semua daftar outlet; `invalidateQueries({ queryKey: queryKeys.outletsAll })` memuat ulang semuanya. */
  outletsAll: ["outlets"] as const,
  outlets: (status?: string) => ["outlets", status ?? "all"] as const,
  noteTemplates: (outletId: string | undefined, kind: string) => ["note-templates", outletId, kind] as const,
};

/**
 * Kelompok kunci yang perlu dimuat ulang setelah sebuah aksi tulis. Awalan kunci dipakai, jadi
 * `["pos"]` mencakup kategori, detail produk, dan pilihan komponen paket.
 */
const invalidationGroups = {
  catalog: [["pos"], ["products"], ["kasir-products"], ["cashier-stock"], ["low-stock"], ["reports"]],
  cashiers: [["cashiers"], ["cashier-logins"]],
  sales: [["orders"], ["kasir-orders"], ["kasir-summary"], ["sales-orders"], ["payments"], ["reports"], ["low-stock"],
    ["products"], ["kasir-products"], ["cashier-stock"], ["settlements"], ["outlets", "form"], ["shifts"]],
  outlets: [["outlets"], ["settlements"]],
  posModule: [["pos"], ["products"], ["kasir-products"], ["cashiers"], ["reports"], ["home"]],
  inbox: [["home"]],
  support: [["support"]],
  shifts: [["shifts"]],
} as const;

export type InvalidationGroup = keyof typeof invalidationGroups;

/** Hanya query yang sedang aktif dimuat ulang; sisanya ditandai basi dan dimuat saat dibuka. */
export function invalidateGroup(group: InvalidationGroup) {
  return Promise.all(invalidationGroups[group].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
