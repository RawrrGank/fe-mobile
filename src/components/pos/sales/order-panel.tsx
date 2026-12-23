import { useCallback } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText, Button, EmptyState } from "@/components/ui";
import { ReceiptComponents } from "@/components/pos/receipt";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateTime, rupiah } from "@/lib/format";
import { methodLabel, orders, orderStatusLabel } from "@/services/orders";
import { colors, fonts } from "@/theme";

import { ORDER_STATUS_COLOR } from "../order-row";

/**
 * Detail order di kolom kanan tab Transaksi (iPad). Read-only: QR, cetak ulang, dan refund tetap di layar
 * detail penuh lewat "Buka detail".
 */
export function OrderPanel({ orderId, onOpen }: { orderId: string | null; onOpen: (id: string) => void }) {
  const load = useCallback(() => (orderId ? orders.detail(orderId) : Promise.resolve(null)), [orderId]);
  const { value: order, error, retry } = usePaymentRequest(load);

  if (!orderId) {
    return <EmptyState icon="receipt" title="Pilih transaksi" subtitle="Detail order tampil di sini." />;
  }
  if (error) {
    return (
      <View style={{ gap: 8 }}>
        <AppText variant="small" color={colors.muted}>Detail gagal dimuat: {error}</AppText>
        <Button title="Coba lagi" variant="outline" size="sm" onPress={retry} />
      </View>
    );
  }
  if (!order || order.id !== orderId) return <ActivityIndicator color={colors.tealDark} accessibilityLabel="Memuat detail order" />;

  const paid = order.status === "PAID";
  const meta = [dateTime(order.completedAt ?? order.createdAt), order.cashierName ?? "Pemilik", order.outlet?.name].filter(Boolean).join(" · ");

  return (
    <View testID="order-panel">
      <View style={styles.statusRow} accessibilityLiveRegion="polite">
        {paid ? null : <View style={[styles.dot, { backgroundColor: ORDER_STATUS_COLOR[order.status] }]} />}
        <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={paid ? colors.muted : ORDER_STATUS_COLOR[order.status]}>
          {`${orderStatusLabel[order.status]} · ${methodLabel[order.method]}`}
        </AppText>
      </View>
      <AppText style={styles.total}>{rupiah(order.netTotal)}</AppText>
      <AppText variant="small" color={colors.muted}>{meta}</AppText>
      <AppText variant="caption" color={colors.muted} style={{ marginTop: 2 }}>{order.orderNumber}</AppText>

      <View style={{ marginTop: 16 }}>
        {order.items.map((item) => (
          <View key={item.productId} style={styles.line}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText style={{ fontFamily: fonts.semibold, fontSize: 14 }}>{`${item.quantity}× ${item.name}`}</AppText>
              <ReceiptComponents item={item} />
              {item.note ? <AppText variant="caption" color={colors.muted}>Catatan: {item.note}</AppText> : null}
            </View>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{rupiah(item.total)}</AppText>
          </View>
        ))}
        {order.discount ? <Row label="Diskon" value={`−${rupiah(order.discount)}`} /> : null}
        <Row label="Total" value={rupiah(order.netTotal)} strong />
        {order.method === "CASH" && order.cashReceived != null && paid ? (
          <>
            <Row label="Uang diterima" value={rupiah(order.cashReceived)} />
            <Row label="Kembalian" value={rupiah(order.change ?? 0)} />
          </>
        ) : null}
      </View>

      {order.status === "REFUNDED" ? (
        <AppText variant="small" color={colors.muted} style={{ marginTop: 12 }}>
          {["Direfund", order.refundedAt ? dateTime(order.refundedAt) : null, order.refundReason].filter(Boolean).join(" · ")}
        </AppText>
      ) : null}

      <Button title="Buka detail" variant="outline" onPress={() => onOpen(order.id)} style={{ marginTop: 20 }} testID="btn-order-panel-open" />
      <AppText variant="caption" color={colors.muted} style={{ marginTop: 6 }}>Cetak ulang, bagikan struk, dan refund ada di detail.</AppText>
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const font = strong ? fonts.extrabold : fonts.regular;
  return (
    <View style={[styles.line, strong && styles.strong]}>
      <AppText style={{ flex: 1, fontFamily: font, fontSize: 14 }}>{label}</AppText>
      <AppText style={{ fontFamily: strong ? fonts.extrabold : fonts.semibold, fontSize: 14 }}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  total: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 36, marginTop: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, borderBottomWidth: 1, borderBottomColor: colors.divider },
  strong: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
});
