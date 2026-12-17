import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OutletSelect } from "@/components/outlets";
import { useOutlets } from "@/hooks/use-outlets";
import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { ManualQris } from "@/components/payments/qris";
import { CartLines } from "@/components/pos/cart-lines";
import { OrderRow } from "@/components/pos/order-row";
import { OrderDateFilter, ProductCover, type OrderDateFilterValue } from "@/components/pos";
import { AppText, Button, ChipRow, EmptyState, Icon, Logo, PagedFooter } from "@/components/ui";
import { useLogout } from "@/hooks/use-logout";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { usePagedList } from "@/hooks/use-paged-list";
import { wibRange } from "@/lib/date-range";
import { rupiah } from "@/lib/format";
import { useMock } from "@/services/http";
import { kasirSummary } from "@/services/kasir-summary";
import { orders, type OrderStatus, type OrderSummary } from "@/services/orders";
import { pos, type Category, type Product } from "@/services/pos";
import { cartTotals, useCart } from "@/store/cart-store";
import { isCashier, useSession } from "@/store/session-store";
import { colors, fonts, radius, shadow } from "@/theme";

type Tab = "pos" | "history";
const TABLET = 768;

/** Mode Kasir — prototype `M.khome` + `M.dyncat` (POS-01/02/13/15/16). */
export default function Kasir() {
  const user = useSession((s) => s.user);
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
  const [tab, setTab] = useState<Tab>("pos");
  const [mode, setMode] = useState<"catalog" | "amount">("catalog");
  const nominal = tab === "pos" && mode === "amount";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <Logo />
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable style={styles.iconBtn} onPress={() => router.push("/kasir/profile")} accessibilityRole="button" accessibilityLabel="Profil" testID="btn-kasir-profile">
            <Icon name="user" size={22} />
          </Pressable>
          {cashier ? (
            // POS-16: logout selalu terlihat agar pergantian kasir cepat.
            <Pressable style={styles.iconBtn} onPress={() => void logout()} accessibilityRole="button" accessibilityLabel="Keluar" testID="btn-kasir-logout">
              <Icon name="out" size={22} />
            </Pressable>
          ) : (
            <Pressable style={styles.iconBtn} onPress={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
              accessibilityRole="button" accessibilityLabel="Keluar dari mode Kasir" testID="btn-kasir-exit">
              <Icon name="x" size={22} />
            </Pressable>
          )}
        </View>
      </View>
      <View style={styles.greet}>
        <AppText style={{ fontFamily: fonts.semibold, fontSize: 16 }} numberOfLines={1}>Hai, {user?.fullName.split(" ")[0]}!</AppText>
        <View style={styles.roleTag}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 11 }} color={colors.limeInk}>{cashier ? "Kasir" : "Pemilik · Mode Kasir"}</AppText>
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        {cashier ? <AppText variant="caption">{outlet ? `${outlet.name} · ${outlet.code}` : "Masuk kembali untuk memuat outlet."}</AppText>
          : <OutletSelect items={active} value={outlet?.id ?? null} onChange={select} error={outletError} retry={retry} />}
      </View>
      <View style={styles.seg} accessibilityRole="tablist">
        {([["pos", "POS"], ["history", "Riwayat"]] as const).map(([key, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={[styles.segBtn, tab === key && styles.segOn]}
            accessibilityRole="tab" accessibilityState={{ selected: tab === key }} testID={`tab-kasir-${key}`}>
            <AppText style={{ fontFamily: tab === key ? fonts.bold : fonts.regular, fontSize: 14 }} color={tab === key ? colors.ink : colors.muted}>{label}</AppText>
          </Pressable>
        ))}
      </View>
      {tab === "pos" && suspended ? <EmptyState title={suspendedMessage} /> : null}
      {tab === "pos" && outlet && !suspended && (
        <View style={styles.modeRow}>
          <View style={[styles.seg, styles.modeSeg]} accessibilityRole="tablist" accessibilityLabel="Cara membuat tagihan">
            {([["catalog", "Katalog"], ["amount", "Nominal"]] as const).map(([key, label]) => (
              <Pressable key={key} onPress={() => setMode(key)} style={[styles.segBtn, mode === key && styles.segOn]}
                accessibilityRole="tab" accessibilityState={{ selected: mode === key }} testID={`tab-kasir-${key}`}>
                <AppText variant="small" weight={mode === key ? "bold" : "regular"}>{label}</AppText>
              </Pressable>
            ))}
          </View>
          <Button title="QRIS Statis" icon="qr" variant="outline" style={styles.staticButton} onPress={() => router.push({ pathname: "/kasir/qris", params: { outletId: outlet.id } })} />
        </View>
      )}
      {tab === "pos" && outlet && !suspended && mode === "catalog" && <Catalog tablet={tablet} width={width} />}
      <View style={nominal ? styles.nominal : styles.hidden}>
        {outlet && !suspended && canUseNominal ? <ManualQris embedded visible={nominal} lockedOutletId={outlet.id} /> : null}
        {nominal && outlet && !suspended && !canUseNominal ? (
          <EmptyState icon="qr" title="QRIS nominal belum tersedia untuk kasir"
            subtitle="Pilih produk dari katalog untuk menerima pembayaran QRIS."
            action={<Button title="Buka katalog" onPress={() => setMode("catalog")} />} />
        ) : null}
      </View>
      {tab === "history" && <History showCashier={!cashier} outletId={cashier ? undefined : outlet?.id} />}
    </SafeAreaView>
  );
}

function Catalog({ tablet, width }: { tablet: boolean; width: number }) {
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [categories, setCategories] = useState<Category[]>([]);
  const [version, setVersion] = useState(0);
  const seen = useRef(false);
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const change = useCart((s) => s.change);
  const totals = cartTotals(items);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);

  useFocusEffect(useCallback(() => {
    let alive = true;
    pos.categories().then((list) => alive && setCategories(list)).catch(() => undefined);
    // Stock changes after each checkout; refresh the grid when coming back.
    if (seen.current) setVersion((n) => n + 1);
    seen.current = true;
    return () => { alive = false; };
  }, []));

  const load = useCallback(
    (page: number) => pos.products({ page, size: 60, active: true, search, categoryId: categoryId === "all" ? undefined : categoryId }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search, categoryId, version],
  );
  const list = usePagedList(load, (item: Product) => item.id);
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
      <ChipRow wrap value={categoryId} onChange={setCategoryId}
        options={[{ value: "all", label: "Semua" }, ...categories.map((item) => ({ value: item.id, label: item.name }))]} />
      <FlatList
        key={columns}
        data={list.items}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: 10 }}
        contentContainerStyle={{ gap: 10, paddingBottom: totals.count && !tablet ? 96 : 16 }}
        keyboardShouldPersistTaps="handled"
        refreshing={false}
        onRefresh={list.refresh}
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
                <AppText variant="bodyStrong" numberOfLines={2} color={out ? colors.disabledText : colors.ink} style={{ minHeight: 40 }}>{item.name}</AppText>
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

function History({ showCashier, outletId }: { showCashier: boolean; outletId?: string }) {
  const [dateFilter, setDateFilter] = useState<OrderDateFilterValue>("today");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [version, setVersion] = useState(0);
  const seen = useRef(false);

  const load = useCallback(
    (page: number) => {
      const dates = typeof dateFilter !== "string" ? dateFilter : dateFilter === "all" ? {} : wibRange(dateFilter);
      return orders.list({ outletId, page, ...dates, status: status === "all" ? undefined : status });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateFilter, status, version, outletId],
  );
  const list = usePagedList(load, (item: OrderSummary) => item.id);
  const loadSummary = useCallback(() => kasirSummary(!showCashier, outletId), [showCashier, outletId]);
  const { retry: refreshSummary, value: summary, error: summaryError } = usePaymentRequest(loadSummary);

  useFocusEffect(useCallback(() => {
    if (seen.current) {
      setVersion((n) => n + 1);
      refreshSummary();
    }
    seen.current = true;
  }, [refreshSummary]));

  function refresh() {
    list.refresh();
    refreshSummary();
  }

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, gap: 10 }}>
      <FlatList
        data={list.items}
        keyExtractor={(item) => item.id}
        refreshing={false}
        onRefresh={refresh}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.historyHeader}>
            <View style={styles.summary}>
              <View style={[styles.summaryCard, styles.summaryToday]}>
                <AppText variant="small">Hari ini · POS</AppText>
                <AppText variant="h1">{summary ? rupiah(summary.today.amount) : "—"}</AppText>
                <AppText variant="caption">{summary ? `${summary.today.count} transaksi berhasil` : "Transaksi berhasil"}</AppText>
              </View>
              <View style={styles.summaryCard}>
                <AppText variant="small">Dibuat saya</AppText>
                <AppText variant="h1">{summary?.mine ? rupiah(summary.mine.amount) : "—"}</AppText>
                <AppText variant="caption">{summary?.mine ? `${summary.mine.count} QR dibayar` : "QR dibayar"}</AppText>
              </View>
            </View>
            {summaryError && <Button title="Muat ulang ringkasan" variant="outline" onPress={refreshSummary} />}
            <OrderDateFilter value={dateFilter} onChange={setDateFilter} />
            <ChipRow<OrderStatus | "all"> value={status} onChange={setStatus}
              options={[{ value: "all", label: "Semua status" }, { value: "PAID", label: "Lunas" },
                { value: "PENDING", label: "Menunggu bayar" }, { value: "CANCELLED", label: "Dibatalkan" },
                { value: "EXPIRED", label: "Kedaluwarsa" }, { value: "REFUNDED", label: "Direfund" }]} />
          </View>
        }
        renderItem={({ item }) => (
          <OrderRow order={item} showCashier={showCashier} onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id: item.id } })} />
        )}
        ListEmptyComponent={!list.loading && !list.error ? <EmptyState icon="receipt" title="Belum ada transaksi" /> : undefined}
        ListFooterComponent={<PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  nominal: { flex: 1 },
  hidden: { display: "none" },
  modeRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, marginBottom: 12 },
  modeSeg: { flex: 1, marginHorizontal: 0, marginBottom: 0 },
  staticButton: { paddingHorizontal: 12 },
  historyHeader: { gap: 10, paddingBottom: 10 },
  summary: { flexDirection: "row", gap: 10 },
  summaryCard: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 12, gap: 4 },
  summaryToday: { backgroundColor: colors.teal },
  safe: { flex: 1, backgroundColor: colors.white },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 16, paddingRight: 6, paddingTop: 6 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  greet: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingBottom: 18 },
  roleTag: { backgroundColor: colors.lime, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  seg: { flexDirection: "row", padding: 4, marginHorizontal: 16, marginBottom: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft },
  segBtn: { flex: 1, height: 38, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.lime },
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
    position: "absolute", left: 12, right: 12, bottom: 12, flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: colors.dark, borderRadius: radius.xl, paddingVertical: 10, paddingLeft: 18, paddingRight: 10, ...shadow.floating,
  },
  panel: { width: "38%", borderLeftWidth: 1, borderLeftColor: colors.divider, padding: 16, gap: 10 },
  panelTotal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10 },
});
