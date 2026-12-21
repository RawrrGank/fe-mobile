import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { methodLabel, type Order } from "@/services/orders";
import { colors, fonts, radius } from "@/theme";

const wib = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) + " WIB";

/** Plain-text receipt for the device share sheet (POS-06). */
export function receiptText(order: Order, merchantName?: string) {
  const lines = [
    merchantName ?? "wondr merchant",
    order.outlet?.name,
    order.outletAddress,
    order.orderNumber,
    wib(order.completedAt ?? order.createdAt),
    order.cashierName ? `Kasir: ${order.cashierName}` : null,
    "------------------------------",
    ...order.items.map((item) => `${item.name}\n  ${item.quantity} x ${rupiah(item.sellPrice)} = ${rupiah(item.total)}`),
    "------------------------------",
    `Subtotal: ${rupiah(order.grossTotal)}`,
    order.discount ? `Diskon: -${rupiah(order.discount)}` : null,
    `Total: ${rupiah(order.netTotal)}`,
    `Metode: ${methodLabel[order.method]}`,
    order.method === "CASH" && order.cashReceived != null ? `Tunai: ${rupiah(order.cashReceived)}` : null,
    order.method === "CASH" && order.change != null ? `Kembalian: ${rupiah(order.change)}` : null,
    order.status === "REFUNDED" ? `DIREFUND${order.refundReason ? `: ${order.refundReason}` : ""}` : null,
    order.note ? `Catatan: ${order.note}` : null,
    "",
    "Terima kasih!",
  ];
  return lines.filter((line) => line != null).join("\n");
}

/** Struk digital (POS-06): merchant, nomor transaksi, kasir, item, total, metode, tunai/kembalian, waktu. */
export function Receipt({ order, merchantName }: { order: Order; merchantName?: string }) {
  return (
    <View style={styles.paper} accessibilityLabel="Struk">
      <View style={{ alignItems: "center", gap: 2 }}>
        {merchantName ? <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>{merchantName}</AppText> : null}
        <AppText weight="semibold">{order.outlet?.name ?? "—"}</AppText>
        {order.outletAddress ? <AppText variant="caption">{order.outletAddress}</AppText> : null}
        <AppText variant="caption" color={colors.muted}>{order.orderNumber}</AppText>
        <AppText variant="caption" color={colors.muted}>{wib(order.completedAt ?? order.createdAt)}</AppText>
        {order.cashierName ? <AppText variant="caption" color={colors.muted}>Kasir: {order.cashierName}</AppText> : null}
      </View>
      <View style={styles.dash} />
      {order.items.map((item) => (
        <View key={item.productId} style={{ gap: 1 }}>
          <AppText variant="small" weight="semibold">{item.name}</AppText>
          <View style={styles.row}>
            <AppText variant="caption" color={colors.muted}>{item.quantity} × {rupiah(item.sellPrice)}</AppText>
            <AppText variant="small">{rupiah(item.total)}</AppText>
          </View>
        </View>
      ))}
      <View style={styles.dash} />
      <Line label="Subtotal" value={rupiah(order.grossTotal)} />
      {order.discount ? <Line label="Diskon" value={`−${rupiah(order.discount)}`} /> : null}
      <Line label="Total" value={rupiah(order.netTotal)} strong />
      <Line label="Metode" value={methodLabel[order.method]} />
      {order.method === "CASH" && order.cashReceived != null ? <Line label="Tunai" value={rupiah(order.cashReceived)} /> : null}
      {order.method === "CASH" && order.change != null ? <Line label="Kembalian" value={rupiah(order.change)} /> : null}
      {order.note ? <Line label="Catatan" value={order.note} /> : null}
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <AppText variant="small" color={strong ? colors.ink : colors.muted} weight={strong ? "bold" : undefined}>{label}</AppText>
      <AppText style={{ fontFamily: strong ? fonts.extrabold : fonts.semibold, fontSize: strong ? 16 : 13 }}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderSoft, padding: 16, gap: 8 },
  dash: { borderBottomWidth: 1, borderStyle: "dashed", borderColor: colors.border, marginVertical: 2 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
});
