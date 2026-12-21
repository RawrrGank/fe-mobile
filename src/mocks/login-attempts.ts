import { ApiError } from "@/services/http";

const LOCK_MS = 15 * 60_000;
const attempts = new Map<string, { failures: number; lockedUntil: number }>();

export function clearMockLogin(identifier: string) {
  attempts.delete(identifier);
}

export function checkMockLogin(identifier: string, correct: boolean, credentialsMessage = "Identitas atau password salah.") {
  const now = Date.now();
  const previous = attempts.get(identifier);
  const locked = (until: number) =>
    new ApiError(429, "Akun terkunci sementara.", "ACCOUNT_LOCKED", undefined, undefined, Math.ceil((until - now) / 1000));
  if (previous && previous.lockedUntil > now) throw locked(previous.lockedUntil);

  if (correct) {
    clearMockLogin(identifier);
    return;
  }

  const failures = (previous?.lockedUntil === 0 ? previous.failures : 0) + 1;
  const lockedUntil = failures >= 5 ? now + LOCK_MS : 0;
  attempts.set(identifier, { failures, lockedUntil });
  if (lockedUntil) throw locked(lockedUntil);
  throw new ApiError(401, credentialsMessage, "INVALID_CREDENTIALS");
}
