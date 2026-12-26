import { router } from "expo-router";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { SplashArt } from "@/components/splash/splash-art";
import { useDevice } from "@/store/device-store";
import { useAuthStore } from "@/store/session-store";

// Long enough for the intro animation (cards land ~1.2s, copy ~1.4s) to play out once.
const SPLASH_MS = 3200;

/** Open the restored user's landing screen, or play the welcome animation before sign-in. */
export default function Splash() {
  const user = useAuthStore((state) => state.user);
  useEffect(() => {
    if (user) {
      if (user.role === "CASHIER") router.replace(user.mustChangePassword ? "/change-password" : "/kasir");
      else router.replace(user.merchantAccess === false ? "/onboarding/status" : "/home");
      return;
    }
    const t = setTimeout(() => router.replace(useDevice.getState().welcomeSeen ? "/login" : "/welcome"), SPLASH_MS);
    return () => clearTimeout(t);
  }, [user]);

  if (user) return null;

  return (
    <View style={{ flex: 1, backgroundColor: "#22C0B3" }}>
      <StatusBar style="light" />
      <SplashArt />
    </View>
  );
}
