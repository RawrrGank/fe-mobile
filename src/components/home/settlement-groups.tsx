import { Pressable, StyleSheet, View } from "react-native";

import type { Settlement } from "@/types";
import { AppText, EmptyState, Icon } from "@/components/ui";
import { dateLong, rupiah, timeWib } from "@/lib/format";
import { colors, fonts } from "@/theme";

/** Prototype `setGroups`: settlements grouped by transaction date. */
export function SettlementGroups({ items, onPress }: { items: Settlement[]; onPress?: (s: Settlement) => void }) {
  if (!items.length) return <EmptyState title="Belum ada settlement" />;

  const groups = new Map<string, Settlement[]>();
  for (const s of items) {
    const key = dateLong(s.periodEnd, "Asia/Jakarta");
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }

  return (
    <View>
      {[...groups].map(([date, list]) => (
        <View key={date}>
          <AppText style={styles.h3}>Transaksi {date}</AppText>
          {list.map((s) => (
            <Pressable key={s.id} style={styles.item} onPress={() => onPress?.(s)} accessibilityRole="button">
              <View style={styles.period}>
                <AppText style={styles.muted13}>
                  Jam transaksi: {timeWib(s.periodStart)} – {timeWib(s.periodEnd)}
                </AppText>
                <Icon name="chev" size={18} color={colors.muted} />
              </View>
              <View style={styles.row}>
                <View style={styles.icon}>
                  <Icon name="qr" size={20} color={colors.subtle} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontFamily: fonts.semibold, fontSize: 15 }}>{s.outlet?.name ?? "—"}</AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {s.transactionCount} transaksi
                  </AppText>
                </View>
                <View style={{ alignItems: "flex-end", gap: 4 }}>
                  <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }} color={s.status === "SUCCESS" ? colors.success : colors.danger}>
                    {s.status === "SUCCESS" ? "Berhasil" : "Gagal"}
                  </AppText>
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 16 }}>{rupiah(s.netAmount)}</AppText>
                </View>
              </View>
              <View style={[styles.kv, styles.kvFirst]}>
                <AppText style={styles.muted13}>Tanggal settlement</AppText>
                <AppText style={styles.muted13}>{dateLong(s.createdAt, "Asia/Jakarta")}</AppText>
              </View>
              <View style={styles.kv}><AppText style={styles.muted13}>Bruto</AppText><AppText>{rupiah(s.grossAmount)}</AppText></View>
              <View style={styles.kv}><AppText style={styles.muted13}>MDR</AppText><AppText>{rupiah(s.mdrAmount)}</AppText></View>
              <View style={styles.kv}><AppText style={styles.muted13}>Rekening</AppText><AppText>{s.accountNumberMasked ?? "—"}</AppText></View>
              <View style={styles.kv}>
                <AppText style={styles.muted13}>Waktu</AppText>
                <AppText style={styles.muted13}>{timeWib(s.createdAt)} WIB</AppText>
              </View>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  h3: {
    fontFamily: fonts.bold,
    fontSize: 15,
    paddingTop: 4,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.divider },
  period: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 10 },
  row: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  icon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  kv: { flexDirection: "row", justifyContent: "space-between", marginLeft: 58, paddingTop: 4 },
  kvFirst: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, borderStyle: "dashed" },
  muted13: { fontSize: 13, lineHeight: 18, color: colors.muted },
});
