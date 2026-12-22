import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Icon } from "@/components/ui";
import { rupiah } from "@/lib/format";
import type { DailyRevenue } from "@/services/account";
import { colors, fonts, radius } from "@/theme";

import { dayLong, dayMonth, dayShort } from "./period";

type Day = { date: string; total: number; count: number };

/**
 * Uang masuk per hari. One bar per date of the range; the picked day (default: the best day)
 * is dark and its value shows above the chart, so no bar needs a number on it.
 */
export function DailyChart({ daily, picked, onPick }: {
  daily: DailyRevenue[];
  picked: string | null;
  onPick: (date: string) => void;
}) {
  const days: Day[] = daily.filter((day) => day.date).map((day) => ({ date: day.date!, total: day.total ?? 0, count: day.count ?? 0 }));
  if (!days.length) return null;
  const max = Math.max(1, ...days.map((day) => day.total));
  // Up to 7 days: weekday under every bar. Longer: about 6 date labels, with the month once it spans months.
  const week = days.length <= 7;
  const every = days.length <= 31 ? 5 : Math.ceil(days.length / 6);
  const spansMonths = days[0].date.slice(0, 7) !== days[days.length - 1].date.slice(0, 7);
  const best = days.reduce((top, day) => (day.total > top.total ? day : top), days[0]);
  const selected = days.find((day) => day.date === picked) ?? best;
  const index = days.indexOf(selected);
  const step = (by: number) => {
    const next = days[index + by];
    if (next) onPick(next.date);
  };

  return (
    <View>
      <AppText variant="h2" accessibilityRole="header">Uang masuk per hari</AppText>
      <View style={styles.head}>
        <View style={{ flex: 1, minWidth: 0 }} accessibilityLiveRegion="polite">
          <AppText variant="small" color={colors.muted}>
            {picked ? "" : "Terlaris: "}{dayLong(selected.date)}, {selected.count} transaksi
          </AppText>
          <AppText style={styles.value}>{rupiah(selected.total)}</AppText>
        </View>
        <StepButton icon="back" label="Hari sebelumnya" disabled={index <= 0} onPress={() => step(-1)} />
        <StepButton icon="chev" label="Hari berikutnya" disabled={index >= days.length - 1} onPress={() => step(1)} />
      </View>
      <View style={styles.bars}>
        {days.map((day) => {
          const on = day === selected;
          return (
            <Pressable key={day.date} style={styles.col} onPress={() => onPick(day.date)} accessibilityRole="button"
              accessibilityState={{ selected: on }} accessibilityLabel={`${dayLong(day.date)}, ${rupiah(day.total)}, ${day.count} transaksi`}>
              <View style={styles.track}>
                <View style={[styles.bar, { width: week ? 24 : days.length > 62 ? "100%" : "70%", height: `${(day.total / max) * 100}%` },
                  day.total > 0 && { minHeight: 3 }, { backgroundColor: on ? colors.tealDeep : colors.chartSoft }]} />
              </View>
            </Pressable>
          );
        })}
      </View>
      {/* Axis labels sit in their own row: a thin bar's column is narrower than its label. */}
      <View style={styles.axis} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {days.map((day, position) => {
          const on = day === selected;
          if (week) {
            return <AppText key={day.date} numberOfLines={1} style={[styles.weekLabel, on && { fontFamily: fonts.extrabold }]}>{dayShort(day.date)}</AppText>;
          }
          if (position % every !== 0) return null;
          const centre = ((position + 0.5) / days.length) * 100;
          return (
            <AppText key={day.date} numberOfLines={1} style={[styles.label, { left: `${centre}%` }, position === 0 && styles.labelFirst]}>
              {spansMonths ? dayMonth(day.date) : String(Number(day.date.slice(8)))}
            </AppText>
          );
        })}
      </View>
    </View>
  );
}

function StepButton({ icon, label, disabled, onPress }: { icon: "back" | "chev"; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      style={[styles.step, disabled && { opacity: 0.4 }]}>
      <Icon name={icon} size={20} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  value: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  step: { width: 44, height: 44, borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  bars: { flexDirection: "row", height: 130, marginTop: 10 },
  col: { flex: 1, minWidth: 0, alignItems: "center" },
  track: { flex: 1, width: "100%", alignItems: "center", justifyContent: "flex-end" },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { flexDirection: "row", height: 26, borderTopWidth: 1, borderTopColor: colors.border },
  weekLabel: { flex: 1, textAlign: "center", paddingTop: 6, fontSize: 12, lineHeight: 18, fontFamily: fonts.medium, color: colors.ink },
  label: { position: "absolute", top: 6, width: 56, marginLeft: -28, textAlign: "center", fontSize: 12, lineHeight: 18, fontFamily: fonts.medium, color: colors.ink },
  // The first label starts at the left edge instead of hanging past it.
  labelFirst: { left: 0, marginLeft: 0, textAlign: "left" },
});
