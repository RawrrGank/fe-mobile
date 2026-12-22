import { router } from "expo-router";
import { useCallback } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Icon } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { pos } from "@/services/pos";
import { colors, fonts, radius } from "@/theme";

import { Section } from "./summary-tab";

/** Produk yang stoknya menipis saat ini (bukan per periode), dengan pintasan ke daftar stok menipis. */
export function LowStockCard({ outletId }: { outletId: string | null }) {
  const load = useCallback(() => pos.lowStock(outletId ?? undefined), [outletId]);
  const low = usePaymentRequest(load);

  return (
    <Section error={low.error} loading={!low.value} retry={low.retry} title="Stok menipis">
      {low.value?.length ? (
        <View style={styles.card}>
          <View style={styles.head}>
            <Icon name="alert" size={20} color={colors.warning} />
            <AppText variant="h2" style={{ flex: 1 }} color={colors.warningInk}>{low.value.length} produk hampir habis saat ini</AppText>
          </View>
          {low.value.slice(0, 5).map((item) => (
            <View key={`${item.productId}:${item.outlet?.id ?? ""}`} style={styles.row}>
              <AppText color={colors.warningInk} style={{ flex: 1 }} numberOfLines={1}>
                {item.name}{!outletId && item.outlet?.name ? ` · ${item.outlet.name}` : ""}
              </AppText>
              <AppText color={colors.warningInk} style={{ fontFamily: fonts.bold }}>{item.stockCurrent <= 0 ? "Habis" : `Sisa ${item.stockCurrent}`}</AppText>
            </View>
          ))}
          <Pressable style={styles.link} accessibilityRole="button" testID="link-low-stock"
            onPress={() => router.push({ pathname: "/pos/products", params: { filter: "low", lowScope: outletId ? undefined : "all" } })}>
            <AppText style={{ fontFamily: fonts.bold }} color={colors.warningInk}>Tambah stok</AppText>
            <Icon name="chev" size={16} color={colors.warningInk} />
          </Pressable>
        </View>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 20, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 6, borderRadius: radius.lg, backgroundColor: colors.warningBg },
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingTop: 6 },
  link: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
});
