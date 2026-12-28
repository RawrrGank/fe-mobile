import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { AppText, ErrorView, Icon, LoadingView, SummaryCard } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import type { DateRange } from "@/services/analytics";
import { reports } from "@/services/reports";
import { colors, fonts } from "@/theme";

import { SectionBand } from "./controls";

/**
 * Penjualan (Part 6 Arah B, Part 10): summary card, folded breakdown, Perlu perhatian, cash per cashier,
 * per outlet, top products. `wide` (iPad) puts Perlu perhatian and the products in a right column.
 */
export function SalesSummary({ range, outletId, onOpenOrders, onPickOutlet, attention, wide = false }: {
  range: DateRange;
  outletId: string | null;
  /** Opens Transaksi with this cashier filter already set (no backend change needed). */
  onOpenOrders: (filter: { cashierId?: string; cashierName?: string }) => void;
  onPickOutlet: (outletId: string) => void;
  /** Perlu perhatian (low stock), already titled and, on the phone, led by its own band; renders nothing when all is fine. */
  attention?: ReactNode;
  wide?: boolean;
}) {
  const format = useMoney();
  const money = (value?: number | null) => (value == null ? "—" : format(value));
  const [details, setDetails] = useState(false);
  const [allTop, setAllTop] = useState(false);
  const { value, error, retry } = useApiQuery(["reports", "sales-summary", range, outletId], () => {
    const { dateFrom, dateTo } = range;
    return Promise.all([reports.sales(dateFrom, dateTo, outletId), reports.cashiers(dateFrom, dateTo, outletId)]);
  });

  if (error) return <ErrorView message={error} onRetry={retry} />;
  if (!value) return <LoadingView />;
  const [sales, perCashier] = value;
  const count = sales.transactionCount ?? 0;
  const scope = outletId ? sales.outlet?.name ?? "Outlet" : "Semua outlet";
  const cashiers = [...perCashier].sort((a, b) => (b.cashTotal ?? 0) - (a.cashTotal ?? 0));
  const maxCash = Math.max(1, ...cashiers.map((row) => row.cashTotal ?? 0));
  const outlets = !outletId && sales.byOutlet?.length ? [...sales.byOutlet].sort((a, b) => b.netSales - a.netSales) : [];
  const maxOutlet = Math.max(1, ...outlets.map((row) => row.netSales));
  const top = sales.topProducts ?? [];
  const shownTop = allTop ? top.slice(0, 5) : top.slice(0, 3);

  // Backend mengeluarkan pesanan direfund dari angka kotor; PRD (POS-08) menguranginya sebagai baris sendiri.
  // Ikuti angka yang datang supaya rinciannya selalu menjumlah ke angka bersih.
  const discount = sales.discount ?? 0;
  const refund = sales.refundTotal ?? 0;
  const refundDeducted = refund > 0 && (sales.grossSales ?? 0) - discount - refund === sales.netSales;
  const refundNote = refund > 0 && !refundDeducted ? (
    <AppText variant="small" color={colors.muted}>{`Refund ${money(refund)} (sudah tidak termasuk)`}</AppText>
  ) : null;

  const card = (
      <SummaryCard
        top={<>
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }}>{`Penjualan bersih · ${scope}`}</AppText>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 36 }}>{money(sales.netSales)}</AppText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="check" size={14} color={colors.ink} strokeWidth={3} />
            <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }}>{`${count} transaksi lunas`}</AppText>
          </View>
        </>}
        bottom={
          <View style={{ flexDirection: "row" }}>
            <View style={styles.col}>
              <AppText style={styles.colLabel}>Tunai</AppText>
              <AppText style={styles.colValue}>{money(sales.cashTotal)}</AppText>
            </View>
            <View style={[styles.col, styles.colRight]}>
              <AppText style={styles.colLabel}>QRIS (POS)</AppText>
              <AppText style={styles.colValue}>{money(sales.qrisTotal)}</AppText>
            </View>
          </View>
        }
      />
  );

  if (count === 0 && !cashiers.length) {
    return (
      <View>
        {card}
        {refundNote}
        <View style={{ paddingVertical: 32, alignItems: "center", gap: 4 }}>
          <AppText variant="bodyStrong" center>Belum ada penjualan di periode ini</AppText>
          <AppText variant="small" color={colors.muted} center>Coba rentang lain, atau buka Mode Kasir untuk mulai berjualan.</AppText>
        </View>
        {attention}
      </View>
    );
  }

  const breakdown = (
    <>
      {refundNote}
      <Pressable onPress={() => setDetails((open) => !open)} accessibilityRole="button" accessibilityState={{ expanded: details }}
        style={styles.detailsToggle} testID="btn-report-details">
        <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>
          {`Kotor ${money(sales.grossSales)} − diskon ${money(discount)}${refundDeducted ? ` − refund ${money(refund)}` : ""} = bersih ${money(sales.netSales)}`}
        </AppText>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>{details ? "Tutup" : "Rincian ›"}</AppText>
      </Pressable>
      {details ? (
        <View style={{ paddingTop: 4 }}>
          <Line label="Penjualan kotor" value={money(sales.grossSales)} />
          <Line label="Diskon" value={`−${money(discount)}`} />
          {refundDeducted ? <Line label="Refund" value={`−${money(refund)}`} /> : null}
          <Line label="Penjualan bersih" value={money(sales.netSales)} strong />
          {sales.grossProfit != null ? <Line label="Estimasi laba kotor" value={money(sales.grossProfit)} /> : null}
          <AppText variant="caption" color={colors.muted}>
            {sales.grossProfit != null ? "Laba kotor hanya dari produk yang harga modalnya diisi." : "Isi harga modal produk untuk melihat estimasi laba kotor."}
          </AppText>
        </View>
      ) : null}
    </>
  );

  const cashierSection = (
    <>
      <View style={styles.sectionHead}>
        <AppText style={styles.sectionTitle}>Tunai per kasir</AppText>
        <AppText variant="caption" color={colors.muted}>untuk cocok kas</AppText>
      </View>
      {cashiers.length ? cashiers.map((row) => (
        <BarRow
          key={`${row.cashierId ?? "owner"}:${row.outlet?.id ?? "unknown"}`}
          title={row.cashierId ? row.cashierName ?? "Kasir" : "Pemilik"}
          value={money(row.cashTotal)}
          share={(row.cashTotal ?? 0) / maxCash}
          meta={[!outletId ? row.outlet?.name : null, `${row.transactionCount ?? 0} transaksi`, `bersih ${money(row.netSales)}`].filter(Boolean).join(" · ")}
          onPress={() => onOpenOrders(row.cashierId ? { cashierId: row.cashierId, cashierName: row.cashierName } : {})}
        />
      )) : <AppText variant="small" color={colors.muted} style={{ paddingVertical: 10 }}>Belum ada penjualan kasir di periode ini.</AppText>}
      {refundDeducted ? <AppText variant="caption" color={colors.muted} style={{ paddingTop: 6 }}>Refund tampil di baris pemilik.</AppText> : null}
    </>
  );

  // Bagian ini hanya tampil jika backend mengirim diskon per kasir, supaya data kosong tidak terbaca "tanpa diskon".
  const discounts = perCashier.filter((row) => row.discountTotal != null).sort((a, b) => b.discountTotal! - a.discountTotal!);
  const discounted = discounts.filter((row) => row.discountTotal! > 0);
  const maxDiscount = Math.max(1, ...discounted.map((row) => row.discountTotal!));
  const discountSection = discounts.length ? (
    <>
      <AppText style={[styles.sectionTitle, styles.sectionHead]}>Diskon per kasir</AppText>
      {discounted.length ? discounted.map((row) => (
        <BarRow
          key={`${row.cashierId ?? "owner"}:${row.outlet?.id ?? "unknown"}`}
          title={row.cashierId ? row.cashierName ?? "Kasir" : "Pemilik"}
          value={money(row.discountTotal)}
          share={row.discountTotal! / maxDiscount}
          meta={[!outletId ? row.outlet?.name : null, `${row.discountCount ?? 0} dari ${row.transactionCount ?? 0} transaksi diberi diskon`].filter(Boolean).join(" · ")}
          onPress={() => onOpenOrders(row.cashierId ? { cashierId: row.cashierId, cashierName: row.cashierName } : {})}
        />
      )) : <AppText variant="small" color={colors.muted} style={{ paddingVertical: 10 }}>Tidak ada diskon di periode ini.</AppText>}
    </>
  ) : null;

  const outletSection = outlets.length ? (
    <>
      <AppText style={[styles.sectionTitle, styles.sectionHead]}>Per outlet</AppText>
      {outlets.map((row) => (
        <BarRow
          key={row.outlet.id}
          title={row.outlet.name}
          value={money(row.netSales)}
          share={row.netSales / maxOutlet}
          meta={`${row.transactionCount} transaksi lunas`}
          onPress={() => onPickOutlet(row.outlet.id)}
        />
      ))}
    </>
  ) : null;

  const productSection = (
    <>
      <View style={styles.sectionHead}>
        <AppText style={styles.sectionTitle}>Produk terlaris</AppText>
        {top.length > 3 ? (
          <Pressable onPress={() => setAllTop((v) => !v)} accessibilityRole="button" style={styles.textLink}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>{allTop ? "Tampilkan 3" : "Lihat 5"}</AppText>
          </Pressable>
        ) : null}
      </View>
      {shownTop.length ? shownTop.map((item, index) => (
        <View key={item.productId ?? index} style={styles.topRow}>
          <AppText style={{ fontFamily: fonts.extrabold, width: 18, fontSize: 14 }} color={colors.muted}>{index + 1}</AppText>
          <AppText style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 14 }} numberOfLines={1}>
            {item.name}
            <AppText style={{ fontFamily: fonts.medium, fontSize: 14 }} color={colors.muted}>
              {` · ${item.quantity ?? 0} terjual${item.bundleQuantity ? ` · ${item.bundleQuantity} via paket` : ""}`}
            </AppText>
          </AppText>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{money(item.total)}</AppText>
        </View>
      )) : <AppText variant="small" color={colors.muted} style={{ paddingVertical: 10 }}>Belum ada produk terjual.</AppText>}
      {sales.bundleSales?.length ? (
        <View style={{ marginTop: 16 }}>
          <AppText style={styles.sectionTitle}>Penjualan paket</AppText>
          {sales.bundleSales.map((row) => (
            <ReportRow key={`${row.productId}:${row.outlet?.id}`} title={row.name} value={money(row.total)}
              meta={[row.outlet?.name, `${row.quantity} paket`].filter(Boolean).join(" · ")} />
          ))}
        </View>
      ) : null}
      {sales.productBreakdown?.length ? (
        <View style={{ marginTop: 16 }}>
          <AppText style={styles.sectionTitle}>Rincian produk</AppText>
          {sales.productBreakdown.map((row) => (
            <ReportRow key={`${row.productId}:${row.outlet?.id}`} title={row.name} value={money(row.total)}
              meta={[row.outlet?.name, `${row.singleQuantity} satuan · ${row.bundleQuantity} via paket`].filter(Boolean).join(" · ")} />
          ))}
        </View>
      ) : null}
    </>
  );

  if (wide) {
    return (
      <View style={styles.columns}>
        <View style={{ flex: 1.55, minWidth: 0 }}>
          {card}
          {breakdown}
          <View style={{ height: 12 }} />
          {cashierSection}
          {discountSection}
          {outletSection ? <><View style={{ height: 16 }} />{outletSection}</> : null}
        </View>
        <View style={styles.columnRule} />
        <View style={{ flex: 1, minWidth: 0, gap: 20 }}>
          {attention}
          <View>{productSection}</View>
        </View>
      </View>
    );
  }

  return (
    <View>
      {card}
      {breakdown}
      {attention}
      <SectionBand />
      {cashierSection}
      {discountSection}
      {outletSection ? <><SectionBand />{outletSection}</> : null}
      <SectionBand />
      {productSection}
    </View>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={[styles.line, strong && styles.lineStrong]}>
      <AppText style={{ fontSize: strong ? 15 : 14, fontFamily: strong ? fonts.extrabold : fonts.regular }}>{label}</AppText>
      <AppText style={{ fontSize: strong ? 15 : 14, fontFamily: strong ? fonts.extrabold : fonts.semibold }}>{value}</AppText>
    </View>
  );
}

function ReportRow({ title, value, meta }: { title: string; value: string; meta: string }) {
  return (
    <View style={styles.topRow}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color={colors.muted}>{meta}</AppText>
      </View>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

function BarRow({ title, value, share, meta, onPress }: { title: string; value: string; share: number; meta: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${value}, ${meta}`}
      style={({ pressed }) => [styles.barRow, pressed && { backgroundColor: colors.surface }]}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
        <AppText style={{ flex: 1, fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={1}>{title}</AppText>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 15 }}>{value}</AppText>
        <Icon name="chev" size={16} color={colors.muted} />
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.max(0, Math.min(1, share)) * 100}%` }]} />
      </View>
      <AppText variant="caption" color={colors.muted}>{meta}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  col: { flex: 1, paddingVertical: 10, paddingHorizontal: 16 },
  colRight: { borderLeftWidth: 1, borderLeftColor: colors.borderSoft },
  colLabel: { fontFamily: fonts.semibold, fontSize: 12 },
  colValue: { fontFamily: fonts.extrabold, fontSize: 15 },
  detailsToggle: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 12, paddingBottom: 4, minHeight: 44 },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 7 },
  lineStrong: { borderTopWidth: 1, borderTopColor: colors.borderSoft, paddingVertical: 9 },
  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingTop: 16, paddingBottom: 2 },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: 16 },
  barRow: { paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  track: { height: 6, marginTop: 6, marginBottom: 5, borderRadius: 3, backgroundColor: colors.divider, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.teal },
  topRow: { flexDirection: "row", alignItems: "baseline", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.divider },
  textLink: { minHeight: 44, justifyContent: "center", paddingLeft: 8 },
  columns: { flexDirection: "row", gap: 32, alignItems: "flex-start" },
  columnRule: { width: 1, alignSelf: "stretch", backgroundColor: colors.divider },
});
