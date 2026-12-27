import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { StatusText } from "@/components/payments/status-text";
import { AppText, BalanceToggle, Button, EmptyState, FilterDropdown, FlatRow, Icon, Screen } from "@/components/ui";
import { inOutletOrUnknown, useNeedsReview } from "@/hooks/use-needs-review";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { usePagedList } from "@/hooks/use-paged-list";
import { useApiQuery } from "@/hooks/use-api-query";
import { RANGE_OPTIONS, wibRange, type RangeKey } from "@/lib/date-range";
import { dateLong, timeWib, wibDay } from "@/lib/format";
import { payments, sourceLabel, statusLabel, type PaymentDetail, type Source, type Status } from "@/services/payments";
import { colors, fonts } from "@/theme";

type Row = { kind: "head"; key: string; label: string } | { kind: "item"; key: string; item: PaymentDetail };

const SOURCES: Source[] = ["STATIC_QRIS", "TERIMA_PEMBAYARAN", "POS"];
const openPayment = (item: Pick<PaymentDetail, "id" | "status">) =>
  item.status === "PENDING"
    ? router.push({ pathname: "/qr/[id]", params: { id: item.id } })
    : router.push({ pathname: "/transactions/[id]", params: { id: item.id } });

export default function Transactions() {
  const { status: initialStatus } = useLocalSearchParams<{ status?: string }>();
  const [source, setSource] = useState<Source>();
  const [status, setStatus] = useState<Status>(initialStatus === "PENDING" || initialStatus === "NEEDS_REVIEW" ? initialStatus : "SUCCESS");
  const [period, setPeriod] = useState<RangeKey | "all">("all");
  const [reload, setReload] = useState(0);
  const { outletId, selectOutlet, outlets, outletName, error: outletError, retry: retryOutlets } = useOutletFilter();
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
  const periodLabel = period === "all" ? "Semua tanggal" : RANGE_OPTIONS.find((option) => option.value === period)?.label ?? "";
  const reset = () => { setStatus("SUCCESS"); setPeriod("all"); setSource(undefined); };

  return (
    <Screen title="Riwayat Transaksi" headerRight={<BalanceToggle />} scroll={false} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/home");
    }}>
      <View style={styles.chips}>
        <FilterDropdown label={outletName} testID="chip-outlet" menuLabel="Outlet" value={outletId ?? "all"}
          options={[{ value: "all", label: "Semua outlet" }, ...(outlets ?? []).map((outlet) => (
            { value: outlet.id, label: `${outlet.name}${outlet.status === "INACTIVE" ? " (Nonaktif)" : ""}` }
          ))]}
          onChange={(id) => selectOutlet(id === "all" ? null : id)}
          footer={outletError ? <EmptyState title={outletError} action={<Button title="Coba lagi" onPress={retryOutlets} />} />
            : !outlets ? <ActivityIndicator accessibilityLabel="Memuat outlet" /> : null} />
        <FilterDropdown label={statusLabel[status]} testID="chip-status" menuLabel="Status" value={status}
          options={(Object.keys(statusLabel) as Status[]).map((value) => ({ value, label: statusLabel[value] }))}
          onChange={(value) => setStatus(value as Status)} />
        <FilterDropdown label={periodLabel} testID="chip-period" menuLabel="Periode (WIB)" value={period}
          options={[{ value: "all", label: "Semua tanggal" }, ...RANGE_OPTIONS]}
          onChange={(value) => { setToday(wibDay(new Date())); setPeriod(value as RangeKey | "all"); }} />
        <FilterDropdown label={source ? sourceLabel[source] : "Semua sumber"} testID="chip-source" menuLabel="Sumber" value={source ?? "all"}
          options={[{ value: "all", label: "Semua sumber" }, ...SOURCES.map((value) => ({ value, label: sourceLabel[value] }))]}
          onChange={(value) => setSource(value === "all" ? undefined : value as Source)} />
      </View>
      {filters > 0 ? (
        <View style={styles.summary}>
          <AppText variant="caption" color={colors.muted}>{filters} filter aktif</AppText>
          <Pressable onPress={reset} accessibilityRole="button" hitSlop={8} testID="btn-reset-filter">
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>Reset</AppText>
          </Pressable>
        </View>
      ) : null}
      <TransactionList key={`${outletId}:${source}:${status}:${dateFrom}:${dateTo}:${reload}`}
        outletId={outletId} source={source} status={status} dateFrom={dateFrom} dateTo={dateTo} today={today}
        header={<>
          {status !== "NEEDS_REVIEW" ? <NeedsReviewSection outletId={outletId} onAll={() => setStatus("NEEDS_REVIEW")} /> : null}
          {status !== "PENDING" ? <PendingSection outletId={outletId} source={source} onAll={() => setStatus("PENDING")} /> : null}
        </>} />
    </Screen>
  );
}

const outletLabel = (item: PaymentDetail) => item.outlet?.name ?? (item.status === "NEEDS_REVIEW" ? "Outlet belum diketahui" : "—");

/** Uang masuk yang tidak cocok dengan tagihan, disematkan tanpa mengganti filter Status bawaan (QR-10). */
function NeedsReviewSection({ outletId, onAll }: { outletId: string | null; onAll: () => void }) {
  const money = useMoney();
  const { items, count } = useNeedsReview(outletId);
  if (!items.length) return null;
  return (
    <View style={styles.pending}>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>Perlu ditinjau</AppText>
      {items.slice(0, 3).map((item) => (
        <FlatRow key={item.id} dot={colors.danger} title={money(item.amount)}
          subtitle={[`${dateLong(item.createdAt, "Asia/Jakarta")}, ${timeWib(item.createdAt)} WIB`, outletLabel(item)].join(" · ")}
          link="Buka" onPress={() => openPayment(item)} testID={`review-${item.id}`} />
      ))}
      {items.length > 3 ? <FlatRow icon="list" title={`Lihat semua yang perlu ditinjau (${count})`} chevron onPress={onAll} bottomBorder={false} /> : null}
    </View>
  );
}

/** QR yang masih menunggu, disematkan di atas daftar tanpa mengganti filter Status (QR-10). */
function PendingSection({ outletId, source, onAll }: { outletId: string | null; source?: Source; onAll: () => void }) {
  const money = useMoney();
  const { value } = useApiQuery(["payments", "pending", outletId, source], () => payments.list({ outletId, page: 1, status: "PENDING", source }));
  if (!value?.data.length) return null;
  const more = value.meta.totalPages > 1;
  const shown = value.data.slice(0, 3);
  return (
    <View style={styles.pending}>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>Menunggu pembayaran</AppText>
      {shown.map((item) => (
        <FlatRow key={item.id} dot={colors.warning} title={money(item.amount)}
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
  const load = useCallback(
    // Filter outlet di server menyembunyikan pembayaran yang outletnya belum diketahui (lihat useNeedsReview).
    (page: number) => payments.list({ outletId: status === "NEEDS_REVIEW" ? null : outletId, page, dateFrom, dateTo, status, source }),
    [dateFrom, dateTo, status, source, outletId],
  );
  const list = usePagedList(["payments", "list", outletId, dateFrom, dateTo, status, source], load, (item: PaymentDetail) => item.id);
  const { loading, error, hasNext } = list;
  // Terbaru di atas, apa pun urutan dari server.
  const items = useMemo(() => list.items.filter(status === "NEEDS_REVIEW" ? inOutletOrUnknown(outletId) : () => true).sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)), [list.items, outletId, status]);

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
      onRefresh={list.refresh}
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
            <Button title="Coba Lagi" variant="outline" onPress={list.retry} />
          </> : null}
          {!loading && hasNext && <Button title="Muat Lebih Banyak" variant="outline" onPress={list.loadMore} />}
        </View>
      }
    />
  );
}

function TransactionRow({ item }: { item: PaymentDetail }) {
  const money = useMoney();
  const meta = [`${timeWib(item.createdAt)} WIB`, outletLabel(item)].join(" · ");
  return (
    <Pressable accessibilityRole="button" onPress={() => openPayment(item)} testID={`trx-${item.id}`}
      accessibilityLabel={`${sourceLabel[item.source]}, ${money(item.amount)}, ${statusLabel[item.status]}, ${meta}`}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
      <Icon name={item.source === "POS" ? "grid" : "qr"} size={20} color={colors.tealDeep} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} numberOfLines={1}>{sourceLabel[item.source]}</AppText>
        <AppText variant="caption" color={colors.muted} numberOfLines={2}>{meta}</AppText>
      </View>
      <View style={{ alignItems: "flex-end", gap: 2 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{money(item.amount)}</AppText>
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
