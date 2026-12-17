import { Redirect, Stack, useFocusEffect } from "expo-router";

import { useCallback } from "react";

import { account } from "@/services/account";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { isCashier, useSession } from "@/store/session-store";

/** OWNER area. CASHIER only gets the Kasir mode (AUTH-07). */
export default function MainLayout() {
  const user = useSession((s) => s.user);
  useFocusEffect(useCallback(() => {
    if (!user || isCashier(user) || user.merchantAccess === false) return;
    let active = true;
    void account.merchant().then((merchant) => {
      if (active) useMerchantStatus.setState({ status: merchant.status, businessName: merchant.businessName });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [user]));
  if (!user) return <Redirect href="/login" />;
  if (isCashier(user)) return <Redirect href="/kasir" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
