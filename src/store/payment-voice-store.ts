import { create } from "zustand";

type VoicePreferences = {
  /** Voice announcement for new QRIS payments. */
  enabled: boolean;
  /** Floating in-app banner for new QRIS payments. */
  banner: boolean;
  speakAmount: boolean;
  outletId: string;
};

export const usePaymentVoice = create<VoicePreferences>(() => ({
  enabled: false,
  banner: true,
  speakAmount: true,
  outletId: "all",
}));
