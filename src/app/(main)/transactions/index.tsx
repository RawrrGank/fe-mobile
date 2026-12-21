import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";

import { OutletFilter } from "@/components/outlets";
import { useOutletStore } from "@/store/outlet-store";
import { AppText, Button, EmptyState, Screen, SelectField } from "@/components/ui";
import { RANGE_OPTIONS, wibRange, type RangeKey } from "@/lib/date-range";
import { dateLong, rupiah, wibDay } from "@/lib/format";
import { payments, sourceLabel, statusLabel, type PaymentDetail, type Source, type Status } from "@/services/payments";
import { colors } from "@/theme";

export default function Transactions() {
  const [source, setSource] = useState<Source>();
  const { status: initialStatus } = useLocalSearchParams<{ status?: string }>();
  const [status, setStatus] = useState<Status>(initialStatus === "PENDING" ? "PENDING" : "SUCCESS");
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const [period, setPeriod] = useState<RangeKey | "all">("all");
  const [today, setToday] = useState(() => wibDay(new Date()));
  useEffect(() => {
    if (period === "all") return;
    const timer = setInterval(() => setToday(wibDay(new Date())), 1000);
    return () => clearInterval(timer);
  }, [period]);
  const range: { dateFrom?: string; dateTo?: string } = period === "all"
    ? {}
    : wibRange(period, new Date(`${today}T00:00:00+07:00`));
  const { dateFrom, dateTo } = range;
  return (
    <Screen title="Riwayat Transaksi" scroll={false} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/home");
    }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {([undefined, "STATIC_QRIS", "TERIMA_PEMBAYARAN", "POS"] as const).map((item) => (
          <Pressable key={item ?? "all"} accessibilityRole="button" accessibilityState={{ selected: source === item }}
            onPress={() => setSource(item)} style={{ padding: 10, borderRadius: 16, backgroundColor: source === item ? colors.lime : colors.surface }}>
            <AppText variant="caption">{item ? sourceLabel[item] : "Semua sumber"}</AppText>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <SelectField label="Status" value={status} options={Object.entries(statusLabel).map(([value, label]) => ({ value, label }))}
            onChange={(value) => setStatus(value as Status)} />
        </View>
        <View style={{ flex: 1 }}>
          <SelectField label="Periode (WIB)" value={period} options={[{ value: "all", label: "Semua tanggal" }, ...RANGE_OPTIONS]}
            onChange={(value) => { setToday(wibDay(new Date())); setPeriod(value as RangeKey | "all"); }} />
        </View>
      </View>
      <OutletFilter />
      <TransactionList outletId={outletId} key={`${outletId}:${source}:${status}:${dateFrom}:${dateTo}`} source={source} status={status} dateFrom={dateFrom} dateTo={dateTo} />
    </Screen>
  );
}

function TransactionList({ outletId, source, status, dateFrom, dateTo }: { outletId: string | null; source?: Source; status: Status; dateFrom?: string; dateTo?: string }) {
  const [items, setItems] = useState<PaymentDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasNext, setHasNext] = useState(false);
  const page = useRef(0);
  const request = useRef({ id: 0, inFlight: false });
  const attemptedPage = useRef(1);

  const load = useCallback(async (next: number) => {
    const pending = request.current;
    if (pending.inFlight) return;
    pending.inFlight = true;
    attemptedPage.current = next;
    const id = ++pending.id;
    setLoading(true);
    setError("");
    try {
      const result = await payments.list({ outletId, page: next, dateFrom, dateTo, status, source });
      if (id !== pending.id) return;
      setItems((current) => {
        const merged = new Map((next === 1 ? [] : current).map((item) => [item.id, item]));
        for (const item of result.data) merged.set(item.id, item);
        return Array.from(merged.values()).sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
      });
      page.current = next;
      setHasNext(next < result.meta.totalPages);
    } catch (failure) {
      if (id === pending.id) setError(failure instanceof Error ? failure.message : "Gagal memuat transaksi.");
    } finally {
      if (id === pending.id) {
        pending.inFlight = false;
        setLoading(false);
      }
    }
  }, [dateFrom, dateTo, status, source, outletId]);

  useEffect(() => {
    const pending = request.current;
    const timer = setTimeout(() => void load(1), 0);
    return () => {
      clearTimeout(timer);
      pending.id++;
      pending.inFlight = false;
    };
  }, [load]);

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      refreshing={loading}
      onRefresh={() => void load(1)}
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button"
          onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: item.id } })}
          style={({ pressed }) => ({
            minHeight: 64, paddingVertical: 12, gap: 8, flexDirection: "row", alignItems: "center",
            borderBottomWidth: 1, borderBottomColor: colors.divider, backgroundColor: pressed ? colors.surface : colors.white,
          })}>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">{sourceLabel[item.source]}</AppText>
            <AppText variant="caption" color={colors.muted}>{item.outlet?.name ?? "—"} · {dateLong(item.createdAt, "Asia/Jakarta")} · {statusLabel[item.status]}</AppText>
          </View>
          <AppText variant="bodyStrong">{rupiah(item.amount)}</AppText>
        </Pressable>
      )}
      ListEmptyComponent={!loading && !error ? <EmptyState title="Belum ada transaksi untuk filter ini" /> : undefined}
      ListFooterComponent={
        <View style={{ gap: 8, paddingVertical: 12 }}>
          {loading ? <ActivityIndicator color={colors.tealDark} /> : null}
          {error ? <>
            <AppText color={colors.danger}>{error}</AppText>
            <Button title="Coba Lagi" variant="outline" onPress={() => void load(attemptedPage.current)} />
          </> : null}
          {!loading && hasNext && <Button title="Muat Lebih Banyak" variant="outline" onPress={() => void load(page.current + 1)} />}
        </View>
      }
    />
  );
}
