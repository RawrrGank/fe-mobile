import AsyncStorage from "@react-native-async-storage/async-storage";

import { apiBaseUrl } from "./http";

export type CpmAttempt = { id: string; amount: number; outletId: string };
const key = (userId: string) => `merchant:cpm:${apiBaseUrl}:${userId}`;

export const cpmAttempt = {
  async read(userId: string): Promise<CpmAttempt | null> {
    const value = await AsyncStorage.getItem(key(userId));
    if (!value) return null;
    const attempt: unknown = JSON.parse(value);
    if (typeof attempt !== "object" || !attempt || !("id" in attempt) || typeof attempt.id !== "string"
      || !("amount" in attempt) || typeof attempt.amount !== "number" || !Number.isSafeInteger(attempt.amount)
      || !("outletId" in attempt) || typeof attempt.outletId !== "string") throw new Error("Data pembayaran terakhir tidak terbaca.");
    return { id: attempt.id, amount: attempt.amount, outletId: attempt.outletId };
  },
  save: (userId: string, attempt: CpmAttempt) => AsyncStorage.setItem(key(userId), JSON.stringify(attempt)),
  async clear(userId: string, id: string) {
    if ((await cpmAttempt.read(userId))?.id === id) await AsyncStorage.removeItem(key(userId));
  },
};
