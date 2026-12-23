import { router } from "expo-router";
import { useCallback } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { SectionBand } from "@/components/pos/sales/controls";
import { AppText, Icon, type IconName } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { rupiah } from "@/lib/format";
import type { SourceBreakdown } from "@/services/analytics";
import { pos, type LowStock } from "@/services/pos";
import { colors, fonts } from "@/theme";

export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View style={styles.titleRow}>
      <AppText style={styles.title} accessibilityRole="header">{children}</AppText>
      {right}
    </View>
  );
}

/** Sorotan row: icon, one sentence, a detail line, chevron. */
export type Insight = { key: string; icon: IconName; tone?: "danger" | "warning"; title: string; detail: string; onPress: () => void };

export function InsightList({ items }: { items: Insight[] }) {
  return (
    <View>
      {items.map((item) => {
        const tint = item.tone === "danger" ? colors.danger : item.tone === "warning" ? colors.warning : colors.tealDeep;
        return (
          <Pressable key={item.key} onPress={item.onPress} accessibilityRole="button" accessibilityLabel={`${item.title}. ${item.detail}`}
            style={({ pressed }) => [styles.insight, pressed && { backgroundColor: colors.surface }]} testID={`insight-${item.key}`}>
            <Icon name={item.icon} size={22} color={tint} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>{item.title}</AppText>
              <AppText variant="caption" color={colors.muted}>{item.detail}</AppText>
            </View>
            <Icon name="chev" size={18} color={colors.ink} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Low-stock line for Sorotan: "2 produk habis" first, else "3 produk hampir habis". */
export function stockInsight(low: LowStock[], showOutlet: boolean, outletId: string | null): Insight | null {
  if (!low.length) return null;
  const out = low.filter((item) => item.stockCurrent <= 0);
  const list = out.length ? out : low;
  const names = list.slice(0, 2).map((item) => `${item.name}${showOutlet && item.outlet?.name ? ` (${item.outlet.name})` : ""}`);
  const more = list.length > 2 ? `, +${list.length - 2} lainnya` : "";
  return {
    key: "stock",
    icon: "alert",
    tone: out.length ? "danger" : "warning",
    title: out.length ? `${out.length} produk habis` : `${low.length} produk hampir habis`,
    detail: names.join(", ") + more,
    onPress: () => openLowStock(outletId),
  };
}

export const openLowStock = (outletId: string | null) =>
  router.push({ pathname: "/pos/products", params: { filter: "low", lowScope: outletId ? undefined : "all" } });

/** Perlu perhatian (tab Penjualan): flat rows with a status dot, then "Tambah stok". */
export function AttentionRows({ low, showOutlet, outletId }: { low: LowStock[]; showOutlet: boolean; outletId: string | null }) {
  return (
    <View>
      {low.slice(0, 5).map((item) => {
        const out = item.stockCurrent <= 0;
        const tone = out ? colors.danger : colors.warning;
        const status = out ? "Habis" : `Sisa ${item.stockCurrent}`;
        return (
          <View key={`${item.productId}:${item.outlet?.id ?? ""}`} style={styles.attention} accessible
            accessibilityLabel={`${item.name}, ${status}${showOutlet && item.outlet?.name ? `, ${item.outlet.name}` : ""}`}>
            <View style={[styles.dot, { backgroundColor: tone }]} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} numberOfLines={1}>{item.name}</AppText>
              <AppText variant="caption" color={tone}>{[showOutlet ? item.outlet?.name : null, status].filter(Boolean).join(" · ")}</AppText>
            </View>
          </View>
        );
      })}
      <TextLink label={low.length > 5 ? `Lihat ${low.length} produk` : "Tambah stok"} onPress={() => openLowStock(outletId)} testID="link-low-stock" />
    </View>
  );
}

/** Perlu perhatian for the Penjualan tab: current low stock (not per period); nothing when all is fine. */
export function LowStockSection({ outletId, band }: { outletId: string | null; band?: boolean }) {
  const load = useCallback(() => pos.lowStock(outletId ?? undefined), [outletId]);
  const low = usePaymentRequest(load);
  if (!low.error && !low.value?.length) return null;
  return (
    <>
      {band ? <SectionBand /> : null}
      <View style={band ? { marginTop: 16 } : undefined}>
        <SectionTitle>Perlu perhatian</SectionTitle>
        {low.error ? (
          <>
            <AppText variant="small" color={colors.muted}>Stok gagal dimuat: {low.error}</AppText>
            <TextLink label="Coba lagi" onPress={low.retry} />
          </>
        ) : <AttentionRows low={low.value!} showOutlet={!outletId} outletId={outletId} />}
      </View>
    </>
  );
}

/** Teal text link with a chevron (template: secondary actions are teal links). */
export function TextLink({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.link} testID={testID}>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>{label}</AppText>
      <Icon name="chev" size={16} color={colors.tealDeep} />
    </Pressable>
  );
}

const SOURCES: { key: keyof SourceBreakdown; name: string; color: string }[] = [
  { key: "receivePayment", name: "Terima Pembayaran", color: colors.tealDeep },
  { key: "staticQris", name: "QRIS Statis", color: colors.teal },
  { key: "pos", name: "POS", color: colors.orange },
];

/** Sumber uang masuk: one stacked bar plus a legend row per source; sources with no money are left out. */
export function SourceBar({ data }: { data: SourceBreakdown }) {
  const total = SOURCES.reduce((sum, source) => sum + data[source.key].total, 0);
  const rows = SOURCES.filter((source) => data[source.key].total > 0);
  if (!total) return <AppText variant="small" color={colors.muted}>Belum ada uang masuk dari sumber mana pun.</AppText>;
  return (
    <View>
      <View style={styles.stack} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {rows.map((source) => (
          <View key={source.key} style={{ flex: data[source.key].total, backgroundColor: source.color }} />
        ))}
      </View>
      {rows.map((source) => {
        const value = data[source.key];
        const share = Math.round((value.total / total) * 100);
        return (
          <View key={source.key} style={styles.legendRow} accessible accessibilityLabel={`${source.name}, ${rupiah(value.total)}, ${share}%, ${value.count} transaksi`}>
            <View style={[styles.swatch, { backgroundColor: source.color }]} />
            <AppText style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 14 }} numberOfLines={1}>{source.name}</AppText>
            <AppText variant="caption" color={colors.muted}>{`${share}% · ${value.count} trx`}</AppText>
            <AppText style={styles.amount}>{rupiah(value.total)}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4, minHeight: 28 },
  title: { fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 22, flexShrink: 1 },
  insight: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  attention: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
  dot: { width: 8, height: 8, borderRadius: 4 },
  link: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 44, alignSelf: "flex-start" },
  stack: { flexDirection: "row", height: 12, gap: 2, borderRadius: 4, overflow: "hidden", marginTop: 6, marginBottom: 4 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderBottomWidth: 1, borderBottomColor: colors.divider },
  swatch: { width: 10, height: 10, borderRadius: 2 },
  amount: { fontFamily: fonts.bold, fontSize: 14, minWidth: 96, textAlign: "right", fontVariant: ["tabular-nums"] },
});
