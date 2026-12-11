import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { rupiah, wibDay } from "@/lib/format";
import type { DailyRevenue } from "@/services/account";
import { colors, fonts, radius } from "@/theme";

const DAY = 24 * 60 * 60 * 1000;
const short = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt` : n >= 1000 ? `${Math.round(n / 1000)}rb` : String(n);

/** Last 7 WIB days, oldest first; missing days count as zero. */
export function lastSevenDays(daily: DailyRevenue[] | undefined, now = new Date()) {
  const byDate = new Map((daily ?? []).map((entry) => [entry.date, entry]));
  return Array.from({ length: 7 }, (_, index) => {
    const date = wibDay(new Date(now.getTime() - (6 - index) * DAY));
    const entry = byDate.get(date);
    return { date, total: entry?.total ?? 0, count: entry?.count ?? 0 };
  });
}

/** Grafik uang masuk 7 hari (ANL-05). Hanya pembayaran QRIS SUCCESS. */
export function RevenueChart({ daily, hide, error }: { daily?: DailyRevenue[]; hide?: boolean; error?: string }) {
  const days = lastSevenDays(daily);
  const max = Math.max(1, ...days.map((day) => day.total));
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const today = days[6].date;

  return (
    <View style={styles.card} accessibilityLabel={`Uang masuk 7 hari terakhir ${hide ? "disembunyikan" : rupiah(total)}`}>
      <View style={styles.head}>
        <AppText variant="h2">Uang masuk 7 hari</AppText>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{error || !daily ? "—" : hide ? "Rp••••••" : rupiah(total)}</AppText>
      </View>
      {error ? (
        <AppText variant="caption" color={colors.muted}>Grafik belum tersedia: {error}</AppText>
      ) : (
        <View style={styles.bars}>
          {days.map((day) => {
            const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "short", timeZone: "UTC" });
            return (
              <View key={day.date} style={styles.col} accessible accessibilityLabel={`${label}: ${hide ? "disembunyikan" : rupiah(day.total)}`}>
                <AppText style={styles.val} color={colors.muted} numberOfLines={1}>
                  {hide || !daily || !day.total ? "" : short(day.total)}
                </AppText>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.bar,
                      { height: `${Math.max(daily ? 4 : 0, (day.total / max) * 100)}%` },
                      day.date === today && { backgroundColor: colors.tealDark },
                    ]}
                  />
                </View>
                <AppText style={[styles.day, day.date === today && { fontFamily: fonts.bold, color: colors.ink }]}>{label}</AppText>
              </View>
            );
          })}
        </View>
      )}
      <AppText variant="caption" color={colors.muted}>Hanya pembayaran QRIS berhasil · hari WIB</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, padding: 14, gap: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bars: { flexDirection: "row", gap: 6, height: 132, alignItems: "flex-end" },
  col: { flex: 1, alignItems: "center", gap: 4, height: "100%" },
  val: { fontSize: 9.5, lineHeight: 12, fontFamily: fonts.semibold },
  track: { flex: 1, width: "70%", justifyContent: "flex-end" },
  bar: { width: "100%", backgroundColor: colors.teal, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  day: { fontSize: 11, lineHeight: 14, fontFamily: fonts.medium, color: colors.muted },
});
