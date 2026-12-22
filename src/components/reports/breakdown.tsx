import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import type { BusyHours } from "@/services/analytics";
import { colors, fonts } from "@/theme";

export type BarRow = { key: string; name: string; value: string; detail: string; share: number };

/** Horizontal bars with name and value on top and a caption below (Sumber uang masuk, Produk terlaris). */
export function BarList({ title, rows }: { title: string; rows: BarRow[] }) {
  return (
    <View style={{ gap: 16 }}>
      <AppText variant="h2" accessibilityRole="header">{title}</AppText>
      {rows.map((row) => (
        <View key={row.key} accessible accessibilityLabel={`${row.name}, ${row.value}, ${row.detail}`}>
          <View style={styles.rowHead}>
            <AppText variant="bodyStrong" style={{ flexShrink: 1 }}>{row.name}</AppText>
            <AppText style={styles.amount}>{row.value}</AppText>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.max(0, Math.min(1, row.share)) * 100}%` }]} />
          </View>
          <AppText variant="caption" color={colors.muted}>{row.detail}</AppText>
        </View>
      ))}
    </View>
  );
}

const pad = (hour: number) => `${String(hour).padStart(2, "0")}.00`;

/** The 3 consecutive hours with the most transactions. */
function busiest(counts: number[]) {
  let start = 0;
  let best = -1;
  for (let hour = 0; hour + 2 < counts.length; hour += 1) {
    const sum = counts[hour] + counts[hour + 1] + counts[hour + 2];
    if (sum > best) {
      best = sum;
      start = hour;
    }
  }
  return { start, sum: best };
}

/** Jam ramai (ANL-02): bars for 07.00–20.00, widened when transactions fall outside it. */
export function HoursChart({ data }: { data: BusyHours }) {
  const [picked, setPicked] = useState<number | null>(null);
  const counts = Array.from({ length: 24 }, (_, hour) => data.hours.find((item) => item.hour === hour)?.count ?? 0);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const used = counts.flatMap((count, hour) => (count ? [hour] : []));
  const first = Math.min(7, ...used);
  const last = Math.max(20, ...used);
  const window = busiest(counts);
  const max = Math.max(1, ...counts);
  const shown = counts.slice(first, last + 1);

  return (
    <View>
      <AppText variant="h2" accessibilityRole="header">Paling ramai pukul {pad(window.start)}–{pad(window.start + 3)}</AppText>
      <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite">
        {picked === null ? `${window.sum} dari ${total} transaksi` : `Pukul ${pad(picked)}–${pad(picked + 1)}, ${counts[picked]} transaksi`}
      </AppText>
      <View style={styles.hours}>
        {shown.map((count, offset) => {
          const hour = first + offset;
          const on = picked === null ? hour >= window.start && hour < window.start + 3 : hour === picked;
          return (
            <Pressable key={hour} style={styles.col} onPress={() => setPicked(picked === hour ? null : hour)} accessibilityRole="button"
              accessibilityState={{ selected: picked === hour }} accessibilityLabel={`${pad(hour)} sampai ${pad(hour + 1)}, ${count} transaksi`}>
              <View style={styles.hourTrack}>
                <View style={[styles.hourBar, { height: `${(count / max) * 100}%` }, count > 0 && { minHeight: 3 },
                  { backgroundColor: on ? colors.tealDeep : colors.chartSoft }]} />
              </View>
              <AppText numberOfLines={1} style={styles.label}>{offset % 3 === 0 ? String(hour).padStart(2, "0") : ""}</AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText variant="caption" color={colors.muted}>Jam WIB · hanya pembayaran QRIS berhasil</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  rowHead: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  amount: { fontFamily: fonts.bold, fontSize: 14, fontVariant: ["tabular-nums"] },
  track: { height: 10, marginTop: 6, marginBottom: 4, backgroundColor: colors.divider, borderRadius: 4, overflow: "hidden" },
  fill: { height: 10, backgroundColor: colors.tealDark, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  hours: { flexDirection: "row", height: 140, marginTop: 12, marginBottom: 6 },
  col: { flex: 1, minWidth: 0, alignItems: "center" },
  hourTrack: { flex: 1, width: "100%", alignItems: "center", justifyContent: "flex-end" },
  hourBar: { width: "70%", maxWidth: 16, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  label: { alignSelf: "stretch", textAlign: "center", borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6, fontSize: 12, lineHeight: 18, fontFamily: fonts.medium, color: colors.ink },
});
