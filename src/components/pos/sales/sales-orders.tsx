import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, EmptyState, PagedFooter } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { rangeLabel } from "@/lib/date-range";
import type { DateRange } from "@/services/analytics";
import { dateLong, rupiah, timeHM, wibDay } from "@/lib/format";
import { methodLabel, orderStatusLabel, orders, type OrderMethod, type OrderStatus, type OrderSummary } from "@/services/orders";
import { colors, fonts } from "@/theme";

import { ORDER_STATUS_COLOR } from "../order-row";

export type OrderFilter = { status?: OrderStatus; method?: OrderMethod; cashierId?: string; cashierName?: string };
type Row = { kind: "head"; key: string; label: string; sum: number } | { kind: "item"; key: string; order: OrderSummary };

/** Short status words for the row's right side. */
const SHORT_STATUS: Record<OrderStatus, string> = { ...orderStatusLabel, PENDING: "Menunggu" };

function dayLabel(day: string, today: string) {
  const yesterday = wibDay(new Date(Date.parse(`${today}T00:00:00+07:00`) - 24 * 60 * 60 * 1000));
  if (day === today) return "Hari ini";
  if (day === yesterday) return "Kemarin";
  return dateLong(`${day}T12:00:00+07:00`, "Asia/Jakarta");
}

/** Transaksi (Part 6 Arah B): orders grouped per WIB day with the day's paid subtotal. */
export function SalesOrders({ range, outletId, filter, activeCount, onReset }: {
  range: DateRange;
  outletId: string | null;
  filter: OrderFilter;
  activeCount: number;
  onReset: () => void;
}) {
  const [version, setVersion] = useState(0);
  const seen = useRef(false);
  // Refresh after coming back from an order (e.g. a refund changed it).
  useFocusEffect(useCallback(() => {
    if (seen.current) setVersion((n) => n + 1);
    seen.current = true;
  }, []));

  const load = useCallback(
    (page: number) => {
      const { dateFrom, dateTo } = range;
      return orders.list({
        page, dateFrom, dateTo, outletId: outletId ?? undefined,
        status: filter.status, method: filter.method,
        // TODO(BE): kontrak belum punya filter untuk order yang dibuat OWNER di mode Kasir.
        cashierId: filter.cashierId,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range, outletId, filter.status, filter.method, filter.cashierId, version],
  );
  const list = usePagedList(load, (item: OrderSummary) => item.id);
  const today = wibDay(new Date());

  const rows = useMemo<Row[]>(() => {
    const result: Row[] = [];
    let head: Extract<Row, { kind: "head" }> | undefined;
    for (const order of list.items) {
      const day = wibDay(new Date(order.createdAt));
      if (head?.key !== `head-${day}`) {
        head = { kind: "head", key: `head-${day}`, label: dayLabel(day, today), sum: 0 };
        result.push(head);
      }
      if (order.status === "PAID") head.sum += order.netTotal;
      result.push({ kind: "item", key: order.id, order });
    }
    return result;
  }, [list.items, today]);

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      refreshing={false}
      onRefresh={list.refresh}
      ListHeaderComponent={
        <View style={styles.meta}>
          <AppText variant="caption" color={colors.muted}>{`${rangeLabel(range)} · WIB`}</AppText>
          {list.total !== undefined ? <AppText variant="caption" color={colors.muted}>{`${list.total} order`}</AppText> : null}
        </View>
      }
      renderItem={({ item: row }) => row.kind === "head" ? (
        <View style={styles.head}>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 13 }}>{row.label}</AppText>
          <AppText variant="caption" color={colors.muted}>{`Lunas ${rupiah(row.sum)}`}</AppText>
        </View>
      ) : (
        <SalesOrderRow order={row.order} showOutlet={!outletId}
          onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id: row.order.id } })} />
      )}
      ListEmptyComponent={!list.loading && !list.error ? (
        <EmptyState
          icon="receipt"
          title={activeCount ? "Tidak ada order untuk filter ini" : "Belum ada transaksi"}
          subtitle={activeCount ? "Ubah atau reset filter." : "Coba rentang tanggal lain."}
          action={activeCount ? <Button title="Reset filter" variant="outline" onPress={onReset} /> : undefined}
        />
      ) : undefined}
      ListFooterComponent={<PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />}
    />
  );
}

/** Order row: amount as title, "jam · metode · kasir · outlet · #nomor", status dot + text. */
function SalesOrderRow({ order, showOutlet, onPress }: { order: OrderSummary; showOutlet: boolean; onPress: () => void }) {
  const muted = order.status === "CANCELLED" || order.status === "EXPIRED";
  const color = ORDER_STATUS_COLOR[order.status];
  const sub = [timeHM(order.createdAt), methodLabel[order.method], order.cashierName ?? "Pemilik",
    showOutlet ? order.outlet?.name : null, `#${order.orderNumber}`].filter(Boolean).join(" · ");
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={`${rupiah(order.netTotal)}, ${orderStatusLabel[order.status]}, ${sub}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={[{ fontFamily: fonts.bold, fontSize: 15 }, muted && { textDecorationLine: "line-through" }]}
          color={muted ? colors.disabledText : colors.ink}>{rupiah(order.netTotal)}</AppText>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>{sub}</AppText>
      </View>
      <AppText style={{ fontFamily: fonts.semibold, fontSize: 12 }} color={color}>{SHORT_STATUS[order.status]}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 2 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingTop: 14, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
