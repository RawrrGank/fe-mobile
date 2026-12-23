import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { createJSONStorage } from "zustand/middleware";

/** SecureStore hanya ada di Android/iOS; di web semua operasi menjadi no-op. */
export const secureStoreAvailable = Platform.OS === "android" || Platform.OS === "ios";

/**
 * Semua operasi SecureStore lewat satu antrean berurutan, supaya tulisan yang tertunda
 * (mis. token hasil rotasi atau draf pendaftaran) tidak bisa menimpa penghapusan saat logout.
 */
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);
  queue = run.catch(() => undefined);
  return run;
}

/** SecureStore tidak bisa mendaftar key, jadi setiap key yang dipakai app harus terdaftar agar ikut terhapus saat logout. */
const registeredKeys = new Set<string>();
export function registerSecureKey(key: string) {
  registeredKeys.add(key);
  return key;
}

export const secureGet = (key: string) =>
  secureStoreAvailable ? enqueue(() => SecureStore.getItemAsync(key)) : Promise.resolve(null);
export const secureSet = (key: string, value: string) =>
  secureStoreAvailable ? enqueue(() => SecureStore.setItemAsync(key, value)) : Promise.resolve();
export const secureRemove = (key: string) =>
  secureStoreAvailable ? enqueue(() => SecureStore.deleteItemAsync(key)) : Promise.resolve();

/**
 * Menghapus SEMUA data di SecureStore milik app (token, draf pendaftaran, dan key lain yang terdaftar).
 * Semua key tetap dicoba meski ada yang gagal; kegagalan dilaporkan setelah semuanya selesai.
 */
export async function clearSecureData() {
  const results = await Promise.allSettled([...registeredKeys].map(secureRemove));
  const failed = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
  if (failed) throw failed.reason;
}

/** Penyimpanan persist Zustand untuk data sensitif (NIK, telepon, dll.). Key otomatis terdaftar untuk dihapus saat logout. */
export function createSecureStorage(key: string) {
  registerSecureKey(key);
  return createJSONStorage(() => ({
    getItem: (name) => secureGet(name),
    // Tulis draf bersifat best-effort: batas ukuran platform tidak boleh membuat aplikasi crash.
    setItem: (name, value) => secureSet(name, value).catch(() => undefined),
    removeItem: (name) => secureRemove(name),
  }));
}
