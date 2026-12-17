import { router } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { OutletFilter } from "@/components/outlets";
import { useOutletStore } from "@/store/outlet-store";
import { AppText, Card, ChipRow, ErrorView, InfoRow, LoadingView, Screen, Stat } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { RANGE_OPTIONS, rangeLabel, wibRange, type RangeKey } from "@/lib/date-range";
import { rupiah } from "@/lib/format";
import { reports } from "@/services/reports";
import { colors, fonts } from "@/theme";

const money = (value?: number | null) => (value == null ? "—" : rupiah(value));

/** Laporan penjualan POS (POS-08/11/12). Refund dicatat pada tanggal refund. */
export default function Reports() {
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const [range, setRange] = useState<RangeKey>("today");
  const dates = wibRange(range);
  const load = useCallback(() => {
    const { dateFrom, dateTo } = wibRange(range);
    return Promise.all([reports.sales(dateFrom, dateTo, outletId), reports.cashiers(dateFrom, dateTo, outletId)]);
  }, [range, outletId]);
  const { value, error, retry } = usePaymentRequest(load);
  const [sales, perCashier] = value ?? [];

  return (
    <Screen title="Laporan Penjualan" back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}>
      <OutletFilter />
      <ChipRow value={range} onChange={setRange} options={RANGE_OPTIONS} />
      <AppText variant="caption" color={colors.muted}>{rangeLabel(dates)} · WIB</AppText>

      {error ? <ErrorView message={error} onRetry={retry} /> : !sales || !perCashier ? <LoadingView /> : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <Stat label="Penjualan bersih" value={money(sales.netSales)} />
            <Stat label="Transaksi" value={String(sales.transactionCount ?? 0)} />
            <Stat label="Tunai" value={money(sales.cashTotal)} />
            <Stat label="QRIS (POS)" value={money(sales.qrisTotal)} />
          </View>

          <Card>
            <InfoRow label="Penjualan kotor" value={money(sales.grossSales)} />
            <InfoRow label="Diskon" value={sales.discount ? `−${rupiah(sales.discount)}` : rupiah(0)} />
            <InfoRow label="Refund" value={sales.refundTotal ? `−${rupiah(sales.refundTotal)}` : rupiah(0)} />
            <InfoRow label="Penjualan bersih" value={money(sales.netSales)} strong />
            {sales.grossProfit != null ? <InfoRow label="Estimasi laba kotor" value={money(sales.grossProfit)} /> : null}
            <InfoRow label="QRIS di luar kasir" value={money(sales.externalQrisTotal)} last />
          </Card>
          <AppText variant="caption" color={colors.muted}>
            QRIS di luar kasir (QRIS statis dan Terima Pembayaran) tidak dijumlahkan ke penjualan.
            {sales.grossProfit != null ? " Laba kotor hanya dihitung untuk produk yang harga modalnya diisi." : ""}
          </AppText>

          <View style={{ gap: 4 }}>
            <AppText variant="h2">5 produk terlaris</AppText>
            {sales.topProducts?.length ? sales.topProducts.map((item, index) => (
              <View key={item.productId ?? index} style={{ flexDirection: "row", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider }}>
                <AppText style={{ fontFamily: fonts.bold, width: 20 }} color={colors.muted}>{index + 1}</AppText>
                <AppText variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{item.name}</AppText>
                <AppText variant="caption" color={colors.muted}>{item.quantity ?? 0}×</AppText>
                <AppText variant="bodyStrong">{money(item.total)}</AppText>
              </View>
            )) : <AppText variant="caption" color={colors.muted}>Belum ada produk terjual.</AppText>}
          </View>

          {sales.byOutlet?.length ? <Card>
            <AppText variant="h2">Per outlet</AppText>
            {sales.byOutlet.map((row) => (
              <InfoRow key={row.outlet?.id ?? "unknown"} label={row.outlet?.name ?? "—"}
                value={`${money(row.netSales)} · ${row.transactionCount} transaksi`} />
            ))}
          </Card> : null}

          <View style={{ gap: 4 }}>
            <AppText variant="h2">Per kasir</AppText>
            <AppText variant="caption" color={colors.muted}>Acuan pencocokan kas. Refund tampil di baris pemilik.</AppText>
            {perCashier.length ? perCashier.map((row) => (
              <Card key={`${row.cashierId ?? "owner"}:${row.outlet?.id ?? "unknown"}`} style={{ marginTop: 6 }}>
                <AppText variant="bodyStrong" style={{ paddingTop: 8 }}>{row.cashierName ?? "Pemilik"}{row.cashierId ? "" : " (pemilik)"}</AppText>
                <InfoRow label="Outlet" value={row.outlet?.name ?? "—"} />
                <InfoRow label="Penjualan bersih" value={money(row.netSales)} />
                <InfoRow label="Transaksi" value={String(row.transactionCount ?? 0)} />
                <InfoRow label="Total tunai" value={money(row.cashTotal)} last />
              </Card>
            )) : <AppText variant="caption" color={colors.muted}>Belum ada penjualan di periode ini.</AppText>}
          </View>
        </>
      )}
    </Screen>
  );
}
