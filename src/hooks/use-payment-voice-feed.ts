import { useEffect } from "react";
import { AppState } from "react-native";

import { ApiError, useMock } from "@/services/http";
import { showPaymentBanner, speakPayment } from "@/services/payment-voice";
import { confirmVoicePayment, recentVoicePayments, VOICE_PAYMENT_LOOKBACK_MS } from "@/services/payment-voice-feed";
import { usePaymentVoice } from "@/store/payment-voice-store";
import { isCashier, useAuthStore } from "@/store/session-store";

const CHECK_INTERVAL = 1_000;
/** Longest wait after repeated failures, and the fallback when a 429 has no Retry-After. */
const MAX_BACKOFF = 30_000;

const isRateLimited = (error: unknown): error is ApiError => error instanceof ApiError && error.status === 429;

/** Delay before the next poll: Retry-After on 429, otherwise exponential backoff after consecutive failures. */
function nextDelay(failures: number, error?: unknown) {
  if (isRateLimited(error)) {
    const seconds = error.retryAfterSeconds;
    return seconds === undefined ? MAX_BACKOFF : Math.max(CHECK_INTERVAL, seconds * 1_000);
  }
  return failures ? Math.min(CHECK_INTERVAL * 2 ** failures, MAX_BACKOFF) : CHECK_INTERVAL;
}

/** Polls new QRIS payments while the app is in the foreground and announces them by voice and/or banner. */
export function usePaymentVoiceFeed(ready: boolean) {
  const user = useAuthStore((session) => session.user);
  const enabled = usePaymentVoice((preferences) => preferences.enabled || preferences.banner);

  useEffect(() => {
    if (!ready || useMock || !user || !enabled || user.mustChangePassword || user.merchantAccess === false) return;

    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cashier = isCashier(user);

    function pause() {
      generation += 1;
      clearTimeout(timer);
    }

    function start() {
      pause();
      const current = generation;
      const startedAt = Date.now();
      const seen = new Map<string, number>();
      let initialized = false;
      let failures = 0;
      const canRun = () => {
        const preferences = usePaymentVoice.getState();
        return current === generation && AppState.currentState === "active"
          && useAuthStore.getState().user === user && (preferences.enabled || preferences.banner);
      };
      const canSpeak = () => canRun() && usePaymentVoice.getState().enabled;
      async function poll() {
        if (!canRun()) return;
        let failure: unknown;
        try {
          const now = Date.now();
          const recent = await recentVoicePayments(cashier, now);
          if (!canRun()) return;
          const baseline = !initialized;
          initialized = true;
          const cutoff = now - VOICE_PAYMENT_LOOKBACK_MS;
          for (const [id, createdAt] of seen) {
            if (createdAt < cutoff) seen.delete(id);
          }
          for (const { id, amount, createdAt, confirmMethod, outletName, label } of recent) {
            if (!canRun()) break;
            if (seen.has(id)) continue;
            if (!baseline || createdAt > startedAt) {
              const isQris = !confirmMethod || await confirmVoicePayment(id).catch((error: unknown) => {
                // Stop this round on a rate limit; other detail errors only skip this payment until the next poll.
                if (isRateLimited(error)) throw error;
                return undefined;
              });
              if (!canRun()) break;
              if (isQris === undefined) continue;
              if (isQris) {
                if (usePaymentVoice.getState().banner) showPaymentBanner(amount, outletName ? `${label} · ${outletName}` : label, new Date(createdAt), cashier ? undefined : { paymentId: id });
                if (canSpeak()) await speakPayment(amount, usePaymentVoice.getState().speakAmount, undefined, canSpeak);
              }
            }
            seen.set(id, createdAt);
          }
          failures = 0;
        } catch (error) {
          // Keep the previous snapshot when a request fails, and slow down before retrying.
          failures += 1;
          failure = error;
        } finally {
          if (canRun()) timer = setTimeout(() => void poll(), nextDelay(failures, failure));
        }
      }
      void poll();
    }

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") start();
      else pause();
    });
    if (AppState.currentState === "active") start();
    return () => {
      pause();
      subscription.remove();
    };
  }, [enabled, ready, user]);
}
