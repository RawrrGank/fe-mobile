import { useState } from "react";
import { View } from "react-native";

import { AppText, BottomSheet, Button, ChipRow } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import type { DateRange } from "@/services/analytics";
import { cashiers as cashierService } from "@/services/cashiers";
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
  range: DateRange;
  outletId: string | null;
  onApply: (filter: OrderFilter) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<OrderFilter>(value);
  // Sheet dibuka lagi atau filter berubah dari luar: draf disamakan saat render, tanpa timer yang bisa menimpa ketukan.
  const [synced, setSynced] = useState({ visible, value });
  if (synced.visible !== visible || synced.value !== value) {
    setSynced({ visible, value });
    if (visible) setDraft(value);
  }
  const { value: cashierList = [] } = useApiQuery(["cashiers", "filter"], () => cashierService.list(), { enabled: visible });
  const { dateFrom, dateTo } = range;
  const { value: count } = useApiQuery(
    ["orders", "filter-count", dateFrom, dateTo, outletId, draft.status, draft.method, draft.cashierId],
    () => orders.list({ page: 1, dateFrom, dateTo, outletId: outletId ?? undefined, status: draft.status, method: draft.method, cashierId: draft.cashierId })
      .then((page) => page.meta.total),
    { enabled: visible },
  );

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
