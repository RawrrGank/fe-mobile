import { router } from "expo-router";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { SplashArt } from "@/components/splash/splash-art";
import { readWelcomeSeen } from "@/lib/welcome-seen";

// Long enough for the intro animation (cards land ~1.2s, copy ~1.4s) to play out once.
const SPLASH_MS = 3200;

/** Splash: animated kiosk illustration, then the welcome slides on first launch or the login screen. */
export default function Splash() {
  useEffect(() => {
    // TODO(integrasi): cek sesi tersimpan di sini; kalau sudah login langsung ke /home.
    const t = setTimeout(() => router.replace(readWelcomeSeen() ? "/login" : "/welcome"), SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: "#22C0B3" }}>
      <StatusBar style="light" />
      <SplashArt />
    </View>
  );
}
