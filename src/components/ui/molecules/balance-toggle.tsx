import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { useUiStore } from "@/store/ui-store";

import { Icon } from "./icon";

/** Tombol mata: satu preferensi untuk semua layar bernominal. */
export function BalanceToggle({ size = 18, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  const visible = useUiStore((state) => state.balanceVisible);
  const toggle = useUiStore((state) => state.toggleBalance);
  return (
    <Pressable onPress={toggle} hitSlop={10} style={[styles.button, style]} accessibilityRole="button"
      accessibilityLabel={visible ? "Sembunyikan nominal" : "Tampilkan nominal"} testID="btn-balance-toggle">
      <Icon name={visible ? "eye" : "eyeoff"} size={size} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
