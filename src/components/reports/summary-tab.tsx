import { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { AppText, Button, EmptyState } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { rupiah } from "@/lib/format";
import { analytics, type SourceBreakdown } from "@/services/analytics";
import { colors } from "@/theme";

import { BarList, HoursChart } from "./breakdown";
import { DailyChart } from "./daily-chart";
import { HeroCard } from "./hero-card";
import { shortRange, type PeriodRanges } from "./period";

const SOURCES: { key: keyof SourceBreakdown; name: string }[] = [
  { key: "staticQris", name: "QRIS Statis" },
  { key: "pos", name: "POS" },
  { key: "receivePayment", name: "Terima Pembayaran" },
];

/**
 * Uang masuk (ANL-01/02/04): uang masuk QRIS, per hari, per sumber, dan jam ramai untuk periode terpilih.
 * Totals come from `daily`, because the summary fields of /analytics/revenue ignore dateFrom/dateTo.
 */
export function SummaryTab({ ranges, outletId, posActive }: {
  ranges: PeriodRanges;
  outletId: string | null;
  posActive: boolean;
}) {
  const { range, previous, previousLabel } = ranges;
  const [picked, setPicked] = useState<{ key: string; date: string } | null>(null);
  const key = `${range.dateFrom}:${range.dateTo}:${outletId ?? ""}`;

  const loadRevenue = useCallback(() => analytics.revenue(range, outletId), [range, outletId]);
  const loadPrevious = useCallback(async () => {
    if (!previous) return null;
    // The comparison is optional: a failure only hides the "Naik/Turun" line.
    return analytics.revenue(previous, outletId).catch(() => null);
  }, [previous, outletId]);
  const loadSources = useCallback(() => analytics.bySource(range, outletId), [range, outletId]);
  const loadHours = useCallback(() => analytics.busyHours(range, outletId), [range, outletId]);
  const revenue = usePaymentRequest(loadRevenue);
  const prior = usePaymentRequest(loadPrevious);
  const sources = usePaymentRequest(loadSources);
  const hours = usePaymentRequest(loadHours);

  if (revenue.error) return <EmptyState icon="alert" title="Uang masuk gagal dimuat" subtitle={revenue.error} action={<Button title="Coba lagi" onPress={revenue.retry} />} />;
  if (!revenue.value) return <ActivityIndicator color={colors.tealDark} style={{ marginTop: 32 }} accessibilityLabel="Memuat uang masuk" />;

  const daily = revenue.value.daily ?? [];
  const total = daily.reduce((sum, day) => sum + (day.total ?? 0), 0);
  const count = daily.reduce((sum, day) => sum + (day.count ?? 0), 0);
  if (!count) {
    return <EmptyState icon="chart" title="Belum ada uang masuk QRIS"
      subtitle={`Pembayaran QRIS yang berhasil pada ${shortRange(range)} akan tampil di sini. Transaksi tunai tidak dihitung.`} />;
  }

  const priorTotal = prior.value?.daily?.reduce((sum, day) => sum + (day.total ?? 0), 0);
  const change = priorTotal ? ((total - priorTotal) / priorTotal) * 100 : undefined;
  const note = change === undefined ? undefined
    : `${change < 0 ? "Turun" : "Naik"} ${Math.abs(change).toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}% dari ${previousLabel}`;

  const sourceTotal = sources.value ? SOURCES.reduce((sum, source) => sum + sources.value![source.key].total, 0) : 0;
  const sourceRows = sources.value ? SOURCES
    .filter((source) => source.key !== "pos" || posActive || sources.value![source.key].count > 0)
    .map((source) => {
      const value = sources.value![source.key];
      const share = sourceTotal ? value.total / sourceTotal : 0;
      return { key: source.key, name: source.name, value: rupiah(value.total), share,
        detail: `${Math.round(share * 100)}% dari total, ${value.count} transaksi` };
    })
    .sort((a, b) => b.share - a.share) : [];

  return (
    <View style={{ gap: 28 }}>
      <HeroCard label="Uang masuk QRIS" value={rupiah(total)} note={note} stats={[
        { label: "Transaksi berhasil", value: count.toLocaleString("id-ID") },
        { label: "Rata-rata transaksi", value: rupiah(Math.round(total / count)) },
      ]} />
      {daily.length > 1 ? (
        <DailyChart daily={daily} picked={picked?.key === key ? picked.date : null}
          onPick={(date) => setPicked({ key, date })} />
      ) : null}
      <Section error={sources.error} loading={!sources.value} retry={sources.retry} title="Sumber uang masuk">
        <BarList title="Sumber uang masuk" rows={sourceRows} />
      </Section>
      <Section error={hours.error} loading={!hours.value} retry={hours.retry} title="Jam ramai">
        {hours.value ? <HoursChart key={key} data={hours.value} /> : null}
      </Section>
      <AppText variant="caption" color={colors.muted}>Hanya pembayaran QRIS berhasil · hari WIB · tunai tidak dihitung</AppText>
    </View>
  );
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
        <AppText variant="h2">{title}</AppText>
        <AppText variant="small" color={colors.muted}>Gagal dimuat: {error}</AppText>
        <Button title="Coba lagi" variant="outline" size="sm" onPress={retry} />
      </View>
    );
  }
  if (loading) return <ActivityIndicator color={colors.tealDark} accessibilityLabel={`Memuat ${title.toLowerCase()}`} />;
  return <>{children}</>;
}
