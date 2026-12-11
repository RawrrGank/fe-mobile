import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";

import { AppText, Button, EmptyState, Screen } from "@/components/ui";
import { dateLong, rupiah, wibDay } from "@/lib/format";
import { payments, sourceLabel, type PaymentDetail, type Source } from "@/services/payments";
import { colors } from "@/theme";

export default function Transactions() {
  const [source, setSource] = useState<Source>();
  const [todayOnly, setTodayOnly] = useState(false);
  const [today, setToday] = useState(() => wibDay(new Date()));

  useEffect(() => {
    const timer = setInterval(() => setToday(wibDay(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);

  const date = todayOnly ? today : undefined;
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
      <Button title={todayOnly ? "Hari ini (WIB) · Tampilkan semua tanggal" : "Filter hari ini (WIB)"}
        size="sm" variant="outline" onPress={() => { setToday(wibDay(new Date())); setTodayOnly(!todayOnly); }} />
      <TransactionList key={`${source ?? "all"}:${date ?? "all"}`} source={source} date={date} />
    </Screen>
  );
}

function TransactionList({ source, date }: { source?: Source; date?: string }) {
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
      const result = await payments.list({ page: next, date, source });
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
  }, [date, source]);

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
            <AppText variant="caption" color={colors.muted}>{dateLong(item.createdAt, "Asia/Jakarta")} · {item.method}</AppText>
          </View>
          <AppText variant="bodyStrong">{rupiah(item.amount)}</AppText>
        </Pressable>
      )}
      ListEmptyComponent={!loading && !error ? <EmptyState title="Belum ada transaksi berhasil" /> : undefined}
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
