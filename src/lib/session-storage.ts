import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { apiBaseUrl, useMock } from "@/services/http";

const key = "wondr-refresh-token";
export const canRestoreSession = !useMock && !!apiBaseUrl && (Platform.OS === "android" || Platform.OS === "ios");

let pendingWrite = Promise.resolve();

export async function readRefreshToken() {
  if (!canRestoreSession) return null;
  await pendingWrite;
  const value = await SecureStore.getItemAsync(key);
  if (!value) return null;
  const saved = JSON.parse(value) as { apiBaseUrl?: string; refreshToken?: string } | null;
  return saved?.apiBaseUrl === apiBaseUrl && typeof saved.refreshToken === "string" ? saved.refreshToken : null;
}

export function writeRefreshToken(refreshToken: string | null) {
  if (!canRestoreSession) return Promise.resolve();
  // Finish earlier writes first so a logout cannot leave a rotated token behind.
  const write = pendingWrite.then(() => refreshToken
    ? SecureStore.setItemAsync(key, JSON.stringify({ apiBaseUrl, refreshToken }))
    : SecureStore.deleteItemAsync(key));
  pendingWrite = write.catch(() => undefined);
  return write;
}
