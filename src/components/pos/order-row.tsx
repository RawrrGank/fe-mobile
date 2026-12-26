import { Pressable, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { AppText, Icon } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { methodLabel, orderStatusLabel, type OrderStatus, type OrderSummary } from "@/services/orders";
import { colors } from "@/theme";

export const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
  PENDING: colors.warning,
  PAID: colors.success,
  EXPIRED: colors.danger,
  CANCELLED: colors.subtle,
  REFUNDED: colors.tealDeep,
};

/** One order in POS history lists (POS-07/13). */
export function OrderRow({ order, onPress, showCashier }: { order: OrderSummary; onPress: () => void; showCashier?: boolean }) {
  const money = useMoney();
  const muted = order.status === "CANCELLED" || order.status === "EXPIRED";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${order.orderNumber}, ${money(order.netTotal)}, ${orderStatusLabel[order.status]}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
    >
      <View style={styles.av}>
        <Icon name={order.method === "CASH" ? "cash" : "qr"} size={18} color={colors.ink} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="bodyStrong" numberOfLines={1}>{order.orderNumber}</AppText>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>
          {[order.outlet?.name ?? "—", dateTime(order.createdAt), methodLabel[order.method], showCashier ? order.cashierName : null].filter(Boolean).join(" · ")}
        </AppText>
      </View>
      <View style={{ alignItems: "flex-end", gap: 1, maxWidth: 104 }}>
        <AppText variant="bodyStrong" weight="bold" color={muted ? colors.disabledText : colors.ink}
          style={muted && { textDecorationLine: "line-through" }}>
          {money(order.netTotal)}
        </AppText>
        <AppText variant="caption" weight="semibold" color={ORDER_STATUS_COLOR[order.status]} style={{ textAlign: "right" }}>{orderStatusLabel[order.status]}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
  av: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
});
