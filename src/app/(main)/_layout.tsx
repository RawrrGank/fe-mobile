import { Redirect, Stack, useFocusEffect } from "expo-router";

import { useCallback, useEffect, useRef } from "react";

import { useMerchant } from "@/hooks/use-reference";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { isCashier, useAuthStore } from "@/store/session-store";

/** OWNER area. CASHIER only gets the Kasir mode (AUTH-07). */
export default function MainLayout() {
  const user = useAuthStore((s) => s.user);
  const enabled = !!user && !isCashier(user) && user.merchantAccess !== false;
  const { value: merchant, updatedAt, retry } = useMerchant(enabled);

  // `updatedAt` ikut dipantau: status dari server harus menimpa SUSPENDED yang disetel dari galat tulis.
  useEffect(() => {
    if (merchant) useMerchantStatus.setState({ status: merchant.status, businessName: merchant.businessName });
  }, [merchant, updatedAt]);

  const focusedBefore = useRef(false);
  useFocusEffect(useCallback(() => {
    if (focusedBefore.current && enabled) retry();
    focusedBefore.current = true;
  }, [enabled, retry]));

  if (!user) return <Redirect href="/login" />;
  if (isCashier(user)) return <Redirect href="/kasir" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
