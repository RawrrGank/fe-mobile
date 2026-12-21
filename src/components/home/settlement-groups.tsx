import { Pressable, StyleSheet, View } from "react-native";

import type { Settlement } from "@/types";
import { AppText, EmptyState } from "@/components/ui";
import { dateLong, rupiah, timeWib } from "@/lib/format";
import { colors, fonts } from "@/theme";

const timeLabel = (iso: string) => timeWib(iso).replace(":", ".");

export function SettlementGroups({ items, onPress }: { items: Settlement[]; onPress: (item: Settlement) => void }) {
  if (!items.length) return <EmptyState title="Belum ada settlement" />;

  const today = dateLong(new Date(), "Asia/Jakarta");
  const groups = new Map<string, Settlement[]>();
  for (const item of items) {
    const date = dateLong(item.periodEnd, "Asia/Jakarta");
    const group = groups.get(date);
    if (group) group.push(item);
    else groups.set(date, [item]);
  }

  return (
    <View style={styles.groups}>
      {[...groups].map(([date, list]) => (
        <View key={date}>
          <AppText variant="h2">Settlement {date === today ? "hari ini" : date}</AppText>
          {list.map((item) => (
            <Pressable
              key={item.id}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => onPress(item)}
              accessibilityRole="button"
              accessibilityHint="Buka detail settlement"
            >
              <View style={styles.description}>
                <AppText style={styles.title}>Settlement {timeLabel(item.periodEnd)} WIB</AppText>
                <AppText variant="caption" color={colors.muted}>
                  Transaksi {timeLabel(item.periodStart)}–{timeLabel(item.periodEnd)}
                </AppText>
                <AppText variant="caption" color={colors.muted}>{item.outlet?.name ?? "Outlet tidak diketahui"}</AppText>
              </View>
              <View style={styles.result}>
                <AppText style={styles.amount}>{rupiah(item.netAmount)}</AppText>
                <AppText variant="caption" style={styles.status} color={item.status === "SUCCESS" ? colors.success : colors.danger}>
                  {item.status === "SUCCESS" ? "Berhasil" : "Gagal"}
                </AppText>
              </View>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 16 },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  pressed: { backgroundColor: colors.surface },
  description: { flex: 1, gap: 2 },
  result: { flexShrink: 1, maxWidth: "48%", gap: 2 },
  title: { fontFamily: fonts.semibold },
  amount: { fontFamily: fonts.bold, textAlign: "right" },
  status: { fontFamily: fonts.semibold, textAlign: "right" },
});
