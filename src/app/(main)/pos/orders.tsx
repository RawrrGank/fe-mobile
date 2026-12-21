import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, View } from "react-native";

import { OutletFilter } from "@/components/outlets";
import { useOutletStore } from "@/store/outlet-store";
import { OrderRow } from "@/components/pos/order-row";
import { AppText, ChipRow, EmptyState, PagedFooter, Screen } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { RANGE_OPTIONS, rangeLabel, wibRange, type RangeKey } from "@/lib/date-range";
import { cashiers, type Cashier } from "@/services/cashiers";
import { orders, type OrderMethod, type OrderStatus, type OrderSummary } from "@/services/orders";
import { colors } from "@/theme";

/** Riwayat transaksi semua kasir (POS-07). Detail dan refund ada di layar order. */
export default function PosOrders() {
  const [range, setRange] = useState<RangeKey>("7d");
  const params = useLocalSearchParams<{ status?: string }>();
  const [status, setStatus] = useState<OrderStatus | "all">(params.status === "PENDING" ? "PENDING" : "all");
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const [method, setMethod] = useState<OrderMethod | "all">("all");
  const [cashierId, setCashierId] = useState("all");
  const [cashierList, setCashierList] = useState<Cashier[]>([]);
  const [version, setVersion] = useState(0);
  const seen = useRef(false);

  useEffect(() => {
    cashiers.list().then(setCashierList).catch(() => undefined);
  }, []);

  useFocusEffect(useCallback(() => {
    if (seen.current) setVersion((n) => n + 1);
    seen.current = true;
  }, []));

  const dates = wibRange(range);
  const load = useCallback(
    (page: number) => {
      const { dateFrom, dateTo } = wibRange(range);
      return orders.list({
        page, dateFrom, dateTo, outletId: outletId ?? undefined,
        status: status === "all" ? undefined : status,
        method: method === "all" ? undefined : method,
        // TODO(BE): kontrak belum punya filter untuk order yang dibuat OWNER di mode Kasir.
        cashierId: cashierId === "all" ? undefined : cashierId,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range, status, method, cashierId, version, outletId],
  );
  const list = usePagedList(load, (item: OrderSummary) => item.id);

  return (
    <Screen title="Transaksi POS" scroll={false} back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
      contentStyle={{ paddingBottom: 0, gap: 8 }}>
      <OutletFilter />
      <ChipRow value={range} onChange={setRange} options={RANGE_OPTIONS} />
      <ChipRow<OrderStatus | "all"> value={status} onChange={setStatus}
        options={[{ value: "all", label: "Semua status" }, { value: "PAID", label: "Lunas" }, { value: "PENDING", label: "Menunggu" },
          { value: "REFUNDED", label: "Direfund" }, { value: "CANCELLED", label: "Dibatalkan" }, { value: "EXPIRED", label: "Kedaluwarsa" }]} />
      <ChipRow<OrderMethod | "all"> value={method} onChange={setMethod}
        options={[{ value: "all", label: "Semua metode" }, { value: "CASH", label: "Tunai" }, { value: "QRIS", label: "QRIS" }]} />
      {cashierList.length ? (
        <ChipRow value={cashierId} onChange={setCashierId}
          options={[{ value: "all", label: "Semua kasir" }, ...cashierList.map((item) => ({ value: item.id, label: item.name }))]} />
      ) : null}
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText variant="caption" color={colors.muted}>{rangeLabel(dates)} · WIB</AppText>
        {list.total !== undefined ? <AppText variant="caption" color={colors.muted}>{list.total} order</AppText> : null}
      </View>
      <FlatList
        data={list.items}
        keyExtractor={(item) => item.id}
        refreshing={false}
        onRefresh={list.refresh}
        renderItem={({ item }) => (
          <OrderRow order={item} showCashier onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id: item.id } })} />
        )}
        ListEmptyComponent={!list.loading && !list.error ? <EmptyState icon="receipt" title="Tidak ada transaksi" subtitle="Ubah filter tanggal atau status." /> : undefined}
        ListFooterComponent={<PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />}
      />
    </Screen>
  );
}
