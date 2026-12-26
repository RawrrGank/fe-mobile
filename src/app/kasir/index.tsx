import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useMoney } from "@/hooks/use-money";
import { useOutlets } from "@/hooks/use-outlets";
import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { ManualQris } from "@/components/payments/qris";
import { CartLines } from "@/components/pos/cart-lines";
import { OrderRow } from "@/components/pos/order-row";
import { OrderDateFilter, ProductCover, type OrderDateFilterValue } from "@/components/pos";
import { BalanceToggle, AppText, BottomSheet, Button, Chip, ChipRow, EmptyState, FlatRow, Icon, Logo, PagedFooter, QrisFab, Segmented, SheetOption, SummaryCard } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { useApiQuery } from "@/hooks/use-api-query";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { wibRange } from "@/lib/date-range";
import { firstName, rupiah } from "@/lib/format";
import { useMock } from "@/services/http";
import { kasirSummary } from "@/services/kasir-summary";
import { orders, orderStatusLabel, type OrderStatus, type OrderSummary } from "@/services/orders";
import { pos, type Product } from "@/services/pos";
import { cartTotals, useCart } from "@/store/cart-store";
import { isCashier, useAuthStore } from "@/store/session-store";
import { colors, fonts, radius, shadow } from "@/theme";

type View_ = "catalog" | "amount" | "history";
type HistoryFilters = { date: OrderDateFilterValue; status: OrderStatus | "all" };
const TABLET = 768;

/** Mode Kasir — prototype `M.khome` + `M.dyncat` (POS-01/02/13/15/16). Part 5 Arah A. */
export default function Kasir() {
  const user = useAuthStore((s) => s.user);
  const cashier = isCashier(user);
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED") && !cashier;
  const logout = useLogout();
  const selection = useOutletStore((state) => state.checkoutOutletId);
  const select = useOutletStore((state) => state.selectCheckout);
  const { value: active, error: outletError, retry } = useOutlets("ACTIVE", !cashier);
  const outlet = cashier ? user?.outlet : active?.find((item) => item.id === selection) ?? (active?.length === 1 ? active[0] : undefined);
  const canUseNominal = !cashier || useMock;
  const { width } = useWindowDimensions();
  const tablet = width >= TABLET;
  const [view, setView] = useState<View_>("catalog");
  const [historyFilters, setHistoryFilters] = useState<HistoryFilters>({ date: "today", status: "all" });
  const [outletSheet, setOutletSheet] = useState(false);
  const cartCount = useCart((s) => cartTotals(s.items).count);
  const { view: viewParam, t: viewStamp } = useLocalSearchParams<{ view?: string; t?: string }>();
  const nominal = view === "amount";

  // T-6: "Transaksi baru" kembali ke instance katalog ini lewat parameter, bukan membuat layar baru.
  const [seenStamp, setSeenStamp] = useState(viewStamp);
  if (viewStamp !== seenStamp) {
    setSeenStamp(viewStamp);
    if (viewParam === "catalog") setView("catalog");
  }

  const exit = () => (router.canGoBack() ? router.back() : router.replace("/pos"));
  const role = cashier ? "Kasir" : "Pemilik";
  const subtitle = [role, user?.fullName ? firstName(user.fullName) : null, outlet?.code].filter(Boolean).join(" · ");
  const options = [
    { value: "catalog" as const, label: "Katalog", testID: "tab-kasir-catalog" },
    ...(canUseNominal ? [{ value: "amount" as const, label: "Nominal", testID: "tab-kasir-amount" }] : []),
    { value: "history" as const, label: "Riwayat", testID: "tab-kasir-history" },
  ];
  const staticQris = outlet && !suspended ? (
    <QrisFab
      label="QRIS Statis"
      onPress={() => router.push({ pathname: "/kasir/qris", params: { outletId: outlet.id } })}
      testID="btn-kasir-static-qris"
    />
  ) : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <Logo />
        <View style={styles.headerActions}>
          <Pressable style={styles.iconBtn} onPress={() => router.push("/kasir/profile")} accessibilityRole="button" accessibilityLabel="Profil" testID="btn-kasir-profile">
            <Icon name="user" size={22} />
          </Pressable>
          {cashier ? (
            <Pressable style={styles.iconBtn} onPress={() => void logout()} accessibilityRole="button" accessibilityLabel="Keluar" testID="btn-kasir-logout">
              <Icon name="out" size={22} />
            </Pressable>
          ) : (
            <Pressable style={styles.iconBtn} onPress={exit} accessibilityRole="button" accessibilityLabel="Keluar dari mode Kasir" testID="btn-kasir-exit">
              <Icon name="x" size={22} />
            </Pressable>
          )}
        </View>
      </View>
      <Pressable style={styles.outletBtn} disabled={cashier} onPress={() => setOutletSheet(true)} accessibilityRole={cashier ? "text" : "button"}
        accessibilityLabel={cashier ? undefined : `Outlet ${outlet?.name ?? "belum dipilih"}. Ketuk untuk mengganti outlet`} testID="btn-kasir-outlet">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 17, flexShrink: 1 }} numberOfLines={1}>{outlet?.name ?? (cashier ? "Outlet belum dimuat" : "Pilih outlet")}</AppText>
          {!cashier ? <Icon name="down" size={18} /> : null}
        </View>
        <AppText variant="caption" color={colors.muted} numberOfLines={1}>{subtitle}</AppText>
      </Pressable>

      {outlet && !suspended && view === "catalog" ? (
        <View style={{ paddingHorizontal: 16, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {cashier ? <Button title="Stok masuk" size="sm" variant="outline" icon="plus" onPress={() => router.push("/kasir/stock")} /> : null}
          <Button title="Pindai QR pelanggan" size="sm" variant="outline" icon="qr"
            onPress={() => router.push({ pathname: "/qris-cpm", params: { outletId: outlet.id } })} />
        </View>
      ) : null}
      <Segmented<View_> style={styles.segment} value={view} onChange={setView} options={options} label="Tampilan Mode Kasir" />

      {!cashier && !outlet ? (
        outletError ? <EmptyState title={outletError} action={<Button title="Coba lagi" onPress={retry} />} />
          : !active ? <ActivityIndicator accessibilityLabel="Memuat outlet" />
          : view !== "history" ? <EmptyState icon="store" title="Pilih outlet untuk mulai berjualan" action={<Button title="Pilih outlet" onPress={() => setOutletSheet(true)} />} /> : null
      ) : null}
      {view !== "history" && suspended ? <EmptyState title={suspendedMessage} /> : null}
      {view === "catalog" && outlet && !suspended && <Catalog key={outlet.id} outletId={cashier ? undefined : outlet.id} tablet={tablet} width={width} staticQris={staticQris} />}
      <View style={nominal ? styles.nominal : styles.hidden}>
        {outlet && !suspended && canUseNominal ? <ManualQris embedded visible={nominal} lockedOutletId={outlet.id} /> : null}
      </View>
      {view === "history" && (cashier || outlet) ? (
        <History showCashier={!cashier} outletId={cashier ? undefined : outlet?.id} staticQris={staticQris}
          filters={historyFilters} onFiltersChange={setHistoryFilters} />
      ) : null}

      {/* ganti outlet (Pemilik); keranjang dikosongkan karena stok dan harga mengikuti outlet */}
      <BottomSheet visible={outletSheet} onClose={() => setOutletSheet(false)} title="Pilih outlet">
        {cartCount > 0 ? <AppText variant="caption" color={colors.muted}>Mengganti outlet mengosongkan keranjang ({cartCount} item).</AppText> : null}
        {outletError ? <EmptyState title={outletError} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
        {!active && !outletError ? <ActivityIndicator /> : null}
        {active?.map((item) => (
          <SheetOption key={item.id} label={`${item.name} · ${item.code}`} selected={item.id === outlet?.id} onPress={() => {
            if (item.id !== outlet?.id) {
              useCart.getState().clear();
              select(item.id);
            }
            setOutletSheet(false);
          }} />
        ))}
      </BottomSheet>
    </SafeAreaView>
  );
}

function Catalog({ tablet, width, staticQris, outletId }: { outletId?: string; tablet: boolean; width: number; staticQris: ReactNode }) {
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const { value: categories = [], retry: retryCategories } = useApiQuery(["pos", "kasir-categories", outletId], () => pos.categories(outletId));
  const seen = useRef(false);
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const change = useCart((s) => s.change);
  const totals = cartTotals(items);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);

  const load = useCallback(
    (page: number) => pos.products({ page, size: 60, active: true, search, outletId, categoryId: categoryId === "all" ? undefined : categoryId }),
    [search, categoryId, outletId],
  );
  const list = usePagedList(["kasir-products", outletId, search, categoryId], load, (item: Product) => item.id);
  const refreshProducts = list.refresh;
  const productsPull = usePullRefresh(refreshProducts);

  useFocusEffect(useCallback(() => {
    // Stock changes after each checkout; refresh the grid when coming back.
    if (seen.current) {
      refreshProducts();
      retryCategories();
    }
    seen.current = true;
  }, [refreshProducts, retryCategories]));
  const gridWidth = tablet ? width * 0.62 : width;
  const columns = Math.max(2, Math.floor((gridWidth - 32) / 170));
  const inCart = (id: string) => items.find((item) => item.productId === id)?.quantity ?? 0;

  const grid = (
    <View style={{ flex: 1, paddingHorizontal: 16, gap: 10 }}>
      <View style={styles.search}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput value={term} onChangeText={setTerm} placeholder="Cari produk" placeholderTextColor={colors.placeholder}
          style={styles.input} accessibilityLabel="Cari produk" autoCorrect={false} />
      </View>
      <ChipRow value={categoryId} onChange={setCategoryId}
        options={[{ value: "all", label: "Semua" }, ...categories.map((item) => ({ value: item.id, label: item.name }))]} />
      <FlatList
        key={columns}
        data={list.items}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: 10 }}
        contentContainerStyle={[styles.gridContent, staticQris ? styles.qrisClearance : undefined]}
        keyboardShouldPersistTaps="handled"
        refreshing={productsPull.refreshing}
        onRefresh={productsPull.onRefresh}
        renderItem={({ item }) => {
          const stock = item.unlimitedStock ? undefined : item.stockCurrent ?? 0;
          const out = stock !== undefined && stock <= 0;
          const qty = inCart(item.id);
          const full = stock !== undefined && qty >= stock;
          return (
            <View style={[styles.tile, { flex: 1 / columns }, qty > 0 && styles.tileOn, out && styles.tileOut]}>
              <Pressable
                onPress={() => add({ productId: item.id, name: item.name, price: item.sellPrice, max: stock })}
                disabled={out || full}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${rupiah(item.sellPrice)}${out ? ", habis" : ""}`}
                accessibilityState={{ disabled: out || full }}
                style={({ pressed }) => [styles.tileContent, pressed && { opacity: 0.8 }]}
                testID={`tile-${item.id}`}
              >
                <View style={styles.tileAvatar}>
                  <AppText style={{ fontFamily: fonts.extrabold, fontSize: 18 }} color={out ? colors.disabledText : colors.tealDeep}>
                    {item.name.slice(0, 1).toUpperCase()}
                  </AppText>
                  <ProductCover images={item.images} dimmed={out} />
                </View>
                <AppText variant="bodyStrong" numberOfLines={2} color={out ? colors.disabledText : colors.ink} style={{ minHeight: 40 }}>
                  {item.productType === "BUNDLE" ? `Paket · ${item.name}` : item.name}
                </AppText>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={out ? colors.disabledText : colors.ink}>{rupiah(item.sellPrice)}</AppText>
                <AppText variant="caption" color={out ? colors.danger : colors.muted}>
                  {out ? "Habis" : stock === undefined ? "Tanpa stok" : `Stok ${stock}`}
                </AppText>
            </Pressable>
              {qty > 0 && (
                <View style={styles.qtyControls}>
                  <Pressable
                    onPress={() => change(item.id, -1)}
                    accessibilityRole="button"
                    accessibilityLabel={qty === 1 ? `Hapus ${item.name} dari keranjang` : `Kurangi jumlah ${item.name}`}
                    style={styles.qtyMinus}
                    testID={`tile-minus-${item.id}`}
                  >
                    <Icon name="minus" size={18} color={colors.tealDeep} />
                    </Pressable>
                  <View style={styles.qtyBadge}>
                    <AppText style={{ fontFamily: fonts.bold, fontSize: 12 }} color={colors.white}>{qty}</AppText>
                </View>
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={!list.loading && !list.error ? (
          <EmptyState icon="box" title={search || categoryId !== "all" ? "Produk tidak ditemukan" : "Katalog masih kosong"}
            subtitle="Hanya produk aktif yang tampil di mode Kasir." />
        ) : undefined}
        ListFooterComponent={<PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />}
      />
      {staticQris}
    </View>
  );

  if (tablet) {
    // POS-15: layout tablet — katalog di kiri, keranjang di kanan.
    return (
      <View style={{ flex: 1, flexDirection: "row" }}>
        {grid}
        <View style={styles.panel}>
          <AppText variant="h2">Keranjang</AppText>
          <View style={{ flex: 1 }}>
            <FlatList data={[0]} keyExtractor={String} renderItem={() => <CartLines />} />
          </View>
          <View style={styles.panelTotal}>
            <AppText color={colors.muted}>{totals.count} item</AppText>
            <AppText style={{ fontFamily: fonts.extrabold, fontSize: 20 }}>{rupiah(totals.gross)}</AppText>
          </View>
          <Button title="Checkout" disabled={!totals.count} onPress={() => router.push("/kasir/checkout")} testID="btn-checkout" />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {grid}
      {totals.count ? (
        <View style={styles.cbar}>
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color={colors.white}>{totals.count} item</AppText>
            <AppText style={{ fontFamily: fonts.extrabold, fontSize: 18 }} color={colors.white}>{rupiah(totals.gross)}</AppText>
          </View>
          <Button title="Checkout" onPress={() => router.push("/kasir/checkout")} style={{ paddingHorizontal: 28 }} testID="btn-checkout" />
        </View>
      ) : null}
    </View>
  );
}

const STATUS_OPTIONS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua status" },
  { value: "PAID", label: orderStatusLabel.PAID },
  { value: "PENDING", label: "Menunggu bayar" },
  { value: "CANCELLED", label: orderStatusLabel.CANCELLED },
  { value: "EXPIRED", label: orderStatusLabel.EXPIRED },
  { value: "REFUNDED", label: orderStatusLabel.REFUNDED },
];

function History({ showCashier, outletId, staticQris, filters, onFiltersChange }: {
  showCashier: boolean;
  outletId?: string;
  staticQris: ReactNode;
  filters: HistoryFilters;
  onFiltersChange: (filters: HistoryFilters) => void;
}) {
  const { date: dateFilter, status } = filters;
  const [statusSheet, setStatusSheet] = useState(false);
  const seen = useRef(false);

  const load = useCallback(
    (page: number) => {
      const dates = typeof dateFilter !== "string" ? dateFilter : dateFilter === "all" ? {} : wibRange(dateFilter);
      return orders.list({ outletId, page, ...dates, status: status === "all" ? undefined : status });
    },
    [dateFilter, status, outletId],
  );
  const list = usePagedList(["kasir-orders", outletId, dateFilter, status], load, (item: OrderSummary) => item.id);
  const refreshOrders = list.refresh;
  const money = useMoney();
  const { retry: refreshSummary, refresh: reloadSummary, value: summary, error: summaryError } = useApiQuery(["kasir-summary", !showCashier, outletId], () => kasirSummary(!showCashier, outletId));

  useFocusEffect(useCallback(() => {
    if (seen.current) {
      refreshOrders();
      refreshSummary();
    }
    seen.current = true;
  }, [refreshSummary, refreshOrders]));

  const ordersPull = usePullRefresh(refreshOrders, reloadSummary);

  const pending = summary?.pending ?? 0;
  const mine = summary?.mine;
  // "Lihat ›" menyaring daftar ke order QR yang menunggu bayar hari ini (sama dengan hitungan di kartu).
  const showPending = () => onFiltersChange({ date: "today", status: "PENDING" });

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, gap: 10 }}>
      <FlatList
        data={list.items}
        contentContainerStyle={staticQris ? styles.qrisClearance : undefined}
        keyExtractor={(item) => item.id}
        refreshing={ordersPull.refreshing}
        onRefresh={ordersPull.onRefresh}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.historyHeader}>
            <SummaryCard
              top={
                <>
                  <AppText variant="small">{showCashier ? "Hari ini · semua kasir" : "Hari ini · transaksimu"}</AppText>
                  <BalanceToggle style={styles.balanceToggle} />
                  <AppText variant="h1">{summary ? money(summary.today.amount) : "—"}</AppText>
                  <View style={styles.okLine}>
                    <Icon name="check" size={14} color={colors.ink} strokeWidth={3} />
                    <AppText variant="caption" weight="semibold">
                      {summary ? `${summary.today.count} transaksi berhasil` : "Transaksi berhasil"}
                    </AppText>
                  </View>
                </>
              }
              bottom={mine || pending > 0 ? (
                <View style={styles.split}>
                  {mine ? (
                    <View style={[styles.splitCell, pending > 0 && styles.splitDivider]}>
                      <AppText variant="caption" color={colors.muted}>Kamu · QRIS</AppText>
                      <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{money(mine.amount)} · {mine.count} trx</AppText>
                    </View>
                  ) : null}
                  {pending > 0 ? (
                    <Pressable style={styles.splitCell} onPress={showPending} accessibilityRole="button"
                      accessibilityLabel={`Menunggu bayar, ${pending} QR. Lihat daftar`} testID="btn-pending-filter">
                      <View style={styles.pendingLine}>
                        <View style={styles.pendingDot} />
                        <AppText variant="caption" color={colors.muted}>Menunggu bayar</AppText>
                      </View>
                      <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{pending} QR · Lihat ›</AppText>
                    </Pressable>
                  ) : null}
                </View>
              ) : undefined}
            />
            {summaryError ? <FlatRow dot={colors.danger} title="Ringkasan gagal dimuat" link="Coba lagi" onPress={refreshSummary} bottomBorder={false} /> : null}
            <View style={styles.filters}>
              <OrderDateFilter chip value={dateFilter} onChange={(date) => onFiltersChange({ ...filters, date })} />
              <Chip dropdown selected label={STATUS_OPTIONS.find((option) => option.value === status)?.label ?? "Semua status"}
                onPress={() => setStatusSheet(true)} testID="chip-status-filter" />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <OrderRow order={item} showCashier={showCashier} onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id: item.id } })} />
        )}
        ListEmptyComponent={!list.loading && !list.error ? <EmptyState icon="receipt" title="Belum ada transaksi" /> : undefined}
        ListFooterComponent={<PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />}
      />
      {staticQris}
      <BottomSheet visible={statusSheet} onClose={() => setStatusSheet(false)} title="Status transaksi">
        {STATUS_OPTIONS.map((option) => (
          <SheetOption key={option.value} label={option.label} selected={option.value === status}
            onPress={() => { onFiltersChange({ ...filters, status: option.value }); setStatusSheet(false); }} />
        ))}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  balanceToggle: { position: "absolute", top: 0, right: 0 },
  nominal: { flex: 1 },
  hidden: { display: "none" },
  safe: { flex: 1, backgroundColor: colors.white },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 16, paddingRight: 6, paddingTop: 6 },
  headerActions: { flexDirection: "row", alignItems: "center" },
  outletBtn: { alignSelf: "flex-start", maxWidth: "100%", minHeight: 44, justifyContent: "center", paddingHorizontal: 16, marginBottom: 6 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  segment: { marginHorizontal: 16, marginBottom: 12 },
  gridContent: { gap: 10, paddingBottom: 16 },
  qrisClearance: { paddingBottom: 104 },
  historyHeader: { gap: 10, paddingBottom: 10 },
  okLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  split: { flexDirection: "row" },
  splitCell: { flex: 1, paddingVertical: 10, paddingHorizontal: 16, gap: 2 },
  splitDivider: { borderRightWidth: 1, borderRightColor: colors.borderSoft },
  pendingLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  pendingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.warning },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 14 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text, paddingVertical: 0 },
  tile: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg },
  tileOn: { borderColor: colors.teal, borderWidth: 2 },
  tileContent: { flex: 1, padding: 11, gap: 4 },
  tileOut: { backgroundColor: colors.surface },
  tileAvatar: { width: 44, height: 44, borderRadius: 12, overflow: "hidden", backgroundColor: colors.tealSoft, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  qtyControls: { position: "absolute", top: 4, right: 8, flexDirection: "row", alignItems: "center" },
  qtyMinus: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  qtyBadge: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: colors.tealDark, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  cbar: {
    marginHorizontal: 12, marginBottom: 12, flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: colors.dark, borderRadius: radius.xl, paddingVertical: 10, paddingLeft: 18, paddingRight: 10, ...shadow.floating,
  },
  panel: { width: "38%", borderLeftWidth: 1, borderLeftColor: colors.divider, padding: 16, gap: 10 },
  panelTotal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10 },
});
