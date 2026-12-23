import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { registerSecureKey, secureGet, secureRemove, secureSet } from "@/lib/secure-storage";

export type SavedToken = { apiBaseUrl: string | null; refreshToken: string | null };

const key = registerSecureKey("wondr-refresh-token");
const version = 1;

/**
 * Semua tulisan masuk antrean SecureStore secara sinkron saat `set` dipanggil, jadi urutan token hasil rotasi
 * dan penghapusan saat logout terjaga. Tidak ada token berarti key dihapus, bukan disimpan kosong.
 */
const storage = createJSONStorage<SavedToken>(() => ({
  getItem: async (name) => {
    const value = await secureGet(name);
    if (value === null) return null;
    try {
      const saved = JSON.parse(value) as Partial<SavedToken> & { state?: SavedToken } | null;
      // Simpanan sebelum persist berbentuk { apiBaseUrl, refreshToken } tanpa pembungkus.
      return !saved || saved.state ? value : JSON.stringify({ state: saved, version });
    } catch {
      // Nilai rusak dihapus, supaya layar "Sesi belum bisa dibuka" tidak berulang.
      await secureRemove(name).catch(() => undefined);
      return null;
    }
  },
  setItem: (name, value) => {
    const { state } = JSON.parse(value) as { state: SavedToken };
    return state.refreshToken ? secureSet(name, value) : secureRemove(name);
  },
  removeItem: secureRemove,
}))!;

/** Refresh token beserta lingkungan API pemiliknya. Tidak dihidrasi otomatis: dibaca langsung saat dibutuhkan. */
export const useRefreshToken = create<SavedToken>()(persist(immer((): SavedToken => ({
  apiBaseUrl: null,
  refreshToken: null,
})), {
  name: key,
  version,
  storage,
  skipHydration: true,
  partialize: ({ apiBaseUrl, refreshToken }) => ({ apiBaseUrl, refreshToken }),
}));

export const readSavedToken = async () => (await storage.getItem(key))?.state;

/** Promise-nya menolak bila SecureStore gagal menulis, supaya pemanggil bisa memberi tahu pengguna. */
export const saveToken = (saved: SavedToken) => useRefreshToken.setState(saved) as unknown as Promise<void>;
