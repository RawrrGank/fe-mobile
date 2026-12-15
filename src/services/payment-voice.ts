import * as Speech from "expo-speech";
import { AppState } from "react-native";

import { rupiah, timeWib } from "@/lib/format";
import { showBanner } from "@/store/in-app-banner-store";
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

/** Floating banner for a received payment, e.g. "Pembayaran Rp45.000 diterima". */
export function showPaymentBanner(amount: number, source: string, at: Date | string = new Date()) {
  showBanner({
    title: `Pembayaran ${rupiah(amount)} diterima`,
    message: `${source} · ${timeWib(typeof at === "string" ? at : at.toISOString())} WIB`,
  });
}

export function bannerDemoPayment(amount: number, source: string, at?: string) {
  if (AppState.currentState === "active" && usePaymentVoice.getState().banner) showPaymentBanner(amount, source, at);
}
