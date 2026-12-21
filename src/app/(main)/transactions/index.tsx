import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";

import { StatusText } from "@/components/payments/status-text";
import { AppText, BottomSheet, Button, Chip, EmptyState, FlatRow, Icon, Screen, SheetOption } from "@/components/ui";
import { useOutlets } from "@/hooks/use-outlets";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { RANGE_OPTIONS, wibRange, type RangeKey } from "@/lib/date-range";
import { dateLong, rupiah, timeWib, wibDay } from "@/lib/format";
import { payments, sourceLabel, statusLabel, type PaymentDetail, type Source, type Status } from "@/services/payments";
import { useOutletStore } from "@/store/outlet-store";
import { colors, fonts } from "@/theme";

type SheetKey = null | "outlet" | "status" | "period" | "source";
type Row = { kind: "head"; key: string; label: string } | { kind: "item"; key: string; item: PaymentDetail };

const SOURCES: Source[] = ["STATIC_QRIS", "TERIMA_PEMBAYARAN", "POS"];
const openPayment = (item: Pick<PaymentDetail, "id" | "status">) =>
  item.status === "PENDING"
    ? router.push({ pathname: "/qr/[id]", params: { id: item.id } })
    : router.push({ pathname: "/transactions/[id]", params: { id: item.id } });

export default function Transactions() {
  const { status: initialStatus } = useLocalSearchParams<{ status?: string }>();
  const [source, setSource] = useState<Source>();
  const [status, setStatus] = useState<Status>(initialStatus === "PENDING" ? "PENDING" : "SUCCESS");
  const [period, setPeriod] = useState<RangeKey | "all">("all");
  const [sheet, setSheet] = useState<SheetKey>(null);
  const [reload, setReload] = useState(0);
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const selectOutlet = useOutletStore((state) => state.select);
  const { value: outlets } = useOutlets();
  const [today, setToday] = useState(() => wibDay(new Date()));
  const firstFocus = useRef(true);

  useEffect(() => {
    if (period === "all") return;
    const timer = setInterval(() => setToday(wibDay(new Date())), 1000);
    return () => clearInterval(timer);
  }, [period]);

  // Kembali dari layar QR/detail: muat ulang supaya status yang berubah ikut tampil.
  useFocusEffect(useCallback(() => {
    if (firstFocus.current) firstFocus.current = false;
    else setReload((value) => value + 1);
  }, []));

  const range: { dateFrom?: string; dateTo?: string } = period === "all"
    ? {}
    : wibRange(period, new Date(`${today}T00:00:00+07:00`));
  const { dateFrom, dateTo } = range;
  const filters = Number(status !== "SUCCESS") + Number(period !== "all") + Number(!!source);
  const outletName = outletId ? outlets?.find((outlet) => outlet.id === outletId)?.name ?? "Outlet" : "Semua outlet";
  const periodLabel = period === "all" ? "Semua tanggal" : RANGE_OPTIONS.find((option) => option.value === period)?.label ?? "";
  const reset = () => { setStatus("SUCCESS"); setPeriod("all"); setSource(undefined); };
  const pick = (action: () => void) => () => { action(); setSheet(null); };

  return (
    <Screen title="Riwayat Transaksi" scroll={false} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/home");
    }}>
      <View style={styles.chips}>
        <Chip dropdown selected label={outletName} onPress={() => setSheet("outlet")} testID="chip-outlet" />
        <Chip dropdown selected label={statusLabel[status]} onPress={() => setSheet("status")} testID="chip-status" />
        <Chip dropdown selected label={periodLabel} onPress={() => setSheet("period")} testID="chip-period" />
        <Chip dropdown selected label={source ? sourceLabel[source] : "Semua sumber"} onPress={() => setSheet("source")} testID="chip-source" />
      </View>
      {filters > 0 ? (
        <View style={styles.summary}>
          <AppText variant="caption" color={colors.muted}>{filters} filter aktif</AppText>
          <Pressable onPress={reset} accessibilityRole="button" hitSlop={8} testID="btn-reset-filter">
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Reset</AppText>
          </Pressable>
        </View>
      ) : null}
      <TransactionList key={`${outletId}:${source}:${status}:${dateFrom}:${dateTo}:${reload}`}
        outletId={outletId} source={source} status={status} dateFrom={dateFrom} dateTo={dateTo} today={today}
        header={status !== "PENDING" ? <PendingSection outletId={outletId} source={source} onAll={() => setStatus("PENDING")} /> : null} />

      <BottomSheet visible={sheet === "outlet"} onClose={() => setSheet(null)} title="Outlet">
        <SheetOption label="Semua outlet" selected={!outletId} onPress={pick(() => selectOutlet(null))} />
        {outlets?.map((outlet) => (
          <SheetOption key={outlet.id} label={`${outlet.name}${outlet.status === "INACTIVE" ? " (Nonaktif)" : ""}`}
            selected={outlet.id === outletId} onPress={pick(() => selectOutlet(outlet.id))} />
        ))}
      </BottomSheet>
      <BottomSheet visible={sheet === "status"} onClose={() => setSheet(null)} title="Status">
        {(Object.keys(statusLabel) as Status[]).map((value) => (
          <SheetOption key={value} label={statusLabel[value]} selected={value === status} onPress={pick(() => setStatus(value))} />
        ))}
      </BottomSheet>
      <BottomSheet visible={sheet === "period"} onClose={() => setSheet(null)} title="Periode (WIB)">
        <SheetOption label="Semua tanggal" selected={period === "all"} onPress={pick(() => { setToday(wibDay(new Date())); setPeriod("all"); })} />
        {RANGE_OPTIONS.map((option) => (
          <SheetOption key={option.value} label={option.label} selected={period === option.value}
            onPress={pick(() => { setToday(wibDay(new Date())); setPeriod(option.value); })} />
        ))}
      </BottomSheet>
      <BottomSheet visible={sheet === "source"} onClose={() => setSheet(null)} title="Sumber">
        <SheetOption label="Semua sumber" selected={!source} onPress={pick(() => setSource(undefined))} />
        {SOURCES.map((value) => (
          <SheetOption key={value} label={sourceLabel[value]} selected={source === value} onPress={pick(() => setSource(value))} />
        ))}
      </BottomSheet>
    </Screen>
  );
}

/** QR yang masih menunggu, disematkan di atas daftar tanpa mengganti filter Status (QR-10). */
function PendingSection({ outletId, source, onAll }: { outletId: string | null; source?: Source; onAll: () => void }) {
  const load = useCallback(() => payments.list({ outletId, page: 1, status: "PENDING", source }), [outletId, source]);
  const { value } = usePaymentRequest(load);
  if (!value?.data.length) return null;
  const more = value.meta.totalPages > 1;
  const shown = value.data.slice(0, 3);
  return (
    <View style={styles.pending}>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>Menunggu pembayaran</AppText>
      {shown.map((item) => (
        <FlatRow key={item.id} dot={colors.warning} title={rupiah(item.amount)}
          subtitle={[`${timeWib(item.createdAt)} WIB`, item.outlet?.name].filter(Boolean).join(" · ")}
          link="Buka" onPress={() => openPayment(item)} testID={`pending-${item.id}`} />
      ))}
      {value.data.length > shown.length || more ? (
        <FlatRow icon="list" title={`Lihat semua yang menunggu${more ? "" : ` (${value.data.length})`}`} chevron onPress={onAll} bottomBorder={false} />
      ) : null}
    </View>
  );
}

function dayLabel(day: string, today: string) {
  const yesterday = wibDay(new Date(Date.parse(`${today}T00:00:00+07:00`) - 24 * 60 * 60 * 1000));
  if (day === today) return "Hari ini";
  if (day === yesterday) return "Kemarin";
  return dateLong(`${day}T12:00:00+07:00`, "Asia/Jakarta");
}

function TransactionList({ outletId, source, status, dateFrom, dateTo, today, header }: {
  outletId: string | null; source?: Source; status: Status; dateFrom?: string; dateTo?: string; today: string; header?: ReactNode;
}) {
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

  // Dikelompokkan per tanggal WIB (Hari ini, Kemarin, …).
  const rows = useMemo<Row[]>(() => {
    const result: Row[] = [];
    let last = "";
    for (const item of items) {
      const day = wibDay(new Date(item.createdAt));
      if (day !== last) {
        result.push({ kind: "head", key: `head-${day}`, label: dayLabel(day, today) });
        last = day;
      }
      result.push({ kind: "item", key: item.id, item });
    }
    return result;
  }, [items, today]);

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      refreshing={loading}
      onRefresh={() => void load(1)}
      ListHeaderComponent={<>{header}</>}
      renderItem={({ item: row }) => row.kind === "head" ? (
        <AppText variant="caption" color={colors.muted} style={styles.day}>{row.label}</AppText>
      ) : <TransactionRow item={row.item} />}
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

function TransactionRow({ item }: { item: PaymentDetail }) {
  const meta = [`${timeWib(item.createdAt)} WIB`, item.outlet?.name ?? "—"].join(" · ");
  return (
    <Pressable accessibilityRole="button" onPress={() => openPayment(item)} testID={`trx-${item.id}`}
      accessibilityLabel={`${sourceLabel[item.source]}, ${rupiah(item.amount)}, ${statusLabel[item.status]}, ${meta}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
      <Icon name={item.source === "POS" ? "grid" : "qr"} size={20} color={colors.tealDeep} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} numberOfLines={1}>{sourceLabel[item.source]}</AppText>
        <AppText variant="caption" color={colors.muted} numberOfLines={2}>{meta}</AppText>
      </View>
      <View style={{ alignItems: "flex-end", gap: 2 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{rupiah(item.amount)}</AppText>
        <StatusText status={item.status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Membungkus ke baris berikutnya agar tidak terpotong pada huruf besar (1,5×).
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  summary: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pending: { marginBottom: 8 },
  day: { paddingTop: 14, paddingBottom: 4 },
  row: { minHeight: 64, paddingVertical: 12, gap: 12, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: colors.divider },
});
