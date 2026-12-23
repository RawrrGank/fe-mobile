import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appStorage } from "@/lib/persist-storage";

type VoicePreferences = {
  /** Voice announcement for new QRIS payments. */
  enabled: boolean;
  /** Floating in-app banner for new QRIS payments. */
  banner: boolean;
  speakAmount: boolean;
  outletId: string;
};

const defaults: VoicePreferences = { enabled: false, banner: true, speakAmount: true, outletId: "all" };

/** Preferensi suara disimpan di perangkat; logout mengembalikannya ke bawaan agar tidak bocor ke akun lain. */
export const usePaymentVoice = create<VoicePreferences>()(persist(() => ({ ...defaults }), {
  name: "payment-voice-preferences",
  version: 1,
  storage: appStorage,
}));

/** Dipanggil saat logout (dari session-store, bukan subscribe, agar tidak ada import melingkar). */
export const resetPaymentVoice = () => usePaymentVoice.setState(defaults);
