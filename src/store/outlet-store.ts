import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type OutletState = {
  selectedOutletId: string | null;
  checkoutOutletId: string | null;
  revision: number;
  select: (id: string | null) => void;
  selectCheckout: (id: string | null) => void;
  invalidate: () => void;
  reset: () => void;
};

/** Pilihan outlet disimpan di perangkat; logout memanggil `reset()` sehingga tersimpan kosong. */
export const useOutletStore = create<OutletState>()(persist((set) => ({
  selectedOutletId: null,
  checkoutOutletId: null,
  revision: 0,
  select: (selectedOutletId) => set({ selectedOutletId }),
  selectCheckout: (checkoutOutletId) => set({ checkoutOutletId }),
  invalidate: () => set(({ revision }) => ({ revision: revision + 1 })),
  reset: () => set({ selectedOutletId: null, checkoutOutletId: null }),
}), {
  name: "outlet-selection",
  version: 1,
  storage: createJSONStorage(() => AsyncStorage),
  partialize: ({ selectedOutletId, checkoutOutletId }) => ({ selectedOutletId, checkoutOutletId }),
}));
