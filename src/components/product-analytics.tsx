import { useSegments } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

import { VoiceSwitch } from "@/components/payment-voice";
import { onAppStateChange, productAnalyticsEnabled, trackScreen } from "@/services/product-analytics";
import { useProductAnalyticsStore } from "@/store/product-analytics-store";
import { isCashier, useAuthStore } from "@/store/session-store";

/** Dipasang sekali di root: mencatat layar yang dibuka dan mengirim antrean saat aplikasi ditinggalkan. */
export function ProductAnalytics() {
  const path = (useSegments() as string[]).join("/");
  const role = useAuthStore((s) => (!s.user ? "GUEST" : isCashier(s.user) ? "CASHIER" : "OWNER"));
  useEffect(() => { trackScreen(path.split("/").filter(Boolean), role); }, [path, role]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      if (status !== "inactive") onAppStateChange(status === "active");
    });
    return () => subscription.remove();
  }, []);
  return null;
}

export function ProductAnalyticsSwitch() {
  const optedOut = useProductAnalyticsStore((s) => s.optedOut);
  const setOptedOut = useProductAnalyticsStore((s) => s.setOptedOut);
  if (!productAnalyticsEnabled) return null;
  return (
    <VoiceSwitch title="Bantu perbaiki aplikasi" subtitle="Kirim data pemakaian anonim, tanpa nama, nominal, atau data transaksi" value={!optedOut}
      onChange={(next) => setOptedOut(!next)} testID="switch-product-analytics" />
  );
}
