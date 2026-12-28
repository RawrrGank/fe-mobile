import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { DateRangeSheet } from "@/components/payments/date-range-sheet";
import { PaymentSearchBar } from "@/components/payments/payment-search-bar";
import { StatusText } from "@/components/payments/status-text";
import { AppText, BalanceToggle, Button, EmptyState, FilterDropdown, FlatRow, Icon, Screen } from "@/components/ui";
import { inOutletOrUnknown, useNeedsReview } from "@/hooks/use-needs-review";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { usePagedList } from "@/hooks/use-paged-list";
import { useApiQuery } from "@/hooks/use-api-query";
import { RANGE_OPTIONS, rangeLabel, wibRange, type RangeKey } from "@/lib/date-range";
import { dateLong, timeWib, wibDay } from "@/lib/format";
import { searchLabel, type PaymentSearch } from "@/lib/payment-search";
import { payments, paymentSearchEnabled, searchPayments, sourceLabel, statusLabel, type PaymentDetail, type Source, type Status } from "@/services/payments";
import { colors, fonts } from "@/theme";

type Period = RangeKey | "all" | { dateFrom: string; dateTo: string };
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
  const [period, setPeriod] = useState<Period>("all");
  const [pickingDate, setPickingDate] = useState(false);
  const [search, setSearch] = useState<PaymentSearch | null>(null);
  const [reload, setReload] = useState(0);
  const { outletId, selectOutlet, outlets, outletName, error: outletError, retry: retryOutlets } = useOutletFilter();
  const [today, setToday] = useState(() => wibDay(new Date()));
  const firstFocus = useRef(true);

  useEffect(() => {
    if (period === "all" || typeof period === "object") return;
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
    : typeof period === "object" ? period
    : wibRange(period, new Date(`${today}T00:00:00+07:00`));
  const { dateFrom, dateTo } = range;
  const filters = Number(status !== "SUCCESS") + Number(period !== "all") + Number(!!source);
  const periodLabel = period === "all" ? "Semua tanggal" : typeof period === "object" ? rangeLabel(period) : RANGE_OPTIONS.find((option) => option.value === period)?.label ?? "";
  const reset = () => { setStatus("SUCCESS"); setPeriod("all"); setSource(undefined); };

  return (
    <Screen title="Riwayat Transaksi" headerRight={<BalanceToggle />} scroll={false} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/home");
    }}>
      <PaymentSearchBar active={!!search} onSearch={setSearch} />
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
        <FilterDropdown label={periodLabel} testID="chip-period" menuLabel="Periode (WIB)" value={typeof period === "object" ? "custom" : period}
          options={[{ value: "all", label: "Semua tanggal" }, ...RANGE_OPTIONS, { value: "custom", label: "Pilih tanggal…" }]}
          onChange={(value) => {
            if (value === "custom") return setPickingDate(true);
            setToday(wibDay(new Date())); setPeriod(value as RangeKey | "all");
          }} />
        <FilterDropdown label={source ? sourceLabel[source] : "Semua sumber"} testID="chip-source" menuLabel="Sumber" value={source ?? "all"}
          options={[{ value: "all", label: "Semua sumber" }, ...SOURCES.map((value) => ({ value, label: sourceLabel[value] }))]}
          onChange={(value) => setSource(value === "all" ? undefined : value as Source)} />
      </View>
      {pickingDate ? <DateRangeSheet value={typeof period === "object" ? period : null} onClose={() => setPickingDate(false)} onChange={setPeriod} /> : null}
      {filters > 0 ? (
        <View style={styles.summary}>
          <AppText variant="caption" color={colors.muted}>{filters} filter aktif</AppText>
          <Pressable onPress={reset} accessibilityRole="button" hitSlop={8} testID="btn-reset-filter">
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>Reset</AppText>
          </Pressable>
        </View>
      ) : null}
      {search ? (
        <SearchResults key={JSON.stringify([search, outletId, source, status, dateFrom, dateTo])} search={search}
          outletId={outletId} source={source} status={status} dateFrom={dateFrom} dateTo={dateTo} today={today}
          onNeedsReview={status === "NEEDS_REVIEW" ? undefined : () => setStatus("NEEDS_REVIEW")} />
      ) : <TransactionList key={`${outletId}:${source}:${status}:${dateFrom}:${dateTo}:${reload}`}
        outletId={outletId} source={source} status={status} dateFrom={dateFrom} dateTo={dateTo} today={today}
        header={<>
          {status !== "NEEDS_REVIEW" ? <NeedsReviewSection outletId={outletId} onAll={() => setStatus("NEEDS_REVIEW")} /> : null}
          {status !== "PENDING" ? <PendingSection outletId={outletId} source={source} onAll={() => setStatus("PENDING")} /> : null}
        </>} />}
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

type ListQuery = { outletId: string | null; source?: Source; status: Status; dateFrom?: string; dateTo?: string };

/** Terbaru di atas, apa pun urutan dari server. */
const visible = (items: PaymentDetail[], status: Status, outletId: string | null) =>
  items.filter(status === "NEEDS_REVIEW" ? inOutletOrUnknown(outletId) : () => true)
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));

/** Dikelompokkan per tanggal WIB (Hari ini, Kemarin, …). */
function groupByDay(items: PaymentDetail[], today: string) {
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
}

const renderRow = ({ item: row }: { item: Row }) => row.kind === "head" ? (
  <AppText variant="caption" color={colors.muted} style={styles.day}>{row.label}</AppText>
) : <TransactionRow item={row.item} />;

function TransactionList({ outletId, source, status, dateFrom, dateTo, today, header }: ListQuery & { today: string; header?: ReactNode }) {
  const load = useCallback(
    // Filter outlet di server menyembunyikan pembayaran yang outletnya belum diketahui (lihat useNeedsReview).
    (page: number) => payments.list({ outletId: status === "NEEDS_REVIEW" ? null : outletId, page, dateFrom, dateTo, status, source }),
    [dateFrom, dateTo, status, source, outletId],
  );
  const list = usePagedList(["payments", "list", outletId, dateFrom, dateTo, status, source], load, (item: PaymentDetail) => item.id);
  const { loading, error, hasNext } = list;
  const rows = useMemo(() => groupByDay(visible(list.items, status, outletId), today), [list.items, outletId, status, today]);

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      refreshing={loading}
      onRefresh={list.refresh}
      ListHeaderComponent={<>{header}</>}
      renderItem={renderRow}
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

/** Halaman yang diperiksa otomatis sebelum meminta persetujuan (20 × 100 transaksi). */
const SCAN_PAGES = 20;

/**
 * Hasil pencarian. Selama backend belum bisa mencari nominal, transaksi diperiksa 100 per halaman di aplikasi:
 * yang cocok langsung tampil, dan "tidak ditemukan" baru ditulis setelah semua halaman diperiksa.
 */
function SearchResults({ search, outletId, source, status, dateFrom, dateTo, today, onNeedsReview }: ListQuery & {
  search: PaymentSearch; today: string; onNeedsReview?: () => void;
}) {
  const byId = search.kind === "id";
  const scanning = search.kind === "amount" && !paymentSearchEnabled;
  const unavailable = search.kind === "reference" && !paymentSearchEnabled;
  const [limit, setLimit] = useState(SCAN_PAGES);
  const load = useCallback(
    async (page: number) => unavailable ? { data: [], meta: { totalPages: 1 } }
      : searchPayments(search, { outletId: status === "NEEDS_REVIEW" ? null : outletId, page, dateFrom, dateTo, status, source }),
    [search, unavailable, dateFrom, dateTo, status, source, outletId],
  );
  // Memuat ulang mengulang semua halaman, jadi hasil dipakai lagi sebentar saat kembali dari detail.
  const list = usePagedList(["payments", "search", search, outletId, dateFrom, dateTo, status, source], load, (item: PaymentDetail) => item.id, { staleTime: 60_000 });
  const { loading, error, hasNext, pageCount, loadMore } = list;
  const next = scanning && hasNext && !loading && !error && pageCount < limit;
  useEffect(() => { if (next) loadMore(); }, [next, pageCount, loadMore]);

  const items = useMemo(() => byId ? list.items : visible(list.items, status, outletId), [byId, list.items, outletId, status]);
  const rows = useMemo(() => groupByDay(items, today), [items, today]);
  const busy = loading || next;
  const done = !busy && !error && !hasNext;

  if (unavailable) {
    return <EmptyState icon="search" title="Nomor referensi belum bisa dicari"
      subtitle="Cari dengan nominal dan tanggal, lalu cocokkan nomor referensinya di detail transaksi. ID transaksi lengkap juga bisa dicari." />;
  }
  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      refreshing={false}
      onRefresh={list.refresh}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={items.length ? (
        <AppText variant="caption" color={colors.muted} accessibilityLiveRegion="polite" testID="search-summary">
          {`${done || !list.total ? items.length : list.total} transaksi cocok dengan ${searchLabel(search)}`}
        </AppText>
      ) : undefined}
      renderItem={renderRow}
      ListEmptyComponent={done ? (
        <EmptyState icon="search" title={`Tidak ada transaksi ${byId ? "dengan" : `${statusLabel[status]} untuk`} ${searchLabel(search)}`}
          subtitle={byId ? "Periksa lagi ID transaksinya." : "Coba ubah tanggal, status, atau outlet. Riwayat memuat 6 bulan terakhir."}
          action={!byId && onNeedsReview ? <Button title="Cari di Dalam pemeriksaan" variant="link" style={{ alignSelf: "center" }} onPress={onNeedsReview} testID="btn-search-review" /> : undefined} />
      ) : undefined}
      ListFooterComponent={
        <View style={{ gap: 8, paddingVertical: 12 }}>
          {busy ? <>
            <ActivityIndicator color={colors.tealDark} accessibilityLabel="Mencari transaksi" />
            {scanning ? <AppText variant="caption" color={colors.muted} center>Memeriksa transaksi yang lebih lama…</AppText> : null}
          </> : null}
          {error ? <>
            <AppText color={colors.danger}>{error}</AppText>
            <Button title="Coba Lagi" variant="outline" onPress={list.retry} />
          </> : null}
          {!busy && !error && hasNext ? (
            <Button title={scanning ? "Cari di transaksi lebih lama" : "Muat Lebih Banyak"} variant="outline"
              onPress={scanning ? () => setLimit((value) => value + SCAN_PAGES) : loadMore} />
          ) : null}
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
