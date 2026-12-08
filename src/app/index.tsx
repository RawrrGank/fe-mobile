import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { AppText, Logo } from "@/components/ui";
import { colors } from "@/theme";

const SPLASH_MS = 1500;

/** Splash: animated logo, then the login screen (prototype onb-login). */
export default function Splash() {
  // useState initializer (not useRef) so React Compiler allows reading them during render
  const [fade] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(16));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    // TODO(integrasi): cek sesi tersimpan di sini; kalau sudah login langsung ke /home.
    const t = setTimeout(() => router.replace("/login"), SPLASH_MS);
    return () => clearTimeout(t);
  }, [fade, rise]);

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }], alignItems: "center", gap: 10 }}>
        <Logo large />
        <AppText variant="small" color={colors.muted}>
          Terima pembayaran QRIS dengan mudah
        </AppText>
      </Animated.View>
      <AppText variant="caption" color={colors.subtle} style={styles.footer}>
        Didukung oleh BNI
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", padding: 24 },
  footer: { position: "absolute", bottom: 40 },
});
