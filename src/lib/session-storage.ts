import { apiBaseUrl, useMock } from "@/services/http";
import { readSavedToken, saveToken } from "@/store/refresh-token-store";

import { secureStoreAvailable } from "./secure-storage";

export const canRestoreSession = !useMock && !!apiBaseUrl && secureStoreAvailable;

export async function readRefreshToken() {
  if (!canRestoreSession) return null;
  const saved = await readSavedToken();
  return saved?.apiBaseUrl === apiBaseUrl && typeof saved.refreshToken === "string" ? saved.refreshToken : null;
}

export function writeRefreshToken(refreshToken: string | null) {
  if (!canRestoreSession) return Promise.resolve();
  return saveToken({ apiBaseUrl: refreshToken ? apiBaseUrl : null, refreshToken });
}
