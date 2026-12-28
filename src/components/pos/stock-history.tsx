import { useCallback } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, Button, PagedFooter } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { dateTime } from "@/lib/format";
import { pos, stockMoveLabel, type StockMove } from "@/services/pos";
import { colors, fonts } from "@/theme";

/** `actor` berisi ID pengguna, jadi hanya "SYSTEM" yang boleh diterjemahkan ke layar. */
const actorLabel = (move: StockMove) => move.actorName || (move.actor === "SYSTEM" ? "Sistem" : null);

export function StockHistory({ productId, outletId, version, onOpenOrder, onFailure }: {
  productId: string;
  outletId?: string;
  version: number;
  onOpenOrder?: (id: string) => void;
  onFailure?: (failure: unknown) => void;
}) {
  const load = useCallback(async (page: number) => {
    try {
      return await pos.stockHistory(productId, page, outletId);
    } catch (failure) {
      onFailure?.(failure);
      throw failure;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, outletId, version, onFailure]);
  const history = usePagedList(["stock-history", productId, outletId, version], load, (item: StockMove) => item.id);

  return (
    <View>
      {history.items.map((move) => (
        <View key={move.id} style={styles.row}>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="bodyStrong">{stockMoveLabel[move.type]}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {[dateTime(move.createdAt), actorLabel(move), move.outlet?.name ?? "-", move.orderId ? `Order ${move.orderId.slice(0, 8)}` : null].filter(Boolean).join(" · ")}
            </AppText>
            {move.orderId && onOpenOrder ? (
              <Button title="Lihat order" variant="link" size="sm" onPress={() => onOpenOrder(move.orderId!)} />
            ) : null}
            {move.note ? <AppText variant="caption">“{move.note}”</AppText> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <AppText style={{ fontFamily: fonts.bold }} color={move.stockAfter >= move.stockBefore ? colors.success : colors.danger}>
              {move.stockAfter >= move.stockBefore ? "+" : "−"}{Math.abs(move.quantity)}
            </AppText>
            <AppText variant="caption" color={colors.muted}>{move.stockBefore} → {move.stockAfter}</AppText>
          </View>
        </View>
      ))}
      {!history.loading && !history.error && !history.items.length ? (
        <AppText variant="caption" color={colors.muted} style={{ paddingVertical: 10 }}>Belum ada pergerakan stok.</AppText>
      ) : null}
      <PagedFooter loading={history.loading} error={history.error} hasNext={history.hasNext} onRetry={history.retry} onMore={history.loadMore} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
