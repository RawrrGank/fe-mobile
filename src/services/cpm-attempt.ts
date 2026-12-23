import AsyncStorage from "@react-native-async-storage/async-storage";

import { useCpmAttempts } from "@/store/cpm-attempt-store";

import { apiBaseUrl } from "./http";

export type CpmAttempt = { id: string; amount: number; outletId: string };
const key = (userId: string) => `${apiBaseUrl}:${userId}`;
/** Key AsyncStorage sebelum persist; percobaan yang masih menggantung saat app diperbarui tidak boleh hilang. */
const legacyKey = (userId: string) => `merchant:cpm:${key(userId)}`;

function parse(attempt: unknown): CpmAttempt {
  if (typeof attempt !== "object" || !attempt || !("id" in attempt) || typeof attempt.id !== "string"
    || !("amount" in attempt) || typeof attempt.amount !== "number" || !Number.isSafeInteger(attempt.amount)
    || !("outletId" in attempt) || typeof attempt.outletId !== "string") throw new Error("Data pembayaran terakhir tidak terbaca.");
  return { id: attempt.id, amount: attempt.amount, outletId: attempt.outletId };
}

async function write(userId: string, attempt: CpmAttempt | null) {
  const previous = useCpmAttempts.getState().attempts;
  const attempts = { ...previous };
  if (attempt) attempts[key(userId)] = attempt;
  else delete attempts[key(userId)];
  try {
    await (useCpmAttempts.setState({ attempts }) as unknown as Promise<void>);
  } catch (error) {
    useCpmAttempts.setState({ attempts: previous });
    throw error;
  }
}

async function ready() {
  if (!useCpmAttempts.persist.hasHydrated()) await useCpmAttempts.persist.rehydrate();
}

export const cpmAttempt = {
  async read(userId: string): Promise<CpmAttempt | null> {
    await ready();
    const stored = useCpmAttempts.getState().attempts[key(userId)];
    if (stored) return parse(stored);
    const old = await AsyncStorage.getItem(legacyKey(userId));
    if (!old) return null;
    const attempt = parse(JSON.parse(old));
    await write(userId, attempt);
    await AsyncStorage.removeItem(legacyKey(userId));
    return attempt;
  },
  async save(userId: string, attempt: CpmAttempt) {
    await ready();
    await write(userId, attempt);
  },
  async clear(userId: string, id: string) {
    if ((await cpmAttempt.read(userId))?.id === id) await write(userId, null);
  },
};
