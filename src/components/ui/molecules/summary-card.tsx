import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "@/theme";

export function SummaryCard({
  top,
  bottom,
  style,
  variant = "teal",
}: {
  top: ReactNode;
  bottom?: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: "teal" | "arc";
}) {
  return (
    <View style={[styles.card, style]}>
      {variant === "arc" ? <View pointerEvents="none" style={styles.arc} /> : null}
      <View style={[styles.top, variant === "teal" && styles.tealTop]}>{top}</View>
      {bottom ? <View style={styles.bottom}>{bottom}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.white },
  top: { paddingVertical: 14, paddingHorizontal: 16, gap: 2 },
  tealTop: { backgroundColor: colors.teal },
  bottom: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
  arc: {
    position: "absolute",
    right: -70,
    top: -90,
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 30,
    borderColor: "#E3F7F6",
  },
});
