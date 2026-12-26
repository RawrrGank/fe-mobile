import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";

import { AppText, Button } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { colors, fonts, radius } from "@/theme";

import { useReduceMotion } from "./use-reduce-motion";

/** Ringkasan outlet + nominal selama kamera atau hasil scan tampil. */
export function CpmSummary({ outletName, amount, onEdit, disabled }: {
  outletName?: string; amount: number; onEdit: () => void; disabled?: boolean;
}) {
  return (
    <View style={styles.summary}>
      <View style={{ flex: 1 }}>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>{outletName ?? "Outlet belum tersedia"}</AppText>
        <AppText style={styles.summaryAmount}>{rupiah(amount)}</AppText>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Ubah outlet atau nominal" disabled={disabled}
        onPress={onEdit} style={[styles.edit, disabled && { opacity: 0.5 }]}>
        <AppText style={styles.editText} color={colors.tealDeep}>Ubah</AppText>
      </Pressable>
    </View>
  );
}

/** Kartu konfirmasi yang naik setelah QR pelanggan terbaca. */
export function CpmConfirm({ outletName, amount, busy, disabled, onConfirm, onRescan }: {
  outletName?: string; amount: number; busy: boolean; disabled: boolean; onConfirm: () => void; onRescan: () => void;
}) {
  const reduce = useReduceMotion();
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(enter, {
      toValue: 1, duration: reduce ? 0 : 380, delay: reduce ? 0 : 450,
      easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [enter, reduce]);

  return (
    <Animated.View style={[styles.card, { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [64, 0] }) }] }]}>
      <View style={styles.badge}>
        <AppText style={styles.badgeText} color={colors.tealDeep}>QR pelanggan terbaca</AppText>
      </View>
      <AppText style={styles.amount}>{rupiah(amount)}</AppText>
      {outletName ? <AppText variant="caption" color={colors.muted}>{`Diterima di ${outletName}`}</AppText> : null}
      <View style={styles.actions}>
        <Button title="Proses pembayaran" loading={busy} disabled={busy || disabled} onPress={onConfirm} />
        <Button title="Pindai ulang" variant="outline" disabled={busy} onPress={onRescan} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.surface },
  summaryAmount: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 30 },
  edit: { minHeight: 44, justifyContent: "center", paddingHorizontal: 18, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.white },
  editText: { fontFamily: fonts.bold, fontSize: 14 },
  card: { alignItems: "center", gap: 4, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderSoft, backgroundColor: colors.white },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.tealSoft },
  badgeText: { fontFamily: fonts.bold, fontSize: 13 },
  amount: { fontFamily: fonts.extrabold, fontSize: 34, lineHeight: 44 },
  actions: { alignSelf: "stretch", gap: 8, marginTop: 10 },
});
