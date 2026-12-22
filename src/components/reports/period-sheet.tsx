import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, Icon, RangeCalendar, SheetOption } from "@/components/ui";
import { wibDay } from "@/lib/format";
import { colors, fonts, radius } from "@/theme";

import { daysIn, isMonth, monthShort, oldestDate, periodRange, PRESETS, recentMonths, shortRange, type Period } from "./period";

/**
 * Periode for every Laporan tab: quick presets, a month in the last 6 months, or a range picked on a calendar.
 * Mounted only while open, so it always starts from the current period.
 */
export function PeriodSheet({ value, onClose, onChange }: {
  value: Period;
  onClose: () => void;
  onChange: (period: Period) => void;
}) {
  const custom = typeof value === "object";
  const [calendar, setCalendar] = useState(custom);
  const [draft, setDraft] = useState<{ dateFrom: string; dateTo: string | null }>(() => periodRange(value));
  const today = wibDay(new Date());
  const pick = (period: Period) => {
    onChange(period);
    onClose();
  };

  if (calendar) {
    const chosen = { dateFrom: draft.dateFrom, dateTo: draft.dateTo ?? draft.dateFrom };
    return (
      <BottomSheet visible onClose={onClose} title="Pilih tanggal">
        <Pressable onPress={() => setCalendar(false)} style={styles.back} accessibilityRole="button" testID="btn-period-presets">
          <Icon name="back" size={16} color={colors.link} />
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>Pilihan cepat</AppText>
        </Pressable>
        <RangeCalendar value={draft} min={oldestDate()} max={today} onChange={setDraft} />
        <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite">
          {draft.dateTo ? `${shortRange(chosen)} · ${daysIn(chosen)} hari` : `Mulai ${shortRange(chosen)}. Ketuk tanggal akhir, atau terapkan untuk satu hari.`}
        </AppText>
        <Button title="Terapkan" onPress={() => pick(chosen)} testID="btn-apply-range" />
      </BottomSheet>
    );
  }

  return (
    <BottomSheet visible onClose={onClose} title="Periode">
      <View>
        {PRESETS.map((preset) => (
          <SheetOption key={preset.value} label={preset.label} selected={value === preset.value} onPress={() => pick(preset.value)} />
        ))}
      </View>
      <AppText variant="small" weight="semibold" style={{ marginTop: 4 }}>Bulan</AppText>
      <View style={styles.months}>
        {recentMonths().map((month) => {
          const on = isMonth(value) && value === month;
          return (
            <Pressable key={month} onPress={() => pick(month)} style={[styles.month, on && styles.monthOn]}
              accessibilityRole="button" accessibilityState={{ selected: on }} testID={`month-${month}`}>
              <AppText variant="small" style={{ fontFamily: on ? fonts.bold : fonts.medium }}>{monthShort(month)}</AppText>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={() => setCalendar(true)} style={[styles.calendarRow, custom && styles.monthOn]} accessibilityRole="button" testID="btn-period-calendar">
        <Icon name="calendar" size={18} color={colors.tealDeep} />
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">Pilih tanggal di kalender</AppText>
          <AppText variant="caption" color={colors.muted}>{custom ? shortRange(value) : "Rentang bebas, paling jauh 6 bulan ke belakang"}</AppText>
        </View>
        <Icon name="chev" size={18} color={colors.ink} />
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  back: { minHeight: 36, flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  months: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  month: { flexBasis: "30%", flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  monthOn: { borderColor: colors.tealDark, backgroundColor: colors.infoBg },
  calendarRow: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
});
