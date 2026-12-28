import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { useAllHydrated } from "@/store/hydration";
import { useAuthStore } from "@/store/session-store";
import { colors } from "@/theme";

/** Layar tunggu saat sesi dibaca dari simpanan, lalu diperiksa ke server. */
export function SessionSplash() {
  return (
    <View style={styles.splash}>
      <StatusBar style="light" />
      <ActivityIndicator size="large" color={colors.white} />
      <AppText variant="small" weight="semibold" color={colors.white} accessibilityLiveRegion="polite">Memverifikasi sesi aman wondr Merchant…</AppText>
    </View>
  );
}

/** Menahan UI sampai sesi dan simpanan lain selesai dibaca, agar tidak ada kedipan layar Login. */
export function HydrationGate({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const storesReady = useAllHydrated();
  if (!hasHydrated || !storesReady) {
    return <SessionSplash />;
  }
  return children;
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.teal, justifyContent: "center", alignItems: "center", gap: 12 },
});
