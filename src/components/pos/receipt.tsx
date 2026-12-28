import { StyleSheet, View } from "react-native";

import { BarcodeIllustration, StoreIllustration, ZigzagEdge } from "@/components/detail-illustrations";
import { AppText } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { methodLabel, type Order, type OrderItem, type OrderStatus } from "@/services/orders";
import { colors, fonts } from "@/theme";

export const wib = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) + " WIB";

/** Tanda besar untuk pesanan yang bukan penjualan lunas, supaya tidak terbaca sebagai bukti bayar. */
export const STATUS_MARK: Partial<Record<OrderStatus, string>> = {
  PENDING: "BELUM DIBAYAR", CANCELLED: "DIBATALKAN", EXPIRED: "KEDALUWARSA", REFUNDED: "DIREFUND",
};
/** Hanya pesanan yang pernah dibayar punya struk; sisanya ringkasan pesanan. */
export const isReceipt = (order: Order) => order.status === "PAID" || order.status === "REFUNDED";

export function componentLabels(item: OrderItem) {
  return (item.components ?? []).map((component) => ({
    key: component.productId,
    label: `${component.quantity} × ${component.name}`,
  }));
}

export function ReceiptComponents({ item }: { item: OrderItem }) {
  return componentLabels(item).map(({ key, label }) => (
    <AppText key={key} variant="caption" color={colors.muted} style={{ paddingLeft: 8 }}>{label}</AppText>
  ));
}

/** Plain-text receipt for the device share sheet (POS-06). */
export function receiptText(order: Order, merchantName?: string) {
  const lines = [
    merchantName ?? "wondr merchant",
    order.outlet?.name,
    order.outletAddress,
    isReceipt(order) ? null : `*** ${STATUS_MARK[order.status]} ***`,
    order.orderNumber,
    wib(order.completedAt ?? order.createdAt),
    order.cashierName ? `Kasir: ${order.cashierName}` : null,
    "------------------------------",
    ...order.items.flatMap((item) => [
      `${item.name}\n  ${item.quantity} x ${rupiah(item.sellPrice)} = ${rupiah(item.total)}`,
      ...componentLabels(item).map(({ label }) => `  ${label}`),
      ...(item.note ? [`  Catatan: ${item.note}`] : []),
    ]),
    "------------------------------",
    `Subtotal: ${rupiah(order.grossTotal)}`,
    order.discount ? `Diskon: -${rupiah(order.discount)}` : null,
    `Total: ${rupiah(order.netTotal)}`,
    `Metode: ${methodLabel[order.method]}`,
    order.method === "CASH" && order.cashReceived != null ? `Tunai: ${rupiah(order.cashReceived)}` : null,
    order.method === "CASH" && order.change != null ? `Kembalian: ${rupiah(order.change)}` : null,
    order.status === "REFUNDED" ? `DIREFUND${order.refundReason ? `: ${order.refundReason}` : ""}` : null,
    order.note ? `Catatan: ${order.note}` : null,
    ...(isReceipt(order) ? ["", "Terima kasih!"] : []),
  ];
  return lines.filter((line) => line != null).join("\n");
}

const esc = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** HTML struk untuk dicetak (AirPrint / layanan cetak Android) — satu kolom sempit seperti struk kertas. */
export function receiptHtml(order: Order, merchantName?: string) {
  const row = (left: string, right: string, bold = false) =>
    `<div class="r${bold ? " b" : ""}"><span>${esc(left)}</span><span>${esc(right)}</span></div>`;
  const items = order.items.map((item) => {
    const components = componentLabels(item).map(({ label }) => `<div class="m" style="padding-left:8px">${esc(label)}</div>`).join("");
    return `<div class="it"><div class="r b"><span>${esc(item.name)}</span><span>${esc(rupiah(item.total))}</span></div><div class="m">${item.quantity} × ${esc(rupiah(item.sellPrice))}</div>${components}${item.note ? `<div class="m">Catatan: ${esc(item.note)}</div>` : ""}</div>`;
  }).join("");
  const lines = [
    order.discount ? row("Subtotal", rupiah(order.grossTotal)) + row("Diskon", `−${rupiah(order.discount)}`) : "",
    row("Total", rupiah(order.netTotal), true),
    row("Metode", methodLabel[order.method]),
    order.method === "CASH" && order.cashReceived != null ? row("Tunai", rupiah(order.cashReceived)) : "",
    order.method === "CASH" && order.change != null ? row("Kembalian", rupiah(order.change), true) : "",
    order.status === "REFUNDED" && order.refundedAt ? row("Direfund", wib(order.refundedAt)) : "",
    order.status === "REFUNDED" && order.refundReason ? row("Alasan refund", order.refundReason) : "",
    order.note ? row("Catatan", order.note) : "",
  ].join("");
  return `<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"/><style>
body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#12302D;max-width:320px;margin:0 auto;padding:16px;font-size:13px}
.c{text-align:center}.t{font-size:18px;font-weight:800}.m{color:#4E605E;font-size:12px}.b{font-weight:700}
.r{display:flex;justify-content:space-between;gap:12px;padding:2px 0}.it{padding:5px 0}hr{border:0;border-top:1.5px dashed #9FB1AE;margin:10px 0}
</style></head><body>
<div class="c"><div class="t">${esc(merchantName ?? order.outlet?.name ?? "")}</div>
${merchantName && order.outlet?.name && order.outlet.name !== merchantName ? `<div class="b">${esc(order.outlet.name)}</div>` : ""}
${order.outletAddress ? `<div class="m">${esc(order.outletAddress)}</div>` : ""}
${STATUS_MARK[order.status] ? `<div class="t" style="margin-top:8px">${STATUS_MARK[order.status]}</div>` : ""}
<div class="b" style="margin-top:8px">${esc(order.orderNumber)}</div>
<div class="m">${esc(wib(order.completedAt ?? order.createdAt))}${order.cashierName ? ` · Kasir ${esc(order.cashierName)}` : ""}</div></div>
<hr/>${items}<hr/>${lines}${isReceipt(order) ? '<hr/><div class="c m">Terima kasih sudah berbelanja</div>' : ""}</body></html>`;
}

const PAPER = "#FFFEFA";

/** Struk digital (POS-06), atau ringkasan tanpa barcode untuk pesanan yang belum dibayar: kertas bergerigi, merchant, nomor transaksi, kasir, item, total, metode, tunai/kembalian, waktu. */
export function Receipt({ order, merchantName }: { order: Order; merchantName?: string }) {
  const title = merchantName ?? order.outlet?.name ?? "—";
  const outletLine = merchantName && order.outlet?.name && order.outlet.name !== merchantName ? order.outlet.name : undefined;
  const showSubtotal = !!order.discount;
  const mark = STATUS_MARK[order.status];
  return (
    <View style={styles.wrap} accessibilityLabel={isReceipt(order) ? "Struk" : "Ringkasan pesanan"}>
      <ZigzagEdge top color={PAPER} />
      <View style={styles.paper}>
        <View style={{ alignItems: "center", gap: 2 }}>
          <StoreIllustration width={60} />
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 17, marginTop: 4 }}>{title}</AppText>
          {outletLine ? <AppText variant="small" weight="semibold">{outletLine}</AppText> : null}
          {order.outletAddress ? <AppText variant="caption" color={colors.muted} center>{order.outletAddress}</AppText> : null}
          {mark ? (
            <AppText center style={{ fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 28, marginTop: 8 }}
              color={order.status === "PENDING" ? colors.warning : order.status === "REFUNDED" ? colors.tealDeep : colors.danger}>{mark}</AppText>
          ) : null}
          <AppText variant="caption" weight="semibold" style={{ marginTop: 8 }}>{order.orderNumber}</AppText>
          <AppText variant="caption" color={colors.muted} center>
            {`${wib(order.completedAt ?? order.createdAt).replace(", ", " · ")}${order.cashierName ? ` · Kasir ${order.cashierName}` : ""}`}
          </AppText>
        </View>
        <View style={styles.dash} />
        {order.items.map((item) => (
          <View key={item.productId} style={{ paddingVertical: 6 }}>
            <View style={styles.row}>
              <AppText style={{ flex: 1, fontFamily: fonts.bold, fontSize: 13.5 }}>{item.name}</AppText>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 13.5 }}>{rupiah(item.total)}</AppText>
            </View>
            <AppText variant="caption" color={colors.muted}>{item.quantity} × {rupiah(item.sellPrice)}</AppText>
            <ReceiptComponents item={item} />
            {item.note ? <AppText variant="caption" color={colors.muted}>Catatan: {item.note}</AppText> : null}
          </View>
        ))}
        <View style={styles.dash} />
        {showSubtotal ? <Line label="Subtotal" value={rupiah(order.grossTotal)} /> : null}
        {order.discount ? <Line label="Diskon" value={`−${rupiah(order.discount)}`} /> : null}
        <Line label="Total" value={rupiah(order.netTotal)} strong />
        <Line label="Metode" value={methodLabel[order.method]} />
        {order.method === "CASH" && order.cashReceived != null ? <Line label="Tunai" value={rupiah(order.cashReceived)} /> : null}
        {order.method === "CASH" && order.change != null ? <Line label="Kembalian" value={rupiah(order.change)} strong /> : null}
        {order.note ? <Line label="Catatan" value={order.note} /> : null}
        {isReceipt(order) ? (
          <>
            <View style={styles.dash} />
            <View style={{ alignItems: "center", paddingTop: 4, paddingBottom: 12 }}>
              <BarcodeIllustration width={210} height={38} />
              <AppText variant="caption" weight="semibold" style={{ marginTop: 6, letterSpacing: 1 }}>{order.orderNumber}</AppText>
              <AppText variant="caption" color={colors.muted} style={{ marginTop: 6 }}>Terima kasih sudah berbelanja</AppText>
            </View>
          </>
        ) : null}
      </View>
      <ZigzagEdge color={PAPER} />
    </View>
  );
}

/** Baris dengan garis titik-titik penuntun antara label dan nilai. */
function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const size = strong ? 16 : 13;
  const font = strong ? fonts.extrabold : fonts.medium;
  return (
    <View style={styles.lead}>
      <AppText style={{ fontFamily: font, fontSize: size }}>{label}</AppText>
      <View style={styles.dots} />
      <AppText style={{ fontFamily: font, fontSize: size }}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { shadowColor: "#12302D", shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  paper: { backgroundColor: PAPER, paddingHorizontal: 18, paddingTop: 6, paddingBottom: 4, gap: 2 },
  dash: { borderBottomWidth: 1.5, borderStyle: "dashed", borderColor: "#B9C9C6", marginVertical: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  lead: { flexDirection: "row", alignItems: "baseline", paddingVertical: 3 },
  dots: { flex: 1, borderBottomWidth: 1.5, borderStyle: "dotted", borderColor: "#9FB1AE", marginHorizontal: 6, marginBottom: 4 },
});
