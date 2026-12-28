import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { OrderDateFilter, type OrderDateFilterValue } from "@/components/pos/order-date-filter";
import { OrderRow } from "@/components/pos/order-row";
import { KasirOutletChip, useKasirOutlet } from "@/components/pos/kasir-outlet";
import { AppText, BalanceToggle, EmptyState, FilterDropdown, FlatRow, Icon, PagedFooter, Screen, SummaryCard } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useMoney } from "@/hooks/use-money";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { wibRange } from "@/lib/date-range";
import { kasirSummary } from "@/services/kasir-summary";
import { orders, orderStatusLabel, type OrderStatus, type OrderSummary } from "@/services/orders";
import { shiftsEnabled } from "@/services/shifts";
import { colors, fonts } from "@/theme";

type HistoryFilters = { date: OrderDateFilterValue; status: OrderStatus | "all" };

/** Riwayat Mode Kasir (design E03), opened from the history button next to the outlet pill. */
export default function KasirHistory() {
  const state = useKasirOutlet();
  const { cashier, outlet } = state;
  const [filters, setFilters] = useState<HistoryFilters>({ date: "today", status: "all" });

  return (
    <Screen title="Riwayat" scroll={false} back={() => (router.canGoBack() ? router.back() : router.replace("/kasir"))}
      contentStyle={{ paddingTop: 0, paddingBottom: 0, gap: 8 }}>
      <View style={{ flexDirection: "row" }}>
        <KasirOutletChip state={state} />
      </View>
      {cashier || outlet ? (
        <History showCashier={!cashier} outletId={cashier ? undefined : outlet?.id} filters={filters} onFiltersChange={setFilters} />
      ) : <EmptyState icon="store" title="Pilih outlet untuk melihat riwayat" />}
    </Screen>
  );
}

const STATUS_OPTIONS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua status" },
  { value: "PAID", label: orderStatusLabel.PAID },
  { value: "PENDING", label: "Menunggu bayar" },
  { value: "CANCELLED", label: orderStatusLabel.CANCELLED },
  { value: "EXPIRED", label: orderStatusLabel.EXPIRED },
  { value: "REFUNDED", label: orderStatusLabel.REFUNDED },
];

function History({ showCashier, outletId, filters, onFiltersChange }: {
  showCashier: boolean;
  outletId?: string;
  filters: HistoryFilters;
  onFiltersChange: (filters: HistoryFilters) => void;
}) {
  const { date: dateFilter, status } = filters;
  const seen = useRef(false);

  const load = useCallback(
    (page: number) => {
      const dates = typeof dateFilter !== "string" ? dateFilter : dateFilter === "all" ? {} : wibRange(dateFilter);
      return orders.list({ outletId, page, ...dates, status: status === "all" ? undefined : status });
    },
    [dateFilter, status, outletId],
  );
  const list = usePagedList(["kasir-orders", outletId, dateFilter, status], load, (item: OrderSummary) => item.id);
  const refreshOrders = list.refresh;
  const money = useMoney();
  const { retry: refreshSummary, refresh: reloadSummary, value: summary, error: summaryError } = useApiQuery(["kasir-summary", !showCashier, outletId], () => kasirSummary(outletId));

  useFocusEffect(useCallback(() => {
    if (seen.current) {
      refreshOrders();
      refreshSummary();
    }
    seen.current = true;
  }, [refreshSummary, refreshOrders]));

  const ordersPull = usePullRefresh(refreshOrders, reloadSummary);

  const pending = summary?.pending ?? 0;
  // "Lihat ›" menyaring daftar ke order QR yang menunggu bayar hari ini (sama dengan hitungan di kartu).
  const showPending = () => onFiltersChange({ date: "today", status: "PENDING" });

  return (
      <FlatList
        data={list.items}
        contentContainerStyle={styles.list}
        keyExtractor={(item) => item.id}
        refreshing={ordersPull.refreshing}
        onRefresh={ordersPull.onRefresh}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.historyHeader}>
            <SummaryCard
              top={
                <>
                  <AppText variant="small">{showCashier ? "Hari ini · semua kasir" : "Hari ini · transaksimu"}</AppText>
                  <BalanceToggle style={styles.balanceToggle} />
                  <AppText variant="h1">{summary ? money(summary.today.amount) : "—"}</AppText>
                  <View style={styles.okLine}>
                    <Icon name="check" size={14} color={colors.ink} strokeWidth={3} />
                    <AppText variant="caption" weight="semibold">
                      {summary ? `${summary.today.count} transaksi berhasil` : "Transaksi berhasil"}
                    </AppText>
                  </View>
                </>
              }
              bottom={summary ? (
                <>
                  <View style={styles.split}>
                    {([["Tunai", summary.cash], ["QRIS", summary.qris]] as const).map(([label, total], index) => (
                      <View key={label} style={[styles.splitCell, index === 0 && styles.splitDivider]}>
                        <AppText variant="caption" color={colors.muted}>{label} · {total.count} trx</AppText>
                        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{money(total.amount)}</AppText>
                      </View>
                    ))}
                  </View>
                  {pending > 0 ? (
                    <Pressable style={styles.pendingRow} onPress={showPending} accessibilityRole="button"
                      accessibilityLabel={`Menunggu bayar, ${pending} QR. Lihat daftar`} testID="btn-pending-filter">
                      <View style={styles.pendingLine}>
                        <View style={styles.pendingDot} />
                        <AppText variant="caption" color={colors.muted}>Menunggu bayar</AppText>
                      </View>
                      <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{pending} QR · Lihat ›</AppText>
                    </Pressable>
                  ) : null}
                </>
              ) : undefined}
            />
            {summaryError ? <FlatRow dot={colors.danger} title="Ringkasan gagal dimuat" link="Coba lagi" onPress={refreshSummary} bottomBorder={false} /> : null}
            {shiftsEnabled ? <FlatRow icon="cash" title="Shift kasir" subtitle="Cocokkan uang di laci" chevron
              onPress={() => router.push("/kasir/shift")} testID="btn-history-shift" /> : null}
            <View style={styles.filters}>
              <OrderDateFilter chip value={dateFilter} onChange={(date) => onFiltersChange({ ...filters, date })} />
              <FilterDropdown label={STATUS_OPTIONS.find((option) => option.value === status)?.label ?? "Semua status"}
                menuLabel="Status transaksi" testID="chip-status-filter" value={status} options={STATUS_OPTIONS}
                onChange={(value) => onFiltersChange({ ...filters, status: value as OrderStatus | "all" })} />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <OrderRow order={item} showCashier={showCashier} onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id: item.id } })} />
        )}
        ListEmptyComponent={!list.loading && !list.error ? <EmptyState icon="receipt" title="Belum ada transaksi" /> : undefined}
        ListFooterComponent={<PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />}
      />
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: 16 },
  balanceToggle: { position: "absolute", top: 0, right: 0 },
  historyHeader: { gap: 10, paddingBottom: 6 },
  okLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  split: { flexDirection: "row" },
  splitCell: { flex: 1, paddingVertical: 10, paddingHorizontal: 16, gap: 2 },
  splitDivider: { borderRightWidth: 1, borderRightColor: colors.borderSoft },
  pendingRow: {
    flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, minHeight: 48,
    paddingVertical: 8, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: colors.borderSoft,
  },
  pendingLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  pendingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.warning },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
