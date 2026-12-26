import { Pressable, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { AppText, Button, Icon } from "@/components/ui";
import { wibDay } from "@/lib/format";
import type { DailyRevenue } from "@/services/account";
import { colors, fonts, radius } from "@/theme";

const DAY = 24 * 60 * 60 * 1000;
const short = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt` : n >= 1000 ? `${Math.round(n / 1000)}rb` : String(n);

/** Last 7 WIB days, oldest first; missing days count as zero. */
function lastSevenDays(daily: DailyRevenue[] | undefined, now = new Date()) {
  const byDate = new Map((daily ?? []).map((entry) => [entry.date, entry]));
  return Array.from({ length: 7 }, (_, index) => {
    const date = wibDay(new Date(now.getTime() - (6 - index) * DAY));
    const entry = byDate.get(date);
    return { date, total: entry?.total ?? 0, count: entry?.count ?? 0 };
  });
}

/** Grafik uang masuk 7 hari (ANL-05). Hanya pembayaran QRIS SUCCESS. */
export function RevenueChart({ daily, hide, error, picked, onPick, onRetry, onOpenReports }: {
  daily?: DailyRevenue[];
  hide?: boolean;
  error?: string;
  /** indeks batang yang diketuk; nilai hanya tampil untuk hari ini dan batang ini */
  picked?: number | null;
  onPick?: (index: number | null) => void;
  onRetry?: () => void;
  /** "Lihat laporan" link to the Laporan page */
  onOpenReports?: () => void;
}) {
  const money = useMoney();
  const days = lastSevenDays(daily);
  const max = Math.max(1, ...days.map((day) => day.total));
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const today = days[6].date;

  return (
    <View style={styles.card} accessibilityLabel={`Uang masuk 7 hari terakhir ${hide ? "disembunyikan" : money(total)}`}>
      <View style={styles.head}>
        <AppText variant="h2">Uang masuk 7 hari</AppText>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.tealDeep}>{error || !daily ? "—" : hide ? "Rp••••••" : money(total)}</AppText>
      </View>
      {error ? (
        <View style={{ gap: 6 }}>
          <AppText variant="caption" color={colors.muted}>Grafik belum tersedia: {error}</AppText>
          {onRetry ? <Button title="Coba lagi" variant="outline" size="sm" onPress={onRetry} /> : null}
        </View>
      ) : (
        <View style={styles.bars}>
          {days.map((day, index) => {
            const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "short", timeZone: "UTC" });
            return (
              <Pressable key={day.date} style={styles.col} accessibilityRole="button" accessibilityLabel={`${label}${day.date === today ? ", hari ini" : ""}: ${hide ? "disembunyikan" : money(day.total)}`}
                onPress={() => onPick?.(picked === index ? null : index)}>
                <AppText style={styles.val} color={colors.ink} numberOfLines={1}>
                  {hide || !daily || !day.total || (day.date !== today && picked !== index) ? "" : short(day.total)}
                </AppText>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.bar,
                      { height: `${Math.max(daily ? 4 : 0, (day.total / max) * 100)}%` },
                      day.date === today && { backgroundColor: colors.tealDark },
                      picked === index && { borderWidth: 2, borderColor: colors.ink },
                    ]}
                  />
                </View>
                <AppText style={[styles.day, day.date === today && { fontFamily: fonts.bold, color: colors.ink }]}>{label}</AppText>
              </Pressable>
            );
          })}
        </View>
      )}
      <AppText variant="caption" color={colors.muted}>Hanya pembayaran QRIS berhasil · hari WIB</AppText>
      {onOpenReports ? (
        <Pressable onPress={onOpenReports} hitSlop={8} style={styles.more} accessibilityRole="button" testID="link-reports">
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Lihat laporan</AppText>
          <Icon name="chev" size={16} color={colors.tealDeep} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, padding: 14, gap: 10 },
  head: { gap: 2 },
  bars: { flexDirection: "row", gap: 6, height: 132, alignItems: "flex-end" },
  col: { flex: 1, alignItems: "center", gap: 4, height: "100%" },
  val: { fontSize: 11, lineHeight: 14, fontFamily: fonts.bold },
  track: { flex: 1, width: "70%", justifyContent: "flex-end" },
  bar: { width: "100%", backgroundColor: colors.teal, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  more: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 2, alignSelf: "flex-start" },
  day: { fontSize: 11, lineHeight: 14, fontFamily: fonts.medium, color: colors.muted },
});
