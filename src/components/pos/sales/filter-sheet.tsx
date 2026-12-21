import { useEffect, useState } from "react";
import { View } from "react-native";

import { AppText, BottomSheet, Button, ChipRow } from "@/components/ui";
import { wibRange, type RangeKey } from "@/lib/date-range";
import { cashiers as cashierService, type Cashier } from "@/services/cashiers";
import { orders, type OrderMethod, type OrderStatus } from "@/services/orders";
import { colors } from "@/theme";

import type { OrderFilter } from "./sales-orders";

const STATUS = [{ value: "all", label: "Semua" }, { value: "PAID", label: "Lunas" }, { value: "PENDING", label: "Menunggu" },
  { value: "REFUNDED", label: "Direfund" }, { value: "CANCELLED", label: "Dibatalkan" }, { value: "EXPIRED", label: "Kedaluwarsa" }] as const;
const METHOD = [{ value: "all", label: "Semua" }, { value: "CASH", label: "Tunai" }, { value: "QRIS", label: "QRIS" }] as const;

/** Sheet "Filter transaksi": status, metode, kasir; Reset + "Tampilkan N order" counted live from the API total. */
export function FilterSheet({ visible, value, range, outletId, onApply, onClose }: {
  visible: boolean;
  value: OrderFilter;
  range: RangeKey;
  outletId: string | null;
  onApply: (filter: OrderFilter) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<OrderFilter>(value);
  const [cashierList, setCashierList] = useState<Cashier[]>([]);
  const [count, setCount] = useState<number>();

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setDraft(value), 0);
    cashierService.list().then(setCashierList).catch(() => undefined);
    return () => clearTimeout(timer);
  }, [visible, value]);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    const timer = setTimeout(() => {
      setCount(undefined);
      const { dateFrom, dateTo } = wibRange(range);
      orders.list({ page: 1, dateFrom, dateTo, outletId: outletId ?? undefined, status: draft.status, method: draft.method, cashierId: draft.cashierId })
        .then((page) => { if (alive) setCount(page.meta.total); })
        .catch(() => undefined);
    }, 250);
    return () => { alive = false; clearTimeout(timer); };
  }, [visible, draft.status, draft.method, draft.cashierId, range, outletId]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Filter transaksi">
      <View style={{ gap: 6 }}>
        <AppText variant="caption" color={colors.muted}>Status</AppText>
        <ChipRow wrap value={draft.status ?? "all"} options={[...STATUS]}
          onChange={(status) => setDraft((d) => ({ ...d, status: status === "all" ? undefined : status as OrderStatus }))} />
      </View>
      <View style={{ gap: 6 }}>
        <AppText variant="caption" color={colors.muted}>Metode</AppText>
        <ChipRow wrap value={draft.method ?? "all"} options={[...METHOD]}
          onChange={(method) => setDraft((d) => ({ ...d, method: method === "all" ? undefined : method as OrderMethod }))} />
      </View>
      {cashierList.length ? (
        <View style={{ gap: 6 }}>
          <AppText variant="caption" color={colors.muted}>Kasir</AppText>
          <ChipRow wrap value={draft.cashierId ?? "all"}
            options={[{ value: "all", label: "Semua" }, ...cashierList.map((item) => ({ value: item.id, label: item.name }))]}
            onChange={(id) => setDraft((d) => ({ ...d, cashierId: id === "all" ? undefined : id,
              cashierName: id === "all" ? undefined : cashierList.find((item) => item.id === id)?.name }))} />
        </View>
      ) : null}
      <Button title={count === undefined ? "Tampilkan order" : `Tampilkan ${count} order`} onPress={() => onApply(draft)} testID="btn-filter-apply" />
      <Button title="Reset" variant="outline" onPress={() => setDraft({})} />
    </BottomSheet>
  );
}
