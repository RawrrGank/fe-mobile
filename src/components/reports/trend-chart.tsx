import { useState } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors, fonts, radius } from "@/theme";

export type ChartMode = "day" | "hour";

/**
 * One bar: `axis` is its tick text, shown when `tick` is set or the bar is picked; `long` names it in the
 * readout and for screen readers.
 */
export type ChartBar = { key: string; axis: string; tick: boolean; long: string; value: number };

/**
 * Uang masuk per hari / transaksi per jam (Part 10 Arah B). All bars are teal; the picked bar sits on a
 * light grey band with its value on top. With "Bandingkan" on, the previous period's bar stands beside it in grey.
 */
export function TrendChart({
  mode, onMode, modes, compare, onCompare, compareLabel, bars, previous, picked, onPick, format, short, height = 130, labelPicked = true,
}: {
  mode: ChartMode;
  onMode: (mode: ChartMode) => void;
  /** Modes to offer; one mode hides the toggle (a one-day period only has Per jam). */
  modes: ChartMode[];
  compare: boolean;
  onCompare: (on: boolean) => void;
  /** "9–15 Des"; null hides the switch (no comparable period). */
  compareLabel: string | null;
  bars: ChartBar[];
  /** Same length as `bars` when compare is on. */
  previous: ChartBar[] | null;
  picked: number;
  onPick: (index: number) => void;
  /** Full value for the readout, e.g. "Rp649.000" or "7 transaksi". */
  format: (value: number) => string;
  /** Compact value above the picked bar, e.g. "Rp649rb". */
  short: (value: number) => string;
  height?: number;
  /** Also write the picked bar's label on the axis; off leaves only the regular ticks. */
  labelPicked?: boolean;
}) {
  const [axisWidth, setAxisWidth] = useState(360); // phone width until measured
  const showPrev = compare &&!!previous && previous.length === bars.length;
  const max = Math.max(1, ...bars.map((bar) => bar.value), ...(showPrev ? previous!.map((bar) => bar.value) : []));
  const current = bars[picked];
  if (!current) return null;
  const before = showPrev ? previous![picked] : undefined;
  const delta = before && before.value ? ((current.value - before.value) / before.value) * 100 : null;
  // Value labels only fit over the band when columns are wide enough (or the labels are a few digits).
  const labelOnBar = bars.length <= 16 || bars.every((bar) => short(bar.value).length <= 3);
  const thin = bars.length > 20;
  // The picked bar's label always shows; a regular tick too close to it would overlap, so it is hidden.
  const column = axisWidth / bars.length;
  const textWidth = (index: number) => bars[index].axis.length * CHAR_WIDTH;
  // A label is centred on its bar, but pushed inwards at the ends so it never sticks out of the chart.
  const center = (index: number) =>
    Math.min(Math.max((index + 0.5) * column, textWidth(index) / 2), axisWidth - textWidth(index) / 2);
  const collides = (index: number) => labelPicked && Math.abs(center(index) - center(picked)) < (textWidth(index) + textWidth(picked)) / 2 + 4;

  return (
    <View>
      <View style={styles.head}>
        <AppText style={styles.title} accessibilityRole="header">{mode === "day" ? "Uang masuk per hari" : "Transaksi per jam"}</AppText>
        {modes.length > 1 ? (
          <View style={styles.toggle} accessibilityRole="tablist" accessibilityLabel="Tampilan grafik">
            {modes.map((value) => {
              const on = value === mode;
              return (
                <Pressable key={value} onPress={() => onMode(value)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                  style={[styles.toggleBtn, on && styles.toggleOn]} testID={`chart-mode-${value}`}>
                  <AppText style={{ fontFamily: on ? fonts.bold : fonts.medium, fontSize: 12 }} color={on ? colors.ink : colors.muted}>
                    {value === "day" ? "Per hari" : "Per jam"}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {compareLabel ? (
        <Pressable onPress={() => onCompare(!compare)} style={styles.switchRow} accessibilityRole="switch"
          accessibilityState={{ checked: compare }} accessibilityLabel={`Bandingkan dengan ${compareLabel}`} testID="switch-compare">
          {/* The row handles the tap; the Switch only draws, so a tap never toggles twice. */}
          <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Switch value={compare} trackColor={{ false: colors.border, true: colors.tealDeep }} thumbColor={colors.white} ios_backgroundColor={colors.border} />
          </View>
          <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>Bandingkan dengan {compareLabel}</AppText>
        </Pressable>
      ) : null}

      <View style={styles.readout} accessibilityLiveRegion="polite">
        <AppText variant="small" color={colors.muted}>{current.long}</AppText>
        <AppText style={styles.readValue}>{format(current.value)}</AppText>
        {before ? (
          <AppText variant="small" color={colors.muted}>
            vs {before.long ? `${before.long} ` : ""}{format(before.value)}
            {delta !== null ? (
              <AppText variant="small" style={{ fontFamily: fonts.bold }} color={delta < 0 ? colors.danger : colors.success}>
                {` ${delta < 0 ? "▼" : "▲"} ${Math.abs(delta).toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`}
              </AppText>
            ) : null}
          </AppText>
        ) : null}
      </View>

      {showPrev ? (
        <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Legend color={colors.teal} label="Periode ini" />
          <Legend color={colors.chartPrevious} label={compareLabel ?? "Sebelumnya"} />
        </View>
      ) : null}

      <View style={[styles.plot, { height: height + (labelOnBar ? 22 : 0) }]}>
        {bars.map((bar, index) => {
          const on = index === picked;
          const prev = showPrev ? previous![index] : undefined;
          return (
            <Pressable key={bar.key} onPress={() => onPick(index)} style={[styles.col, on && styles.colOn]}
              accessibilityRole="button" accessibilityState={{ selected: on }}
              accessibilityLabel={`${bar.long}, ${format(bar.value)}${prev ? `, sebelumnya ${format(prev.value)}` : ""}`}>
              {on && labelOnBar ? <AppText numberOfLines={1} style={styles.barValue}>{short(bar.value)}</AppText> : null}
              <View style={[styles.pair, { height }]}>
                {prev ? <View style={[styles.bar, thin ? styles.thin : styles.half, { height: barHeight(prev.value, max, height), backgroundColor: colors.chartPrevious }]} /> : null}
                <View style={[styles.bar, thin ? styles.thin : prev ? styles.half : styles.full,
                  { height: barHeight(bar.value, max, height), backgroundColor: colors.teal }]} />
              </View>
            </Pressable>
          );
        })}
      </View>
      {/* Axis labels sit in their own row: a thin bar's column is narrower than its label. */}
      <View style={styles.axis} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
        onLayout={(event) => setAxisWidth(event.nativeEvent.layout.width)} testID="chart-axis">
        {bars.map((bar, index) => (
          <View key={bar.key} style={styles.tick}>
            {(labelPicked && index === picked) || (bar.tick && !collides(index)) ? (
              <AppText numberOfLines={1} style={[styles.tickText, { transform: [{ translateX: center(index) - (index + 0.5) * column }] },
                labelPicked && index === picked && { fontFamily: fonts.extrabold }]}>
                {bar.axis}
              </AppText>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Rough width of one character of 12px axis text. */
const CHAR_WIDTH = 7;

const barHeight =(value: number, max: number, height: number) => (value > 0 ? Math.max(3, (value / max) * height) : 0);

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color }} />
      <AppText variant="caption" color={colors.muted}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  title: { flex: 1, fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 22 },
  toggle: { flexDirection: "row", padding: 3, borderRadius: radius.pill, backgroundColor: colors.surface },
  toggleBtn: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: "transparent", justifyContent: "center" },
  toggleOn: { backgroundColor: colors.white, borderColor: colors.border },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  readout: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8, rowGap: 2 },
  readValue: { fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 22 },
  legend: { flexDirection: "row", gap: 16, marginTop: 6 },
  plot: { flexDirection: "row", alignItems: "flex-end", marginTop: 10 },
  col: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "flex-end", borderTopLeftRadius: 8, borderTopRightRadius: 8, alignSelf: "stretch" },
  colOn: { backgroundColor: colors.surface },
  barValue: { fontFamily: fonts.extrabold, fontSize: 11, lineHeight: 16, marginBottom: 4, color: colors.ink },
  pair: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 3, alignSelf: "stretch" },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  full: { width: "60%", maxWidth: 48 },
  half: { width: "34%", maxWidth: 28 },
  thin: { width: "40%", maxWidth: 10 },
  axis: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.border, height: 26 },
  tick: { flex: 1, minWidth: 0, alignItems: "center", overflow: "visible" },
  tickText: { width: 56, textAlign: "center", paddingTop: 6, fontSize: 12, lineHeight: 18, fontFamily: fonts.medium, color: colors.ink },
});
