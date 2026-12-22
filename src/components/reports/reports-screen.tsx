import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { ActiveChips, ControlRow, FilterButton, OutletChip } from "@/components/pos/sales/controls";
import { FilterSheet } from "@/components/pos/sales/filter-sheet";
import { SalesOrders, type OrderFilter } from "@/components/pos/sales/sales-orders";
import { SalesSummary } from "@/components/pos/sales/sales-summary";
import { AppText, Chip, Icon, Screen, Segmented } from "@/components/ui";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { methodLabel, orderStatusLabel } from "@/services/orders";
import { refreshPosStatus, usePos } from "@/store/pos-store";
import { colors, fonts } from "@/theme";

import { LowStockCard } from "./low-stock-card";
import { periodLabel, periodRanges, shortRange, type Period } from "./period";
import { PeriodSheet } from "./period-sheet";
import { RecapSheet } from "./recap-sheet";
import { SummaryTab } from "./summary-tab";

export type ReportsTab = "income" | "sales" | "orders";

/**
 * Laporan pemilik dalam satu halaman: Uang masuk (ANL-01/02/04, semua pembayaran QRIS), lalu Penjualan dan
 * Transaksi POS (POS-07/08/11/12) saat modul POS aktif. Outlet (OUT-09) dan periode berlaku untuk semua tab;
 * periode paling jauh 6 bulan ke belakang (BC-39).
 */
export function ReportsScreen({ initialTab = "income", initialFilter }: { initialTab?: ReportsTab; initialFilter?: OrderFilter }) {
  const posActive = usePos((state) => state.active);
  const { outletId, outletName, selectOutlet } = useOutletFilter();
  const [tab, setTab] = useState<ReportsTab>(initialTab);
  const [period, setPeriod] = useState<Period>(initialTab === "income" ? "7d" : "today");
  const [sheet, setSheet] = useState<null | "period" | "filter" | "recap">(null);
  const [filter, setFilter] = useState<OrderFilter>(initialFilter ?? {});
  const [refreshKey, setRefreshKey] = useState(0);
  const ranges = useMemo(() => periodRanges(period), [period, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (posActive === undefined) void refreshPosStatus().catch(() => undefined);
  }, [posActive]);
  const showPos = posActive === true;
  const current = showPos ? tab : "income";

  const chips = [
    filter.status ? { key: "status", label: orderStatusLabel[filter.status], remove: () => setFilter((f) => ({ ...f, status: undefined })) } : null,
    filter.method ? { key: "method", label: methodLabel[filter.method], remove: () => setFilter((f) => ({ ...f, method: undefined })) } : null,
    filter.cashierId ? { key: "cashier", label: filter.cashierName ?? "Kasir", remove: () => setFilter((f) => ({ ...f, cashierId: undefined, cashierName: undefined })) } : null,
  ].filter((chip): chip is NonNullable<typeof chip> => !!chip);

  const refresh = <RefreshControl refreshing={false} onRefresh={() => setRefreshKey((value) => value + 1)} tintColor={colors.tealDark} />;

  return (
    <Screen
      title="Laporan"
      scroll={false}
      back={() => (router.canGoBack() ? router.back() : router.replace("/home"))}
      headerRight={
        <Pressable onPress={() => setSheet("recap")} accessibilityRole="button" style={styles.download} testID="btn-open-recap">
          <Icon name="download" size={18} color={colors.link} />
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>Rekap</AppText>
        </Pressable>
      }
      contentStyle={{ paddingBottom: 0, gap: 8 }}
    >
      {showPos ? (
        <Segmented<ReportsTab> label="Bagian laporan" value={current} onChange={setTab} options={[
          { value: "income", label: "Uang masuk", testID: "tab-report-income" },
          { value: "sales", label: "Penjualan", testID: "tab-report-sales" },
          { value: "orders", label: "Transaksi", testID: "tab-report-orders" },
        ]} />
      ) : null}
      <ControlRow>
        <OutletChip />
        <Chip dropdown selected label={periodLabel(period)} onPress={() => setSheet("period")} testID="chip-period" />
        {current === "orders" ? <FilterButton count={chips.length} onPress={() => setSheet("filter")} /> : null}
      </ControlRow>
      {current === "orders" ? <ActiveChips chips={chips} onReset={() => setFilter({})} /> : (
        <AppText variant="small" color={colors.muted}>{shortRange(ranges.range)} · {outletName} · hari WIB</AppText>
      )}

      <View style={{ flex: 1 }}>
        {current === "orders" ? (
          <SalesOrders key={refreshKey} range={ranges.range} outletId={outletId} filter={filter} activeCount={chips.length} onReset={() => setFilter({})} />
        ) : (
          <ScrollView style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false} refreshControl={refresh}>
            {current === "income" ? (
              <SummaryTab key={refreshKey} ranges={ranges} outletId={outletId} posActive={showPos} />
            ) : (
              <View key={refreshKey}>
                <SalesSummary
                  range={ranges.range}
                  outletId={outletId}
                  onOpenOrders={(next) => { setFilter(next); setTab("orders"); }}
                  onPickOutlet={(id) => { selectOutlet(id); setFilter({}); setTab("orders"); }}
                />
                <LowStockCard outletId={outletId} />
              </View>
            )}
          </ScrollView>
        )}
      </View>

      {sheet === "period" ? <PeriodSheet value={period} onClose={() => setSheet(null)} onChange={setPeriod} /> : null}
      <FilterSheet visible={sheet === "filter"} value={filter} range={ranges.range} outletId={outletId}
        onApply={(next) => { setFilter(next); setSheet(null); }} onClose={() => setSheet(null)} />
      <RecapSheet visible={sheet === "recap"} onClose={() => setSheet(null)} outletId={outletId} outletName={outletName} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  download: { minHeight: 44, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", gap: 6 },
});
