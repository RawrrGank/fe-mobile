import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Icon } from "../molecules/icon";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Pick a date range by tapping two days in a month grid: the first tap sets the start, the second the end
 * (a tap before the start restarts the range). No keyboard, so nothing hides the sheet on phones or iPad.
 * Dates are YYYY-MM-DD; days outside `min`–`max` are disabled.
 */
export function RangeCalendar({ value, min, max, onChange }: {
  /** `dateTo` may be empty while only the start is chosen */
  value: { dateFrom: string; dateTo: string | null } | null;
  min: string;
  max: string;
  onChange: (value: { dateFrom: string; dateTo: string | null }) => void;
}) {
  const anchor = value?.dateTo ?? value?.dateFrom ?? max;
  const [month, setMonth] = useState(() => anchor.slice(0, 7));
  const [year, mon] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, mon - 1, 1));
  const length = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, index) => `${month}-${pad(index + 1)}`),
  ];
  while (cells.length % 7) cells.push(null);
  const step = (by: number) => {
    const next = new Date(Date.UTC(year, mon - 1 + by, 1)).toISOString().slice(0, 7);
    setMonth(next);
  };
  const canPrev = `${month}-01` > min;
  const canNext = `${month}-${pad(length)}` < max;

  function pick(date: string) {
    if (!value || value.dateTo || date < value.dateFrom) onChange({ dateFrom: date, dateTo: null });
    else onChange({ dateFrom: value.dateFrom, dateTo: date });
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Pressable onPress={() => step(-1)} disabled={!canPrev} style={[styles.nav, !canPrev && styles.off]}
          accessibilityRole="button" accessibilityLabel="Bulan sebelumnya" accessibilityState={{ disabled: !canPrev }} testID="cal-prev">
          <Icon name="back" size={20} color={colors.ink} />
        </Pressable>
        <AppText variant="bodyStrong" style={{ flex: 1, textAlign: "center", fontFamily: fonts.bold }} accessibilityLiveRegion="polite">
          {MONTHS[mon - 1]} {year}
        </AppText>
        <Pressable onPress={() => step(1)} disabled={!canNext} style={[styles.nav, !canNext && styles.off]}
          accessibilityRole="button" accessibilityLabel="Bulan berikutnya" accessibilityState={{ disabled: !canNext }} testID="cal-next">
          <Icon name="chev" size={20} color={colors.ink} />
        </Pressable>
      </View>
      <View style={styles.row}>
        {WEEKDAYS.map((day) => <AppText key={day} variant="caption" color={colors.muted} style={styles.weekday}>{day}</AppText>)}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, week) => (
        <View key={week} style={styles.row}>
          {cells.slice(week * 7, week * 7 + 7).map((date, index) => {
            if (!date) return <View key={`e${index}`} style={styles.cell} />;
            const disabled = date < min || date > max;
            const start = date === value?.dateFrom;
            const end = date === value?.dateTo;
            const inside = !!value?.dateTo && date > value.dateFrom && date < value.dateTo;
            const edge = start || end;
            const span = !!value?.dateTo && value.dateTo !== value.dateFrom;
            return (
              <Pressable key={date} onPress={() => pick(date)} disabled={disabled} style={styles.cell}
                accessibilityRole="button" accessibilityState={{ disabled, selected: edge || inside }}
                accessibilityLabel={`${Number(date.slice(8))} ${MONTHS[mon - 1]} ${year}${start ? ", awal" : ""}${end ? ", akhir" : ""}`}
                testID={`cal-${date}`}>
                {/* the band joining start and end runs behind the day circles */}
                {inside || (span && (start || end)) ? (
                  <View style={[styles.band, start && { left: "50%" }, end && { right: "50%" }]} />
                ) : null}
                {/* Android can drop the radius when the fill is added to a mounted view; the key remounts it. */}
                <View key={edge ? "edge" : "plain"} style={[styles.day, edge && styles.dayOn]}>
                  <AppText style={[styles.dayText, edge && { color: colors.white, fontFamily: fonts.bold }, disabled && { color: colors.disabledText }]}>
                    {Number(date.slice(8))}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Wide sheets (tablet) keep day cells near phone size.
  wrap: { width: "100%", maxWidth: 420, alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "center", paddingBottom: 4 },
  nav: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.md },
  off: { opacity: 0.3 },
  row: { flexDirection: "row" },
  weekday: { flex: 1, textAlign: "center", paddingVertical: 6 },
  cell: { flex: 1, height: 42, alignItems: "center", justifyContent: "center" },
  band: { position: "absolute", left: 0, right: 0, top: 3, bottom: 3, backgroundColor: colors.tealSoft },
  day: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: colors.tealDeep },
  dayText: { fontSize: 14, fontFamily: fonts.medium, color: colors.ink },
});
