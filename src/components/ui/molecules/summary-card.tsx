import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "@/theme";

/**
 * Kartu ringkasan dua bidang (template-ui): atas tosca (angka utama), bawah putih selebar
 * kartu dengan pemisah borderSoft. Tanpa ubin, pill, atau kotak di dalamnya.
 */
export function SummaryCard({
  top,
  bottom,
  style,
}: {
  top: ReactNode;
  bottom?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.top}>{top}</View>
      {bottom ? <View style={styles.bottom}>{bottom}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.white },
  top: { backgroundColor: colors.teal, paddingVertical: 14, paddingHorizontal: 16, gap: 2 },
  bottom: { backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.borderSoft },
});
