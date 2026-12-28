import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from "expo-crypto";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { createSafeStorage } from "@/lib/persist-storage";
import { secureGet, secureRemove, secureSet, secureStoreAvailable } from "@/lib/secure-storage";

import { showBanner } from "./in-app-banner-store";

export const PIN_LENGTH = 6;
export const MAX_PIN_ATTEMPTS = 5;
/** Kembali dari kamera, galeri, atau lembar bagikan dalam jeda ini tidak meminta PIN lagi. */
export const LOCK_AFTER_MS = 30_000;

/** `owner` mengikat PIN ke satu akun, jadi akun lain di HP yang sama membuat PIN sendiri. */
type PinRecord = { owner: string; salt: string; hash: string; failed: number; biometric: boolean };
type PinResult = "ok" | "wrong" | "blocked";

type AppLockState = {
  record: PinRecord | null;
  /** `true` sejak aplikasi dibuka sampai PIN/biometrik benar atau pemilik baru saja masuk dengan password. */
  locked: boolean;
  /** Pemilik sedang mengganti PIN dari Akun. */
  changing: boolean;
  /** Aksi sensitif yang menunggu verifikasi ulang. */
  request: { reason: string } | null;
  setPin: (owner: string, pin: string, biometric: boolean) => Promise<void>;
  checkPin: (pin: string) => Promise<PinResult>;
  setBiometric: (biometric: boolean) => void;
  /** Biometrik berhasil: hitungan PIN salah kembali ke nol. */
  passBiometric: () => void;
  lock: () => void;
  /** Pemilik baru saja masuk dengan password: tidak perlu PIN, dan hitungan salah kembali ke nol. */
  signedIn: () => void;
  unlock: () => void;
  /** Logout: PIN tetap disimpan untuk akun yang sama. */
  reset: () => void;
  /** Lupa PIN atau salah terlalu sering: PIN harus dibuat ulang. */
  forget: () => void;
};

const KEY = "wondr-app-lock";
const hashPin = (salt: string, pin: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

let settle: ((ok: boolean) => void) | undefined;

/** Menutup permintaan verifikasi yang sedang tampil. */
export function finishVerification(ok: boolean) {
  const done = settle;
  settle = undefined;
  useAppLock.setState({ request: null });
  done?.(ok);
}

export const useAppLock = create<AppLockState>()(persist((set, get) => ({
  record: null,
  locked: true,
  changing: false,
  request: null,
  setPin: async (owner, pin, biometric) => {
    const salt = randomUUID();
    const hash = await hashPin(salt, pin);
    set({ record: { owner, salt, hash, failed: 0, biometric }, locked: false, changing: false });
  },
  checkPin: async (pin) => {
    const saved = get().record;
    if (!saved) return "wrong";
    if (saved.failed >= MAX_PIN_ATTEMPTS) return "blocked";
    // Dicatat sebelum diperiksa, jadi menutup paksa aplikasi tidak menghapus hitungan.
    const attempt = { ...saved, failed: saved.failed + 1 };
    set({ record: attempt });
    const ok = (await hashPin(saved.salt, pin)) === saved.hash;
    if (get().record !== attempt) return "wrong"; // keluar akun di tengah pemeriksaan
    if (!ok) return attempt.failed >= MAX_PIN_ATTEMPTS ? "blocked" : "wrong";
    set({ record: { ...attempt, failed: 0 } });
    return "ok";
  },
  setBiometric: (biometric) => set(({ record }) => ({ record: record && { ...record, biometric } })),
  passBiometric: () => set(({ record }) => ({ record: record && { ...record, failed: 0 } })),
  lock: () => {
    finishVerification(false);
    set({ locked: true, changing: false });
  },
  signedIn: () => set(({ record }) => ({ record: record && { ...record, failed: 0 }, locked: false })),
  unlock: () => set({ locked: false }),
  reset: () => {
    finishVerification(false);
    set({ locked: true, changing: false });
  },
  forget: () => set({ record: null }),
}), {
  name: KEY,
  version: 1,
  // Sengaja tidak didaftarkan ke `clearSecureData`, supaya PIN bertahan setelah logout.
  storage: createSafeStorage({ getItem: secureGet, setItem: secureSet, removeItem: secureRemove }, { onWriteError: () => showBanner({
    title: "PIN tidak tersimpan", message: "Kamu mungkin perlu membuat PIN lagi saat aplikasi dibuka ulang.", tone: "warning",
  }) }),
  partialize: ({ record }) => ({ record }),
}));

/**
 * Meminta PIN/biometrik pemilik sebelum aksi sensitif. `true` hanya bila berhasil.
 * Web tidak punya SecureStore dan hanya dipakai untuk pengembangan, jadi langsung lolos.
 * Ini perlindungan di perangkat; server belum memeriksa PIN.
 */
export function verifyOwner(reason: string): Promise<boolean> {
  if (!secureStoreAvailable) return Promise.resolve(true);
  const { record, locked, request } = useAppLock.getState();
  if (!record || locked || request) return Promise.resolve(false);
  return new Promise((resolve) => {
    settle = resolve;
    useAppLock.setState({ request: { reason } });
  });
}
