import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, ErrorView, Icon, LoadingView, SummaryCard } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { wibRange, type RangeKey } from "@/lib/date-range";
import { rupiah } from "@/lib/format";
import { reports, type CashierSales } from "@/services/reports";
import { colors, fonts } from "@/theme";

import { SectionBand } from "./controls";

const money = (value?: number | null) => (value == null ? "—" : rupiah(value));

/** Ringkasan (Part 6 Arah B, simplified): summary card, folded breakdown, cash per cashier, per outlet, top products. */
export function SalesSummary({ range, outletId, onOpenOrders, onPickOutlet }: {
  range: RangeKey;
  outletId: string | null;
  /** Opens Transaksi with this cashier filter already set (no backend change needed). */
  onOpenOrders: (filter: { cashierId?: string; cashierName?: string }) => void;
  onPickOutlet: (outletId: string) => void;
}) {
  const [details, setDetails] = useState(false);
  const [allTop, setAllTop] = useState(false);
  const load = useCallback(() => {
    const { dateFrom, dateTo } = wibRange(range);
    return Promise.all([reports.sales(dateFrom, dateTo, outletId), reports.cashiers(dateFrom, dateTo, outletId)]);
  }, [range, outletId]);
  const { value, error, retry } = usePaymentRequest(load);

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

  return (
    <View>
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

      {count === 0 && !cashiers.length ? (
        <View style={{ paddingVertical: 32, alignItems: "center", gap: 4 }}>
          <AppText variant="bodyStrong" center>Belum ada penjualan di periode ini</AppText>
          <AppText variant="small" color={colors.muted} center>Coba rentang lain, atau buka Mode Kasir untuk mulai berjualan.</AppText>
        </View>
      ) : (
        <>
          <Pressable onPress={() => setDetails((open) => !open)} accessibilityRole="button" accessibilityState={{ expanded: details }}
            style={styles.detailsToggle} testID="btn-report-details">
            <AppText variant="small" color={colors.muted} style={{ flex: 1 }} numberOfLines={2}>
              {`Kotor ${money(sales.grossSales)} · diskon −${money(sales.discount ?? 0)} · refund −${money(sales.refundTotal ?? 0)}`}
            </AppText>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>{details ? "Tutup" : "Rincian ›"}</AppText>
          </Pressable>
          {details ? (
            <View style={{ paddingTop: 4 }}>
              <Line label="Penjualan kotor" value={money(sales.grossSales)} />
              <Line label="Diskon" value={`−${money(sales.discount ?? 0)}`} />
              <Line label="Refund" value={`−${money(sales.refundTotal ?? 0)}`} />
              <Line label="Penjualan bersih" value={money(sales.netSales)} strong />
              {sales.grossProfit != null ? <Line label="Estimasi laba kotor" value={money(sales.grossProfit)} /> : null}
              <AppText variant="caption" color={colors.muted}>
                {`Refund dicatat di tanggal refund.${sales.grossProfit != null ? " Laba kotor hanya dari produk yang harga modalnya diisi." : " Isi harga modal produk untuk melihat estimasi laba kotor."}`}
              </AppText>
            </View>
          ) : null}

          <SectionBand />
          <View style={styles.sectionHead}>
            <AppText style={styles.sectionTitle}>Tunai per kasir</AppText>
            <AppText variant="caption" color={colors.muted}>untuk cocok kas</AppText>
          </View>
          {cashiers.length ? cashiers.map((row) => (
            <BarRow
              key={`${row.cashierId ?? "owner"}:${row.outlet?.id ?? "unknown"}`}
              title={cashierTitle(row, !outletId)}
              value={money(row.cashTotal)}
              share={(row.cashTotal ?? 0) / maxCash}
              meta={`${row.transactionCount ?? 0} transaksi · bersih ${money(row.netSales)}`}
              onPress={() => onOpenOrders(row.cashierId ? { cashierId: row.cashierId, cashierName: row.cashierName } : {})}
            />
          )) : <AppText variant="small" color={colors.muted} style={{ paddingVertical: 10 }}>Belum ada penjualan kasir di periode ini.</AppText>}
          <AppText variant="caption" color={colors.muted} style={{ paddingTop: 6 }}>Refund tampil di baris pemilik.</AppText>

          {outlets.length ? (
            <>
              <SectionBand />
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
          ) : null}

          <SectionBand />
          <AppText style={[styles.sectionTitle, styles.sectionHead]}>Produk terlaris</AppText>
          {shownTop.length ? shownTop.map((item, index) => (
            <View key={item.productId ?? index} style={styles.topRow}>
              <AppText style={{ fontFamily: fonts.extrabold, width: 18, fontSize: 14 }} color={colors.muted}>{index + 1}</AppText>
              <AppText style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 14 }} numberOfLines={1}>
                {item.name}
                <AppText style={{ fontFamily: fonts.medium, fontSize: 14 }} color={colors.muted}>{` · ${item.quantity ?? 0} terjual`}</AppText>
              </AppText>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{money(item.total)}</AppText>
            </View>
          )) : <AppText variant="small" color={colors.muted} style={{ paddingVertical: 10 }}>Belum ada produk terjual.</AppText>}
          {top.length > 3 ? (
            <Button title={allTop ? "Tampilkan 3 teratas" : "Lihat 5 teratas"} variant="link" onPress={() => setAllTop((v) => !v)} style={{ alignSelf: "flex-start" }} />
          ) : null}
        </>
      )}

      <View style={[styles.band, { marginTop: 12 }]} />
      <Pressable onPress={() => router.push("/transactions")} accessibilityRole="button" style={styles.external} testID="row-external-qris">
        <Icon name="info" size={20} color={colors.muted} />
        <View style={{ flex: 1 }}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{`QRIS di luar kasir ${money(sales.externalQrisTotal)}`}</AppText>
          <AppText variant="caption" color={colors.muted}>QRIS Statis dan Terima Pembayaran. Tidak dihitung ke penjualan POS.</AppText>
        </View>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Mutasi ›</AppText>
      </Pressable>
    </View>
  );
}

function cashierTitle(row: CashierSales, withOutlet: boolean) {
  const name = row.cashierId ? row.cashierName ?? "Kasir" : "Pemilik";
  return withOutlet && row.outlet?.name ? `${name} · ${row.outlet.name}` : name;
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={[styles.line, strong && styles.lineStrong]}>
      <AppText style={{ fontSize: strong ? 15 : 14, fontFamily: strong ? fonts.extrabold : fonts.regular }}>{label}</AppText>
      <AppText style={{ fontSize: strong ? 15 : 14, fontFamily: strong ? fonts.extrabold : fonts.semibold }}>{value}</AppText>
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
  band: { height: 8, marginHorizontal: -16, backgroundColor: colors.surface },
  external: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
});
