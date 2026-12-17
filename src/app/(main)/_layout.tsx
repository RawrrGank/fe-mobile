import { Redirect, Stack } from "expo-router";

import { isCashier, useSession } from "@/store/session-store";

/** OWNER area. CASHIER only gets the Kasir mode (AUTH-07). */
export default function MainLayout() {
  const user = useSession((s) => s.user);
  if (!user) return <Redirect href="/login" />;
  if (isCashier(user)) return <Redirect href="/kasir" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
