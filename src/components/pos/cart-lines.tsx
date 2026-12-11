import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Icon, Stepper } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { useCart } from "@/store/cart-store";
import { colors, fonts } from "@/theme";

/** Editable cart lines (POS-02): quantity cannot exceed known stock. */
export function CartLines() {
  const items = useCart((s) => s.items);
  const change = useCart((s) => s.change);
  const remove = useCart((s) => s.remove);

  if (!items.length) {
    return <AppText variant="small" color={colors.muted} style={{ paddingVertical: 12 }}>Keranjang kosong. Pilih produk dari katalog.</AppText>;
  }
  return (
    <View>
      {items.map((item) => (
        <View key={item.productId} style={styles.line}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="bodyStrong" numberOfLines={2}>{item.name}</AppText>
            <AppText variant="caption" color={colors.muted}>{rupiah(item.price)}</AppText>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }}>{rupiah(item.price * item.quantity)}</AppText>
          </View>
          <View style={{ alignItems: "flex-end", gap: 6 }}>
            <Stepper
              label={item.name}
              value={item.quantity}
              onDec={() => change(item.productId, -1)}
              onInc={() => change(item.productId, 1)}
              incDisabled={item.max !== undefined && item.quantity >= item.max}
            />
            <Pressable onPress={() => remove(item.productId)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Hapus ${item.name}`}
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Icon name="trash" size={14} color={colors.danger} />
              <AppText variant="caption" color={colors.danger}>Hapus</AppText>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
