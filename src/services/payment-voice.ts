import * as Speech from "expo-speech";
import { router } from "expo-router";
import { AppState } from "react-native";

import { rupiah, timeWib } from "@/lib/format";
import { showBanner, useInAppBanner } from "@/store/in-app-banner-store";
import { usePaymentVoice } from "@/store/payment-voice-store";

const DIGITS = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"];
const SCALES = [
  [1_000_000_000_000_000, "kuadriliun"],
  [1_000_000_000_000, "triliun"],
  [1_000_000_000, "miliar"],
  [1_000_000, "juta"],
  [1_000, "ribu"],
  [100, "ratus"],
  [10, "puluh"],
] as const;

function numberInIndonesian(amount: number): string {
  if (amount < 10) return DIGITS[amount];
  if (amount === 10) return "sepuluh";
  if (amount === 11) return "sebelas";
  if (amount < 20) return `${DIGITS[amount - 10]} belas`;

  const [divisor, name] = SCALES.find(([value]) => amount >= value) ?? SCALES[SCALES.length - 1];
  const count = Math.floor(amount / divisor);
  const remainder = amount % divisor;
  const leading = count === 1 && (divisor === 100 || divisor === 1_000)
    ? `se${name}`
    : `${numberInIndonesian(count)} ${name}`;
  return remainder ? `${leading} ${numberInIndonesian(remainder)}` : leading;
}

export async function speakPayment(
  amount: number,
  speakAmount: boolean,
  onError?: (message: string) => void,
  shouldPlay: () => boolean = () => true,
) {
  const spokenAmount = Math.round(amount);
  // QRIS is pronounced "Kris".
  const announcement = "Pembayaran Kris Wonder diterima";
  const message = speakAmount && Number.isSafeInteger(spokenAmount) && spokenAmount >= 0
    ? `${announcement}, ${numberInIndonesian(spokenAmount)} rupiah.`
    : `${announcement}.`;
  const unavailable = "Suara bahasa Indonesia belum tersedia di perangkat ini.";
  const failed = "Suara gagal diputar. Periksa pengaturan suara perangkat.";

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const voices = await Promise.race([
      Speech.getAvailableVoicesAsync(),
      // Some browsers return no voice list until the speech engine has loaded.
      new Promise<Speech.Voice[]>((resolve) => { timeout = setTimeout(() => resolve([]), 3_000); }),
    ]);
    if (!shouldPlay()) return;
    const language = (voice: Speech.Voice) => voice.language.toLowerCase().replaceAll("_", "-");
    const indonesian = voices.find((voice) => language(voice) === "id-id")
      ?? voices.find((voice) => /^(?:id|in|ind)(?:-|$)/.test(language(voice)));
    if (!indonesian) {
      onError?.(unavailable);
      return;
    }
    Speech.speak(message, { language: "id-ID", voice: indonesian.identifier, onError: () => onError?.(failed) });
  } catch {
    onError?.(failed);
  } finally {
    clearTimeout(timeout);
  }
}

export function announceDemoPayment(amount: number, outletId?: string) {
  const preferences = usePaymentVoice.getState();
  if (AppState.currentState === "active" && preferences.enabled
    && (!outletId || preferences.outletId === "all" || preferences.outletId === outletId)) {
    void speakPayment(amount, preferences.speakAmount);
  }
}

// Payments that arrive while a payment banner is still showing are folded into it ("dan N pembayaran lain").
let paymentBannerId: number | undefined;
let foldedPayments = 0;

/**
 * Lime banner for a received payment (Part 7B): amount as title, "sumber · jam WIB".
 * With `open` (OWNER), a tap opens the payment detail, or Riwayat when several payments were folded in.
 */
export function showPaymentBanner(amount: number, source: string, at: Date | string = new Date(), open?: { paymentId?: string }) {
  const stillShowing = paymentBannerId !== undefined && useInAppBanner.getState().current?.id === paymentBannerId;
  foldedPayments = stillShowing ? foldedPayments + 1 : 0;
  const others = foldedPayments;
  paymentBannerId = showBanner({
    variant: "payment",
    eyebrow: "Pembayaran diterima",
    title: rupiah(amount),
    message: `${source} · ${timeWib(typeof at === "string" ? at : at.toISOString())} WIB`,
    extra: others ? `dan ${others} pembayaran lain` : undefined,
    onPress: open ? () => {
      if (others || !open.paymentId) router.push("/transactions");
      else router.push({ pathname: "/transactions/[id]", params: { id: open.paymentId } });
    } : undefined,
  });
}

export function bannerDemoPayment(amount: number, source: string, at?: string, open?: { paymentId?: string }) {
  if (AppState.currentState === "active" && usePaymentVoice.getState().banner) showPaymentBanner(amount, source, at, open);
}
