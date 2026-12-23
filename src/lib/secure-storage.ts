import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { createSafeStorage } from "./persist-storage";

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

/** Gagal baca (mis. keystore tidak bisa mendekripsi) dianggap kosong, supaya app tetap bisa dipakai untuk masuk ulang. */
export const secureGet = (key: string) =>
  secureStoreAvailable ? enqueue(() => SecureStore.getItemAsync(key)).catch(() => null) : Promise.resolve(null);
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

/**
 * Penyimpanan persist Zustand untuk data sensitif (NIK, telepon, dll.). Key otomatis terdaftar untuk dihapus saat logout.
 * SecureStore tidak menjamin nilai besar (sebagian iOS menolak di atas ±2.048 byte), jadi tulisan yang gagal tidak
 * membuat app crash, tetapi dilaporkan lewat `onWriteError`.
 */
export function createSecureStorage(key: string, onWriteError: (error: unknown) => void = () => undefined) {
  registerSecureKey(key);
  return createSafeStorage({ getItem: secureGet, setItem: secureSet, removeItem: secureRemove }, { onWriteError });
}
