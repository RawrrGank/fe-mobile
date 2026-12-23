import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { createSafeStorage } from "@/lib/persist-storage";

/** Penanda milik perangkat, bukan akun: sengaja tidak dihapus saat logout. */
type DeviceState = {
  /** Slide sambutan hanya tampil pada peluncuran pertama. */
  welcomeSeen: boolean;
  /** Kode outlet terakhir yang dipakai CASHIER untuk masuk. */
  outletCode: string;
  markWelcomeSeen: () => void;
  rememberOutletCode: (code: string) => void;
};

/** Versi sebelumnya menyimpan keduanya sebagai file (native) atau localStorage (web). Dibaca sekali saat pindah. */
function readOldValue(key: string) {
  try {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(key) ?? "";
    const file = new File(Paths.document, key);
    return file.exists ? file.textSync() : "";
  } catch {
    return "";
  }
}

function legacy() {
  const welcomeSeen = readOldValue("wondr-welcome-seen") === "1";
  const outletCode = readOldValue("wondr-cashier-outlet-code");
  return welcomeSeen || outletCode ? JSON.stringify({ state: { welcomeSeen, outletCode }, version: 1 }) : null;
}

export const useDevice = create<DeviceState>()(persist((set) => ({
  welcomeSeen: false,
  outletCode: "",
  markWelcomeSeen: () => set({ welcomeSeen: true }),
  rememberOutletCode: (outletCode) => set({ outletCode }),
}), {
  name: "device-flags",
  version: 1,
  // Gagal menyimpan penanda tidak boleh menghalangi masuk.
  storage: createSafeStorage(AsyncStorage, { legacy, onWriteError: () => undefined }),
  partialize: ({ welcomeSeen, outletCode }) => ({ welcomeSeen, outletCode }),
}));
