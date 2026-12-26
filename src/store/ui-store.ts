import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appStorage } from "@/lib/persist-storage";

/** Preferensi tampilan milik perangkat: sengaja tidak dihapus saat logout. */
type UiState = {
  /** `false` menyamarkan nominal saldo, uang masuk, dan settlement di semua layar. */
  balanceVisible: boolean;
  toggleBalance: () => void;
};

export const useUiStore = create<UiState>()(persist((set) => ({
  balanceVisible: true,
  toggleBalance: () => set((state) => ({ balanceVisible: !state.balanceVisible })),
}), {
  name: "ui-prefs",
  version: 1,
  storage: appStorage,
  partialize: ({ balanceVisible }) => ({ balanceVisible }),
}));
