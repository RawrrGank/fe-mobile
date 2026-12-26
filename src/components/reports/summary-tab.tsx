import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useUiStore } from "@/store/ui-store";
import { useMoney } from "@/hooks/use-money";
import { SectionBand } from "@/components/pos/sales/controls";
import { AppText, Button, EmptyState, SummaryCard } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { rupiah } from "@/lib/format";
import type { DailyRevenue } from "@/services/account";
import { analytics, type BusyHours } from "@/services/analytics";
import { pos } from "@/services/pos";
import { reports } from "@/services/reports";
import { colors, fonts } from "@/theme";

import { InsightList, SectionTitle, SourceBar, stockInsight, type Insight } from "./insights";
import { dayLong, dayMonth, dayShort, shortRange, type PeriodRanges } from "./period";
import { TrendChart, type ChartBar, type ChartMode } from "./trend-chart";

const pad = (hour: number) => `${String(hour).padStart(2, "0")}.00`;
const decimal = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const compact = (value: number) =>
  value >= 1_000_000 ? `Rp${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`
    : value >= 1000 ? `Rp${Math.round(value / 1000)}rb` : rupiah(value);
const maskedShort = () => "••••";

/**
 * Ringkasan (Part 10 Arah B): uang masuk QRIS, grafik per hari / per jam dengan pembanding opsional,
 * sorotan yang bisa diketuk, lalu sumber uang masuk. Totals come from `daily`, because the summary
 * fields of /analytics/revenue ignore dateFrom/dateTo. `wide` (iPad) puts the chart and the lists side by side.
 */
export function SummaryTab({ ranges, outletId, posActive, wide, onOpenSales }: {
  ranges: PeriodRanges;
  outletId: string | null;
  posActive: boolean;
  wide: boolean;
  onOpenSales: () => void;
}) {
  const { range, previous, previousLabel } = ranges;
  const money = useMoney();
  const visible = useUiStore((state) => state.balanceVisible);
  const key = `${range.dateFrom}:${range.dateTo}:${outletId ?? ""}`;
  const [view, setView] = useState<{ key: string; mode: ChartMode | null; pick: number | null }>({ key, mode: null, pick: null });
  const [compare, setCompare] = useState(false);
  const current = view.key === key ? view : { key, mode: null, pick: null };

  // Comparisons and POS extras are optional: a failure only hides them.
  const revenue = useApiQuery(["reports", "revenue", range, outletId], () => analytics.revenue(range, outletId));
  const prior = useApiQuery(["reports", "revenue-prior", previous, outletId], async () => (previous ? analytics.revenue(previous, outletId).catch(() => null) : null));
  const sources = useApiQuery(["reports", "sources", range, outletId], () => analytics.bySource(range, outletId));
  const hours = useApiQuery(["reports", "hours", range, outletId], () => analytics.busyHours(range, outletId));
  const priorHours = useApiQuery(["reports", "hours-prior", previous, outletId], async () => (previous ? analytics.busyHours(previous, outletId).catch(() => null) : null));
  const sales = useApiQuery(["reports", "sales", posActive, range, outletId], async () => (posActive ? reports.sales(range.dateFrom, range.dateTo, outletId).catch(() => null) : null));
  const stock = useApiQuery(["low-stock", posActive, outletId ?? "all"], async () => (posActive ? pos.lowStock(outletId ?? undefined).catch(() => []) : []));

  if (revenue.error) return <EmptyState icon="alert" title="Uang masuk gagal dimuat" subtitle={revenue.error} action={<Button title="Coba lagi" onPress={revenue.retry} />} />;
  if (!revenue.value) return <ActivityIndicator color={colors.tealDark} style={{ marginTop: 32 }} accessibilityLabel="Memuat uang masuk" />;

  const daily = (revenue.value.daily ?? []).filter((day) => day.date);
  const total = daily.reduce((sum, day) => sum + (day.total ?? 0), 0);
  const count = daily.reduce((sum, day) => sum + (day.count ?? 0), 0);
  if (!count) {
    return <EmptyState icon="chart" title="Belum ada uang masuk QRIS"
      subtitle={`Pembayaran QRIS yang berhasil pada ${shortRange(range)} akan tampil di sini. Transaksi tunai tidak dihitung.`} />;
  }

  const priorTotal = prior.value?.daily?.reduce((sum, day) => sum + (day.total ?? 0), 0);
  const change = priorTotal ? ((total - priorTotal) / priorTotal) * 100 : undefined;
  const note = change === undefined
    ? !previous ? "Belum ada pembanding" : prior.value && !priorTotal ? `Belum ada uang masuk pada ${previousLabel}` : undefined
    : `${change < 0 ? "▼" : "▲"} ${decimal(Math.abs(change))}% dari ${previousLabel}`;

  // Chart data.
  const dayBars = toDayBars(daily);
  const prevDayBars = prior.value ? alignDays(prior.value.daily ?? [], dayBars.length) : null;
  const hourData = hours.value ? toHourBars(hours.value, wide) : null;
  const prevHourBars = hourData && priorHours.value ? hoursFor(priorHours.value, hourData.first, hourData.last, wide) : null;
  const modes: ChartMode[] = [...(dayBars.length > 1 ? ["day" as const] : []), ...(hourData ? ["hour" as const] : [])];
  const mode = current.mode && modes.includes(current.mode) ? current.mode : modes[0] ?? "day";
  const bars = mode === "day" ? dayBars : hourData?.bars ?? [];
  const best = bars.reduce((top, bar, index) => (bar.value > bars[top].value ? index : top), 0);
  const pick = current.pick !== null && current.pick < bars.length ? current.pick : best;
  const show = (nextMode: ChartMode, nextPick: number | null) => setView({ key, mode: nextMode, pick: nextPick });

  // Sorotan.
  const insights: Insight[] = [];
  if (dayBars.length > 1) {
    const topIndex = dayBars.reduce((top, bar, index) => (bar.value > dayBars[top].value ? index : top), 0);
    const topDay = daily[topIndex];
    const ratio = dayBars[topIndex].value / (total / dayBars.length);
    insights.push({
      key: "day", icon: "chart",
      title: `${dayBars.length <= 7 ? dayLong(topDay.date!).split(",")[0] : dayMonth(topDay.date!)} hari terlaris`,
      detail: `${money(dayBars[topIndex].value)} dari ${topDay.count ?? 0} transaksi${ratio >= 1.2 ? ` · ${decimal(ratio)}× rata-rata harian` : ""}`,
      onPress: () => show("day", topIndex),
    });
  }
  if (hourData) {
    const all = hourData.counts.reduce((sum, value) => sum + value, 0);
    if (all > 0) {
      const window = busiest(hourData.counts);
      const peak = [0, 1, 2].map((offset) => window.start + offset).reduce((a, b) => (hourData.counts[b] > hourData.counts[a] ? b : a));
      insights.push({
        key: "hour", icon: "clock",
        title: `Ramai pukul ${pad(window.start)}–${pad(window.start + 3)}`,
        detail: `${window.sum} dari ${all} transaksi${posActive ? " · pastikan kasir dan stok siap" : ""}`,
        onPress: () => show("hour", peak - hourData.first),
      });
    }
  }
  const product = sales.value?.topProducts?.[0];
  if (product?.name) {
    insights.push({
      key: "product", icon: "box",
      title: `${product.name} paling laku`,
      detail: `${product.quantity ?? 0} terjual · ${money(product.total ?? 0)}`,
      onPress: onOpenSales,
    });
  }
  const lowStock = stock.value ? stockInsight(stock.value, !outletId, outletId) : null;
  if (lowStock) insights.push(lowStock);

  const stats = [
    { label: "Transaksi QRIS", value: count.toLocaleString("id-ID") },
    { label: "Rata-rata", value: money(Math.round(total / count)) },
    ...(sales.value ? [
      { label: "Tunai di kasir", value: money(sales.value.cashTotal ?? 0) },
      { label: "Penjualan POS", value: money(sales.value.netSales ?? 0) },
    ] : []),
  ];
  // The phone shows two figures: cash at the till matters more than the average when POS is on.
  const shownStats = wide ? stats : [stats[0], stats[2] ?? stats[1]];

  const hero = (
    <SummaryCard
      top={
        <View accessible accessibilityLabel={`Uang masuk QRIS ${money(total)}${note ? `. ${note}` : ""}`}>
          <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }}>Uang masuk QRIS</AppText>
          <AppText style={[styles.heroValue, wide && { fontSize: 34, lineHeight: 42 }]} adjustsFontSizeToFit numberOfLines={1}>{money(total)}</AppText>
          {note ? <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }}>{note}</AppText> : null}
        </View>
      }
      bottom={
        <View style={{ flexDirection: "row" }}>
          {shownStats.map((stat, index) => (
            <View key={stat.label} style={[styles.stat, index > 0 && styles.statDivider]} accessible accessibilityLabel={`${stat.label} ${stat.value}`}>
              <AppText variant="caption" color={colors.muted} numberOfLines={1}>{stat.label}</AppText>
              <AppText style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{stat.value}</AppText>
            </View>
          ))}
        </View>
      }
    />
  );

  const chart = modes.length ? (
    <TrendChart
      mode={mode}
      onMode={(next) => show(next, null)}
      modes={modes}
      compare={compare}
      onCompare={setCompare}
      compareLabel={previous ? shortRange(previous) : null}
      bars={bars}
      previous={mode === "day" ? prevDayBars : prevHourBars}
      picked={pick}
      // The default pick (busiest day) stays off the axis until something is tapped, so the dates stay evenly spaced.
      labelPicked={mode === "hour" || dayBars.length <= 7 || current.pick !== null}
      onPick={(index) => show(mode, index)}
      format={mode === "day" ? money : (value) => `${value} transaksi`}
      short={mode === "day" ? (visible ? compact : maskedShort) : String}
      height={wide ? 220 : 130}
    />
  ) : null;

  const highlights = insights.length ? (
    <View>
      <SectionTitle>Sorotan</SectionTitle>
      <InsightList items={insights} />
    </View>
  ) : null;

  const sourceSection = (
    <View>
      <SectionTitle>Sumber uang masuk</SectionTitle>
      <Section error={sources.error} loading={!sources.value} retry={sources.retry} title="Sumber uang masuk">
        {sources.value ? <SourceBar data={sources.value} /> : null}
      </Section>
    </View>
  );
  const footnote = <AppText variant="caption" color={colors.muted}>Hanya pembayaran QRIS berhasil · hari dan jam WIB · tunai tidak dihitung</AppText>;

  if (wide) {
    return (
      <View style={styles.columns}>
        <View style={{ flex: 1.55, minWidth: 0, gap: 28 }}>
          {hero}
          {chart}
        </View>
        <View style={styles.columnRule} />
        <View style={{ flex: 1, minWidth: 0, gap: 28 }}>
          {highlights}
          {sourceSection}
          {footnote}
        </View>
      </View>
    );
  }

  return (
    <View>
      {hero}
      {chart ? <View style={{ marginTop: 24 }}>{chart}</View> : null}
      {highlights ? <><SectionBand /><View style={{ marginTop: 16 }}>{highlights}</View></> : null}
      <SectionBand />
      <View style={{ marginTop: 16 }}>{sourceSection}</View>
      <View style={{ marginTop: 16 }}>{footnote}</View>
    </View>
  );
}

function toDayBars(daily: DailyRevenue[]): ChartBar[] {
  // Up to 7 days: weekday under every bar. Longer: at most 4 date labels, 7 days apart (wider past a month),
  // centred so both ends keep about the same space, with the month once it spans months.
  const week = daily.length <= 7;
  const step = daily.length <= 31 ? 7 : Math.ceil(daily.length / 4);
  const labels = Math.min(4, Math.floor((daily.length - 1) / step) + 1);
  const lead = Math.floor((daily.length - 1 - (labels - 1) * step) / 2);
  const ticks = new Set(Array.from({ length: labels }, (_, index) => lead + index * step));
  const spansMonths = daily.length > 0 && daily[0].date!.slice(0, 7) !== daily[daily.length - 1].date!.slice(0, 7);
  return daily.map((day, index) => ({
    key: day.date!,
    axis: week ? dayShort(day.date!) : spansMonths ? dayMonth(day.date!) : String(Number(day.date!.slice(8))),
    tick: week || ticks.has(index),
    long: dayLong(day.date!),
    value: day.total ?? 0,
  }));
}

/** The previous period's days, matched to this period's bars by position. */
function alignDays(daily: DailyRevenue[], length: number): ChartBar[] {
  const days = daily.filter((day) => day.date);
  return Array.from({ length }, (_, index) => {
    const day = days[index];
    return { key: `prev-${index}`, axis: "", tick: false, long: day ? dayLong(day.date!) : "", value: day?.total ?? 0 };
  });
}

/** Hours 07–20, widened when transactions fall outside it. */
function toHourBars(data: BusyHours, wide: boolean) {
  const counts = Array.from({ length: 24 }, (_, hour) => data.hours.find((item) => item.hour === hour)?.count ?? 0);
  const used = counts.flatMap((value, hour) => (value ? [hour] : []));
  const first = Math.min(7, ...used);
  const last = Math.max(20, ...used);
  return { counts, first, last, bars: hoursFor(data, first, last, wide) };
}

function hoursFor(data: BusyHours, first: number, last: number, wide: boolean): ChartBar[] {
  return Array.from({ length: last - first + 1 }, (_, offset) => {
    const hour = first + offset;
    return {
      key: `h${hour}`,
      axis: String(hour).padStart(2, "0"),
      tick: wide || offset % 3 === 0,
      long: `Pukul ${pad(hour)}–${pad(hour + 1)}`,
      value: data.hours.find((item) => item.hour === hour)?.count ?? 0,
    };
  });
}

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

/** Per-section loading and retry so one failing endpoint does not blank the page. */
export function Section({ error, loading, retry, title, children }: {
  error?: string;
  loading: boolean;
  retry: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (error) {
    return (
      <View style={{ gap: 6 }}>
        <AppText variant="small" color={colors.muted}>Gagal dimuat: {error}</AppText>
        <Button title="Coba lagi" variant="outline" size="sm" onPress={retry} />
      </View>
    );
  }
  if (loading) return <ActivityIndicator color={colors.tealDark} accessibilityLabel={`Memuat ${title.toLowerCase()}`} />;
  return <>{children}</>;
}

const styles = StyleSheet.create({
  heroValue: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 38, letterSpacing: -0.6, color: colors.ink },
  stat: { flex: 1, minWidth: 0, paddingVertical: 10, paddingHorizontal: 16 },
  statDivider: { borderLeftWidth: 1, borderLeftColor: colors.borderSoft },
  statValue: { fontFamily: fonts.extrabold, fontSize: 15 },
  columns: { flexDirection: "row", gap: 32, alignItems: "flex-start" },
  columnRule: { width: 1, alignSelf: "stretch", backgroundColor: colors.divider },
});
