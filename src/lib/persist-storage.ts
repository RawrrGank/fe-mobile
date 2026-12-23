import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage, type StateStorage } from "zustand/middleware";

type Options = {
  /** Sekali baca dari format simpanan lama bila key persist belum ada. */
  legacy?: (name: string) => string | null | Promise<string | null>;
  /** Dipanggil saat tulisan gagal. Tanpa ini kegagalan diteruskan ke pemanggil `set`. */
  onWriteError?: (error: unknown) => void;
};

/**
 * Membungkus penyimpanan mentah untuk `persist`. Membaca tidak pernah melempar: galat baca dianggap kosong dan
 * JSON rusak dihapus. Kalau melempar, `persist` tidak pernah menandai hidrasi selesai dan splash tertahan selamanya.
 */
export function createSafeStorage(raw: StateStorage, { legacy, onWriteError }: Options = {}) {
  return createJSONStorage(() => ({
    getItem: async (name) => {
      try {
        const value = (await raw.getItem(name)) ?? (await legacy?.(name)) ?? null;
        if (value !== null) JSON.parse(value);
        return value;
      } catch {
        try {
          await raw.removeItem(name);
        } catch {
          // Tidak bisa dibersihkan sekarang; tetap lanjut dengan keadaan awal.
        }
        return null;
      }
    },
    setItem: (name, value) => {
      const written = Promise.resolve(raw.setItem(name, value));
      return onWriteError ? written.catch(onWriteError) : written;
    },
    removeItem: (name) => raw.removeItem(name),
  }));
}

/** Data biasa (non-sensitif). Data sensitif tidak boleh lewat sini. Tulisan bersifat best-effort. */
export const appStorage = createSafeStorage(AsyncStorage, { onWriteError: () => undefined });
