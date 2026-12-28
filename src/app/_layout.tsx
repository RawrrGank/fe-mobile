import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/plus-jakarta-sans";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppLock } from "@/components/app-lock";
import { HydrationGate } from "@/components/hydration-gate";
import { PrivacyGuard } from "@/components/privacy-guard";
import { ProductAnalytics } from "@/components/product-analytics";
import { PushNotifications } from "@/components/push";
import { SessionSplash } from "@/components/splash/session-loading";
import { Button, DialogHost, InAppBannerHost, Screen, ScreenTitle } from "@/components/ui";
import { usePaymentVoiceFeed } from "@/hooks/use-payment-voice-feed";
import { startCrashReporting } from "@/lib/crash-reporting";
import { queryClient } from "@/lib/query-client";
import { useQueryLifecycle } from "@/lib/query-lifecycle";
import { canRestoreSession } from "@/lib/session-storage";
import { useAllHydrated } from "@/store/hydration";
import { restoreSession, useAuthStore } from "@/store/session-store";
import { colors } from "@/theme";

// Before anything else, so startup crashes are reported too.
startCrashReporting();

// Keep the native splash visible until fonts are ready (then our animated splash in index.tsx takes over).
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 300, fade: true });

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useQueryLifecycle();
  const sessionHydrated = useAuthStore((s) => s.hasHydrated);
  const storesHydrated = useAllHydrated();
  const hydrated = sessionHydrated && storesHydrated;
  const ready = fontsLoaded || !!fontError; // if fonts fail we still start with the system font
  const [sessionStatus, setSessionStatus] = useState<"restoring" | "ready" | "unavailable">(
    canRestoreSession ? "restoring" : "ready",
  );

  usePaymentVoiceFeed(ready && hydrated && sessionStatus === "ready");

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  useEffect(() => {
    if (!hydrated || sessionStatus !== "restoring") return;
    let active = true;
    void restoreSession().then(
      () => { if (active) setSessionStatus("ready"); },
      () => { if (active) setSessionStatus("unavailable"); },
    );
    return () => { active = false; };
  }, [hydrated, sessionStatus]);

  if (!ready) return null;
  // `HydrationGate` menahan isi di bawah sampai simpanan terbaca.
  if (sessionStatus !== "ready") {
    return (
      <HydrationGate>
        {sessionStatus === "restoring" ? <SessionSplash /> : (
          <SafeAreaProvider>
            <StatusBar style="dark" />
            <Screen scroll={false} contentStyle={{ justifyContent: "center", gap: 16 }}>
              <ScreenTitle title="Sesi belum bisa dibuka" subtitle="Periksa koneksi internet, lalu coba lagi." />
              <Button title="Coba lagi" onPress={() => setSessionStatus("restoring")} />
            </Screen>
          </SafeAreaProvider>
        )}
      </HydrationGate>
    );
  }

  return (
    <HydrationGate>
    <GestureHandlerRootView style={{ flex: 1 }}>
    <QueryClientProvider client={queryClient}>
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <PushNotifications />
      <ProductAnalytics />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white }, animation: "slide_from_right" }}>
        <Stack.Screen name="index" options={{ animation: "fade" }} />
        <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
        <Stack.Screen name="register" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(main)" options={{ animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="kasir" options={{ animation: "fade" }} />
        <Stack.Screen name="change-password" />
      </Stack>
      <DialogHost />
      <InAppBannerHost />
      <AppLock />
      <PrivacyGuard />
    </SafeAreaProvider>
    </QueryClientProvider>
    </GestureHandlerRootView>
    </HydrationGate>
  );
}
