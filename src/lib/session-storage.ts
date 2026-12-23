import { apiBaseUrl, useMock } from "@/services/http";

import { registerSecureKey, secureGet, secureRemove, secureSet, secureStoreAvailable } from "./secure-storage";

const key = registerSecureKey("wondr-refresh-token");
export const canRestoreSession = !useMock && !!apiBaseUrl && secureStoreAvailable;

export async function readRefreshToken() {
  if (!canRestoreSession) return null;
  const value = await secureGet(key);
  if (!value) return null;
  const saved = JSON.parse(value) as { apiBaseUrl?: string; refreshToken?: string } | null;
  return saved?.apiBaseUrl === apiBaseUrl && typeof saved.refreshToken === "string" ? saved.refreshToken : null;
}

/** Antrean di secure-storage menyelesaikan tulisan lama lebih dulu, jadi logout tidak meninggalkan token hasil rotasi. */
export function writeRefreshToken(refreshToken: string | null) {
  if (!canRestoreSession) return Promise.resolve();
  return refreshToken ? secureSet(key, JSON.stringify({ apiBaseUrl, refreshToken })) : secureRemove(key);
}
