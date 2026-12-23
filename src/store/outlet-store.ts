import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appStorage } from "@/lib/persist-storage";
import { queryClient, queryKeys } from "@/lib/query-client";

type OutletState = {
  selectedOutletId: string | null;
  checkoutOutletId: string | null;
  select: (id: string | null) => void;
  selectCheckout: (id: string | null) => void;
  invalidate: () => void;
  reset: () => void;
};

/** Pilihan outlet disimpan di perangkat; logout memanggil `reset()` sehingga tersimpan kosong. */
export const useOutletStore = create<OutletState>()(persist((set) => ({
  selectedOutletId: null,
  checkoutOutletId: null,
  select: (selectedOutletId) => set({ selectedOutletId }),
  selectCheckout: (checkoutOutletId) => set({ checkoutOutletId }),
  /** Data outlet berubah (ajuan, kasir, nonaktif): semua query "outlets" di cache dimuat ulang. */
  invalidate: () => { void queryClient.invalidateQueries({ queryKey: queryKeys.outletsAll }); },
  reset: () => set({ selectedOutletId: null, checkoutOutletId: null }),
}), {
  name: "outlet-selection",
  version: 1,
  storage: appStorage,
  partialize: ({ selectedOutletId, checkoutOutletId }) => ({ selectedOutletId, checkoutOutletId }),
}));
