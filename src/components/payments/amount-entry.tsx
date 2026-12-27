import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { AppText, Icon, type KeypadKey } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { colors } from "@/theme";

/** Nominal setelah satu tombol keypad ditekan, maksimal 9 digit. */
export function typeAmount(current: string, key: KeypadKey) {
  if (key === "del") return current.slice(0, -1);
  const next = (current + key).replace(/^0+/, "");
  return next.length <= 9 ? next : current;
}

/** Nominal besar di tengah layar, dengan tombol hapus. */
export function AmountDisplay({ value, disabled, onClear, testID, clearTestID, style, children }: {
  value: number;
  disabled?: boolean;
  /** tidak diisi = tombol hapus disembunyikan */
  onClear?: () => void;
  testID?: string;
  clearTestID?: string;
  style?: StyleProp<ViewStyle>;
  /** keterangan atau pesan batas nominal di bawah angka */
  children?: ReactNode;
}) {
  return (
    <View style={[styles.amount, style]}>
      <AppText color={colors.muted}>Nominal tagihan</AppText>
      <View style={styles.amountRow}>
        <AppText variant="amount" style={styles.bigAmount} color={value ? colors.ink : colors.placeholder}
          adjustsFontSizeToFit numberOfLines={1} accessibilityLiveRegion="polite" testID={testID}>
          {rupiah(value)}
        </AppText>
        {value && onClear ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Hapus nominal"
            accessibilityState={{ disabled: !!disabled }} disabled={disabled}
            style={({ pressed }) => [styles.clear, pressed && { backgroundColor: colors.dangerBg }]}
            testID={clearTestID} onPress={onClear}>
            <Icon name="x" size={24} strokeWidth={3.25} color={disabled ? colors.disabledText : colors.danger} />
          </Pressable>
        ) : <View style={styles.clear} />}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  amount: { gap: 4, alignItems: "center" },
  amountRow: { flexDirection: "row", alignItems: "center", maxWidth: "100%", paddingStart: 44 },
  bigAmount: { fontSize: 40, lineHeight: 50, flexShrink: 1, textAlign: "center" },
  clear: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22 },
});
