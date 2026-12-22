import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/plus-jakarta-sans";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PushNotifications } from "@/components/push";
import { AppText, Button, InAppBannerHost, Screen, ScreenTitle } from "@/components/ui";
import { usePaymentVoiceFeed } from "@/hooks/use-payment-voice-feed";
import { canRestoreSession } from "@/lib/session-storage";
import { restoreSession } from "@/store/session-store";
import { colors } from "@/theme";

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

  const ready = fontsLoaded || !!fontError; // if fonts fail we still start with the system font
  const [sessionStatus, setSessionStatus] = useState<"restoring" | "ready" | "unavailable">(
    canRestoreSession ? "restoring" : "ready",
  );

  usePaymentVoiceFeed(ready && sessionStatus === "ready");

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  useEffect(() => {
    if (sessionStatus !== "restoring") return;
    let active = true;
    void restoreSession().then(
      () => { if (active) setSessionStatus("ready"); },
      () => { if (active) setSessionStatus("unavailable"); },
    );
    return () => { active = false; };
  }, [sessionStatus]);

  if (!ready) return null;

  if (sessionStatus !== "ready") {
    return (
      <SafeAreaProvider>
        <Screen scroll={false} contentStyle={{ justifyContent: "center", gap: 16 }}>
          {sessionStatus === "restoring" ? (
            <AppText accessibilityLiveRegion="polite">Memeriksa sesi…</AppText>
          ) : (
            <>
              <ScreenTitle title="Sesi belum bisa dibuka" subtitle="Periksa koneksi internet, lalu coba lagi." />
              <Button title="Coba lagi" onPress={() => setSessionStatus("restoring")} />
            </>
          )}
        </Screen>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <PushNotifications />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white }, animation: "slide_from_right" }}>
        <Stack.Screen name="index" options={{ animation: "fade" }} />
        <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
        <Stack.Screen name="register" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(main)" options={{ animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="kasir" options={{ animation: "fade" }} />
        <Stack.Screen name="change-password" />
      </Stack>
      <InAppBannerHost />
    </SafeAreaProvider>
  );
}
