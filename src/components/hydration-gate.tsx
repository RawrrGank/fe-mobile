import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { useAllHydrated } from "@/store/hydration";
import { useAuthStore } from "@/store/session-store";
import { colors } from "@/theme";

/** Menahan UI sampai sesi dan simpanan lain selesai dibaca, agar tidak ada kedipan layar Login. */
export function HydrationGate({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const storesReady = useAllHydrated();
  if (!hasHydrated || !storesReady) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.white} />
        <AppText variant="small" weight="semibold" color={colors.white}>Memverifikasi sesi aman wondr Merchant…</AppText>
      </View>
    );
  }
  return children;
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.teal, justifyContent: "center", alignItems: "center", gap: 12 },
});
