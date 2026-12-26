import type { StateStorage } from "zustand/middleware";

import { apiBaseUrl, useMock } from "@/services/http";
import { showBanner } from "@/store/in-app-banner-store";

import { registerSecureKey, secureGet, secureRemove, secureSet, secureStoreAvailable } from "./secure-storage";

export const canRestoreSession = !useMock && !!apiBaseUrl && secureStoreAvailable;

/** Penanda bahwa ada sesi tersimpan yang boleh dihapus. */
let stored = false;

type Envelope = { apiBaseUrl?: string };

function parse(value: string | null) {
  try {
    return value ? (JSON.parse(value) as Envelope | null) : null;
  } catch {
    return null;
  }
}

/** Sebagian iOS menolak nilai SecureStore di atas ±2 KB (materi Sesi 4). */
const MAX_BYTES = 2048;
const byteLength = (value: string) => encodeURI(value).replace(/%[0-9A-F]{2}/g, "_").length;

/**
 * Bila sesi melebihi batas, simpan refresh token saja: `restoreSession` mengambil access token dan profil
 * baru dari server. Bila masih ditolak perangkat, penulisan gagal dan banner peringatan tampil.
 */
function serialize<T extends { state: { token: object } }>(envelope: T) {
  const full = JSON.stringify(envelope);
  if (byteLength(full) <= MAX_BYTES) return full;
  return JSON.stringify({ ...envelope, state: { token: { ...envelope.state.token, accessToken: "" }, user: null } });
}

/**
 * Adapter SecureStore untuk `persist` sesi (materi Sesi 4). Tambahan atas adapter dasar:
 * sesi terikat ke `apiBaseUrl`, demo dan web tidak menyimpan apa pun, dan nilai rusak tidak menahan hidrasi.
 */
export const expoSecureAdapter: StateStorage = {
  getItem: async (name) => {
    registerSecureKey(name);
    if (!canRestoreSession) return null;
    const value = await secureGet(name);
    const saved = parse(value);
    if (value !== null && !saved) await secureRemove(name).catch(() => undefined);
    if (saved?.apiBaseUrl !== apiBaseUrl) return null;
    stored = true;
    return value;
  },
  setItem: async (name, value) => {
    registerSecureKey(name);
    if (!canRestoreSession) return;
    const next = JSON.parse(value) as { state: { token: object | null } };
    try {
      if (next.state.token) {
        stored = true;
        await secureSet(name, serialize({ ...next, state: { ...next.state, token: next.state.token }, apiBaseUrl }));
      } else if (stored) {
        // Tanpa penanda ini, gagal baca sesaat saat hidrasi akan menghapus sesi yang masih sah.
        stored = false;
        await secureRemove(name);
      }
    } catch {
      showBanner({ title: "Sesi tidak tersimpan", message: "Kamu mungkin perlu masuk kembali saat aplikasi dibuka ulang.", tone: "warning" });
    }
  },
  removeItem: async (name) => {
    await secureRemove(name);
  },
};
