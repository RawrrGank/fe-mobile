import { Redirect, Stack } from "expo-router";

import { useMock } from "@/services/http";
import { useAuthStore } from "@/store/session-store";

/** Steps 5–10 + status + revision (prototype onb-jenis … onb-revisi). */
export default function OnboardingLayout() {
  const user = useAuthStore((s) => s.user);
  if (!useMock && !user) return <Redirect href="/login" />;
  if (user?.role === "CASHIER") return <Redirect href="/kasir" />;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="status" options={{ animation: "fade", gestureEnabled: false }} />
      <Stack.Screen name="revision" options={{ animation: "fade", gestureEnabled: false }} />
    </Stack>
  );
}
