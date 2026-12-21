import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Screen, Segmented } from "@/components/ui";
import type { RangeKey } from "@/lib/date-range";
import { orderStatusLabel, methodLabel } from "@/services/orders";
import { useOutletStore } from "@/store/outlet-store";

import { ActiveChips, ControlRow, FilterButton, OutletChip, RangeChip } from "./controls";
import { FilterSheet } from "./filter-sheet";
import { SalesOrders, type OrderFilter } from "./sales-orders";
import { SalesSummary } from "./sales-summary";

export type SalesSegment = "summary" | "orders";

/**
 * Penjualan (POS-07/08/11/12), Part 6 Arah B: one screen with Ringkasan | Transaksi.
 * Outlet and range are shared by both segments; Transaksi adds a Filter sheet.
 */
export function SalesScreen({ initialSegment, initialFilter }: { initialSegment: SalesSegment; initialFilter?: OrderFilter }) {
  const [segment, setSegment] = useState<SalesSegment>(initialSegment);
  const [range, setRange] = useState<RangeKey>("today");
  const [filter, setFilter] = useState<OrderFilter>(initialFilter ?? {});
  const [filterOpen, setFilterOpen] = useState(false);
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const selectOutlet = useOutletStore((state) => state.select);

  const chips = [
    filter.status ? { key: "status", label: orderStatusLabel[filter.status], remove: () => setFilter((f) => ({ ...f, status: undefined })) } : null,
    filter.method ? { key: "method", label: methodLabel[filter.method], remove: () => setFilter((f) => ({ ...f, method: undefined })) } : null,
    filter.cashierId ? { key: "cashier", label: filter.cashierName ?? "Kasir", remove: () => setFilter((f) => ({ ...f, cashierId: undefined, cashierName: undefined })) } : null,
  ].filter((chip): chip is NonNullable<typeof chip> => !!chip);

  return (
    <Screen title="Penjualan" scroll={false} back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
      contentStyle={{ paddingBottom: 0, gap: 8 }}>
      <Segmented
        label="Tampilan penjualan"
        value={segment}
        onChange={setSegment}
        options={[
          { value: "summary", label: "Ringkasan", testID: "tab-sales-summary" },
          { value: "orders", label: "Transaksi", testID: "tab-sales-orders" },
        ]}
      />
      <ControlRow>
        <OutletChip />
        <RangeChip value={range} onChange={setRange} />
        {segment === "orders" ? <FilterButton count={chips.length} onPress={() => setFilterOpen(true)} /> : null}
      </ControlRow>
      {segment === "orders" ? <ActiveChips chips={chips} onReset={() => setFilter({})} /> : null}

      <View style={{ flex: 1 }}>
        {segment === "summary" ? (
          <ScrollView style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
            <SalesSummary
              range={range}
              outletId={outletId}
              onOpenOrders={(next) => { setFilter(next); setSegment("orders"); }}
              onPickOutlet={(id) => { selectOutlet(id); setFilter({}); setSegment("orders"); }}
            />
          </ScrollView>
        ) : (
          <SalesOrders range={range} outletId={outletId} filter={filter} activeCount={chips.length} onReset={() => setFilter({})} />
        )}
      </View>
      <FilterSheet
        visible={filterOpen}
        value={filter}
        range={range}
        outletId={outletId}
        onApply={(next) => { setFilter(next); setFilterOpen(false); }}
        onClose={() => setFilterOpen(false)}
      />
    </Screen>
  );
}
