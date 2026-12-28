import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { ActiveChips, ControlRow, FilterButton, OutletChip, OutlineChip } from "@/components/pos/sales/controls";
import { FilterSheet } from "@/components/pos/sales/filter-sheet";
import { SalesOrders, type OrderFilter } from "@/components/pos/sales/sales-orders";
import { SalesSummary } from "@/components/pos/sales/sales-summary";
import { BalanceToggle, AppText, Icon, Screen, Segmented } from "@/components/ui";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { methodLabel, orderStatusLabel } from "@/services/orders";
import { queryClient } from "@/lib/query-client";
import { refreshPosStatus, usePos } from "@/store/pos-store";
import { colors, fonts } from "@/theme";

import { LowStockSection } from "./insights";
import { periodLabel, periodRanges, type Period } from "./period";
import { PeriodSheet } from "./period-sheet";
import { RecapSheet } from "./recap-sheet";
import { SummaryTab } from "./summary-tab";

/** Awalan kunci query milik halaman Laporan. */
const reportKeys = ["reports", "low-stock", "sales-orders"];

export type ReportsTab = "income" | "sales" | "orders";

/**
 * Laporan pemilik dalam satu halaman (Part 10 Arah B): Ringkasan (ANL-01/02/04, semua pembayaran QRIS),
 * lalu Penjualan dan Transaksi POS (POS-07/08/11/12) saat modul POS aktif. Outlet (OUT-09) dan periode berlaku
 * untuk semua tab; periode paling jauh 6 bulan ke belakang (BC-39). From 900 pt wide (iPad) the tabs use two columns.
 */
export function ReportsScreen({ initialTab = "income", initialFilter }: { initialTab?: ReportsTab; initialFilter?: OrderFilter }) {
  const posActive = usePos((state) => state.active);
  const { outletId, outletName, selectOutlet } = useOutletFilter();
  const wide = useWindowDimensions().width >= 900;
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

  // Indikator menunggu pemuatan ulang laporan yang sedang tampil; tab yang dipasang ulang menumpang permintaan yang sama.
  const pull = usePullRefresh(
    () => queryClient.refetchQueries({ type: "active", predicate: (query) => reportKeys.includes(String(query.queryKey[0])) }),
    () => setRefreshKey((value) => value + 1),
  );
  const refresh = <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={colors.tealDark} />;

  return (
    <Screen
      title="Laporan"
      scroll={false}
      back={() => (router.canGoBack() ? router.back() : router.replace("/home"))}
      headerRight={
        <View style={styles.headerActions}>
        <BalanceToggle />
        <Pressable onPress={() => setSheet("recap")} accessibilityRole="button" style={styles.download} testID="btn-open-recap">
          <Icon name="download" size={18} color={colors.link} />
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>{wide ? "Rekap bulanan" : "Rekap"}</AppText>
        </Pressable>
        </View>
      }
      contentStyle={{ paddingBottom: 0, gap: 8 }}
    >
      <View style={[styles.controls, wide && styles.controlsWide]}>
        {showPos ? (
          <Segmented<ReportsTab> label="Bagian laporan" value={current} onChange={setTab} style={wide ? { width: 440 } : undefined} options={[
            { value: "income", label: "Ringkasan", testID: "tab-report-income" },
            { value: "sales", label: "Penjualan", testID: "tab-report-sales" },
            { value: "orders", label: "Transaksi", testID: "tab-report-orders" },
          ]} />
        ) : null}
        <ControlRow>
          {/* Phone: no "Periode:"/"Outlet:" prefix, so both chips fit on one row. */}
          <OutlineChip icon="calendar" prefix={wide ? "Periode:" : undefined} value={periodLabel(period)} onPress={() => setSheet("period")} testID="chip-period" />
          <OutletChip outline prefix={wide} />
          {current === "orders" ? <FilterButton count={chips.length} onPress={() => setSheet("filter")} /> : null}
        </ControlRow>
      </View>
      {current === "orders" ? <ActiveChips chips={chips} onReset={() => setFilter({})} /> : null}

      <View style={{ flex: 1 }}>
        {current === "orders" ? (
          <SalesOrders key={refreshKey} wide={wide} range={ranges.range} outletId={outletId} filter={filter} activeCount={chips.length} onReset={() => setFilter({})} />
        ) : (
          // The negative margin sits on a wrapper: react-native-web applies a ScrollView's `style` to two nested views.
          <View style={{ flex: 1, marginHorizontal: -16 }}>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: wide ? 16 : 8, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false} refreshControl={refresh}>
            {current === "income" ? (
              <SummaryTab key={refreshKey} ranges={ranges} outletId={outletId} posActive={showPos} wide={wide} onOpenSales={() => setTab("sales")} />
            ) : (
              <View key={refreshKey}>
                <SalesSummary
                  range={ranges.range}
                  outletId={outletId}
                  onOpenOrders={(next) => { setFilter(next); setTab("orders"); }}
                  onPickOutlet={(id) => { selectOutlet(id); setFilter({}); setTab("orders"); }}
                  attention={<LowStockSection outletId={outletId} band={!wide} />}
                  wide={wide}
                />
              </View>
            )}
          </ScrollView>
          </View>
        )}
      </View>

      {sheet === "period" ? <PeriodSheet value={period} onClose={() => setSheet(null)} onChange={setPeriod} /> : null}
      <FilterSheet visible={sheet === "filter"} value={filter} range={ranges.range} outletId={outletId}
        onApply={(next) => { setFilter(next); setSheet(null); }} onClose={() => setSheet(null)} />
      <RecapSheet visible={sheet === "recap"} onClose={() => setSheet(null)} outletId={outletId} outletName={outletName} posActive={showPos} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: "row", alignItems: "center" },
  controls: { gap: 8 },
  controlsWide: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginTop: 4 },
  download: { minHeight: 44, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", gap: 6 },
});
