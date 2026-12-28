import { useSyncExternalStore } from "react";

import { useActiveQr } from "./active-qr-store";
import { useAppLock } from "./app-lock-store";
import { useCart } from "./cart-store";
import { useDevice } from "./device-store";
import { useFormDraft } from "./form-draft-store";
import { useOnboarding } from "./onboarding-store";
import { useOutletStore } from "./outlet-store";
import { usePaymentVoice } from "./payment-voice-store";
import { useProductAnalyticsStore } from "./product-analytics-store";
import { useUiStore } from "./ui-store";

/** Store yang harus selesai dibaca dari perangkat sebelum UI dibuka. */
const stores = [useCart, useOutletStore, useOnboarding, useActiveQr, usePaymentVoice, useDevice, useFormDraft, useUiStore, useAppLock, useProductAnalyticsStore];

const allHydrated = () => stores.every((store) => store.persist.hasHydrated());

function subscribe(onChange: () => void) {
  const unsubscribe = stores.map((store) => store.persist.onFinishHydration(onChange));
  return () => unsubscribe.forEach((stop) => stop());
}

/** `true` setelah semua store persist terisi. Restore sesi menunggunya agar tidak tertimpa simpanan lama. */
export const useAllHydrated = () => useSyncExternalStore(subscribe, allHydrated, allHydrated);
