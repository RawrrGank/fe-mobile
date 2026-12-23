import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { createSafeStorage } from "@/lib/persist-storage";

/**
 * Percobaan bayar CPM yang belum pasti, per lingkungan API dan pengguna. Sengaja TIDAK dihapus saat logout:
 * ID-nya dipakai ulang agar pelanggan tidak tertagih dua kali setelah masuk lagi.
 * Tulisan yang gagal diteruskan ke pemanggil, jadi pembayaran tidak dikirim sebelum percobaannya tersimpan.
 */
export const useCpmAttempts = create<{ attempts: Record<string, unknown> }>()(persist(immer(() => ({
  attempts: {} as Record<string, unknown>,
})), {
  name: "cpm-attempts",
  version: 1,
  storage: createSafeStorage(AsyncStorage),
  partialize: ({ attempts }) => ({ attempts }),
}));
