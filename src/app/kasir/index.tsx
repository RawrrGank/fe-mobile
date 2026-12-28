import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, TextInput, useWindowDimensions, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ManualQris } from "@/components/payments/qris";
import { StaticQrPanel } from "@/components/payments/static-qr";
import { CartLines } from "@/components/pos/cart-lines";
import { KasirOutletChip, useKasirOutlet } from "@/components/pos/kasir-outlet";
import { ProductCover } from "@/components/pos/product-cover";
import { AppText, Button, EmptyState, Icon, PagedFooter, Segmented } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useLogout } from "@/hooks/use-logout";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { rupiah } from "@/lib/format";
import { useMock } from "@/services/http";
import { pos, type Product } from "@/services/pos";
import { cartTotals, useCart } from "@/store/cart-store";
import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";
import { usePos } from "@/store/pos-store";
import { colors, fonts, radius, shadow } from "@/theme";

type View_ = "catalog" | "amount" | "static";
const TABLET = 768;
const GAP = 12;
const VIEWABILITY = { itemVisiblePercentThreshold: 40 };
type CategorySection = { id: string; name: string; products: Product[] };

/** Mode Kasir (design E01, E02, E10): header, outlet pill + history, then Katalog | Nominal | Statis. */
export default function Kasir() {
  const state = useKasirOutlet();
  const { cashier, outlet, active, error: outletError, retry } = state;
  const suspended = useMerchantStatus((s) => s.status === "SUSPENDED") && !cashier;
  const logout = useLogout();
  const canUseNominal = !cashier || useMock;
  const { width } = useWindowDimensions();
  const tablet = width >= TABLET;
  // Pemilik tanpa modul POS hanya memakai QRIS: katalog, keranjang, dan API POS tidak dimuat.
  const posActive = usePos((s) => s.active);
  const posOn = cashier || posActive === true;
  const { view: viewParam, t: viewStamp } = useLocalSearchParams<{ view?: string; t?: string }>();
  const fromParam: View_ = viewParam === "amount" && canUseNominal ? "amount" : "catalog";
  const [picked, setView] = useState<View_>(fromParam);
  const [outletOpen, setOutletOpen] = useState(false);

  // T-6: "Transaksi baru" kembali ke instance ini lewat parameter, bukan membuat layar baru.
  const paramKey = `${viewParam}:${viewStamp}`;
  const [seenParam, setSeenParam] = useState(paramKey);
  if (paramKey !== seenParam) {
    setSeenParam(paramKey);
    if (viewParam === "catalog" || viewParam === "amount") setView(fromParam);
  }
  const view: View_ = picked === "catalog" && !posOn ? (canUseNominal ? "amount" : "static") : picked;
  const nominal = view === "amount";

  const exit = () => (router.canGoBack() ? router.back() : router.replace(posOn ? "/pos" : "/home"));
  const options = [
    ...(posOn ? [{ value: "catalog" as const, label: "Katalog", testID: "tab-kasir-catalog" }] : []),
    ...(canUseNominal ? [{ value: "amount" as const, label: "Nominal", testID: "tab-kasir-amount" }] : []),
    { value: "static" as const, label: "Statis", testID: "tab-kasir-static" },
  ];
  const ready = !!outlet && !suspended;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <AppText accessibilityRole="header" style={styles.brand} numberOfLines={1}>wondr merchant</AppText>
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
      <View style={styles.outletRow}>
        <KasirOutletChip state={state} open={outletOpen} onOpenChange={setOutletOpen} />
        <View style={styles.rowActions}>
          <Pressable style={styles.circle} onPress={() => router.push(posOn ? "/kasir/history" : "/transactions")} accessibilityRole="button" accessibilityLabel="Riwayat transaksi" testID="tab-kasir-history" hitSlop={4}>
            <Icon name="history" size={18} />
          </Pressable>
          {cashier ? (
            <Pressable style={styles.circle} onPress={() => router.push("/kasir/stock")} accessibilityRole="button" accessibilityLabel="Stok masuk" testID="btn-kasir-stock" hitSlop={4}>
              <Icon name="box" size={18} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <Segmented<View_> style={styles.segment} value={view} onChange={setView} options={options} label="Tampilan Mode Kasir" />

      {!cashier && !outlet ? (
        outletError ? <EmptyState title={outletError} action={<Button title="Coba lagi" onPress={retry} />} />
          : !active ? <ActivityIndicator accessibilityLabel="Memuat outlet" />
          : <EmptyState icon="store" title={posOn ? "Pilih outlet untuk mulai berjualan" : "Pilih outlet untuk menerima pembayaran"} action={<Button title="Pilih outlet" onPress={() => setOutletOpen(true)} />} />
      ) : null}
      {suspended ? <EmptyState title={suspendedMessage} /> : null}
      {view === "catalog" && ready && <Catalog key={outlet.id} outletId={cashier ? undefined : outlet.id} tablet={tablet} width={width} />}
      <View style={nominal ? styles.fill : styles.hidden}>
        {ready && canUseNominal ? <ManualQris embedded visible={nominal} lockedOutletId={outlet.id} /> : null}
      </View>
      {view === "static" && ready ? (
        <ScrollView contentContainerStyle={styles.static}>
          {useMock ? <AppText variant="caption" color={colors.muted} center>Mode demo · kode QR tidak menerima pembayaran sungguhan</AppText> : null}
          <StaticQrPanel key={outlet.id} outletId={outlet.id} cashier={cashier}>
            {/* Akun kasir tanpa tab Nominal tetap bisa memindai QR pelanggan dari sini. */}
            {!canUseNominal ? <Button title="Pindai QR (nominal bebas)" icon="scan" variant="outline"
              onPress={() => router.push({ pathname: "/qris-cpm", params: { outletId: outlet.id } })} /> : null}
          </StaticQrPanel>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}

function Catalog({ tablet, width, outletId }: { outletId?: string; tablet: boolean; width: number }) {
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState("");
  const { value: categories = [], retry: retryCategories } = useApiQuery(["pos", "kasir-categories", outletId], () => pos.categories(outletId));
  const seen = useRef(false);
  const scroller = useRef<ComponentRef<typeof SectionList<Product[], CategorySection>>>(null);
  // Setelah tab diketuk, gulir otomatis tidak boleh memindahkan tab aktif (kategori terakhir tak bisa sampai atas).
  const tapped = useRef(false);
  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: { section?: CategorySection }[] }) => {
    const id = viewableItems[0]?.section?.id;
    if (!tapped.current && id !== undefined) setPicked(id);
  });
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const change = useCart((s) => s.change);
  const totals = cartTotals(items);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);

  const load = useCallback((page: number) => pos.products({ page, size: 60, active: true, search, outletId }), [search, outletId]);
  const list = usePagedList(["kasir-products", outletId, search], load, (item: Product) => item.id);
  const { refresh: refreshProducts, loadMore, hasNext, loading, error } = list;

  // Tab dan hitungan kategori butuh seluruh katalog, jadi halaman berikutnya dimuat otomatis.
  useEffect(() => {
    if (hasNext && !loading && !error) loadMore();
  }, [hasNext, loading, error, loadMore]);
  const productsPull = usePullRefresh(list.refresh);

  useFocusEffect(useCallback(() => {
    // Stock changes after each checkout; refresh the grid when coming back.
    if (seen.current) {
      refreshProducts();
      retryCategories();
    }
    seen.current = true;
  }, [refreshProducts, retryCategories]));

  const sections = useMemo(() => {
    const byCategory = new Map<string, Product[]>();
    for (const item of list.items) {
      const key = categories.some((category) => category.id === item.categoryId) ? item.categoryId : "";
      byCategory.set(key, [...(byCategory.get(key) ?? []), item]);
    }
    return [...categories.map(({ id, name }) => ({ id, name })), { id: "", name: "Lainnya" }]
      .map((category) => ({ ...category, products: byCategory.get(category.id) ?? [] }))
      .filter((section) => section.products.length);
  }, [list.items, categories]);
  const activeId = sections.some((section) => section.id === picked) ? picked : sections[0]?.id;

  const gridWidth = tablet ? width * 0.62 : width;
  const columns = Math.max(2, Math.floor((gridWidth - 32) / 170));
  const tileWidth = Math.floor((gridWidth - 32 - GAP * (columns - 1)) / columns);
  const inCart = (id: string) => items.find((item) => item.productId === id)?.quantity ?? 0;

  const rows = sections.map((section) => ({
    ...section,
    data: Array.from({ length: Math.ceil(section.products.length / columns) }, (_, index) => section.products.slice(index * columns, (index + 1) * columns)),
  }));
  const scrollTo = (sectionIndex: number) =>
    scroller.current?.scrollToLocation({ sectionIndex, itemIndex: 0, animated: true, viewOffset: 0 });
  const goTo = (id: string) => {
    tapped.current = true;
    // Lepas kunci setelah animasi gulir selesai (di web, roda tetikus tidak memicu onScrollBeginDrag).
    setTimeout(() => { tapped.current = false; }, 700);
    setPicked(id);
    scrollTo(sections.findIndex((section) => section.id === id));
  };

  const tile = (item: Product) => {
    const stock = item.unlimitedStock ? undefined : item.stockCurrent ?? 0;
    const out = stock !== undefined && stock <= 0;
    const low = !out && stock !== undefined && item.minStockThreshold != null && stock <= item.minStockThreshold;
    const qty = inCart(item.id);
    const full = stock !== undefined && qty >= stock;
    return (
      <View key={item.id} style={[styles.tile, { width: tileWidth }]}>
        <Pressable
          onPress={() => add({ productId: item.id, name: item.name, price: item.sellPrice, max: stock })}
          disabled={out || full}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${rupiah(item.sellPrice)}${out ? ", habis" : ""}`}
          accessibilityState={{ disabled: out || full }}
          style={({ pressed }) => [styles.tileContent, out && styles.tileOut, pressed && { opacity: 0.8 }]}
          testID={`tile-${item.id}`}
        >
          <View style={styles.tileImage}>
            <AppText style={styles.initial} color={colors.placeholder}>{item.name.slice(0, 1).toUpperCase()}</AppText>
            <ProductCover images={item.images} dimmed={out} />
          </View>
          <AppText numberOfLines={2} style={styles.tileName}>{item.productType === "BUNDLE" ? `Paket · ${item.name}` : item.name}</AppText>
          <AppText>{rupiah(item.sellPrice)}</AppText>
          <AppText variant="caption" weight={out || low ? "semibold" : undefined} color={out ? colors.danger : low ? colors.warning : colors.muted}>
            {out ? "Habis" : stock === undefined ? "Tanpa batas" : `Stok ${stock}`}
          </AppText>
        </Pressable>
        {qty > 0 ? (
          <>
            <Pressable
              onPress={() => change(item.id, -1)}
              accessibilityRole="button"
              accessibilityLabel={qty === 1 ? `Hapus ${item.name} dari keranjang` : `Kurangi jumlah ${item.name}`}
              style={styles.qtyMinus}
              testID={`tile-minus-${item.id}`}
            >
              <View style={styles.qtyMinusDot}><Icon name="minus" size={14} strokeWidth={3} /></View>
            </Pressable>
            <View style={styles.qtyBadge} pointerEvents="none">
              <AppText style={styles.qtyText}>{qty}</AppText>
            </View>
          </>
        ) : null}
      </View>
    );
  };

  const grid = (
    <View style={styles.fill}>
      <View style={styles.toolbar}>
        <View style={styles.search}>
          <Icon name="search" size={16} color={colors.muted} />
          <TextInput value={term} onChangeText={setTerm} placeholder="Cari produk" placeholderTextColor={colors.placeholder}
            style={styles.input} accessibilityLabel="Cari produk" autoCorrect={false} />
        </View>
        {sections.length ? (
          <View style={styles.tabs}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {sections.map((section) => {
                const on = section.id === activeId;
                const color = on ? colors.army : colors.ink;
                return (
                  <Pressable key={section.id} onPress={() => goTo(section.id)} style={styles.tab} accessibilityRole="tab"
                    accessibilityState={{ selected: on }} accessibilityLabel={`${section.name}, ${section.products.length} produk`}>
                    <AppText style={styles.tabText} color={color}>{section.name}</AppText>
                    <AppText variant="caption" weight="semibold" color={color}>{section.products.length}</AppText>
                    {on ? <View style={styles.tabLine} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}
      </View>
      <SectionList<Product[], CategorySection>
        ref={scroller}
        sections={rows}
        // VirtualizedSectionList juga memanggil ini untuk header seksi (tanpa row[0]).
        keyExtractor={(row, index) => row[0]?.id ?? `section-${index}`}
        stickySectionHeadersEnabled={false}
        initialNumToRender={12}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={VIEWABILITY}
        onScrollBeginDrag={() => { tapped.current = false; }}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          // Baris tujuan belum dirender: dekati dulu, lalu ulangi.
          scroller.current?.getScrollResponder()?.scrollTo({ y: index * averageItemLength, animated: false });
          const target = sections.findIndex((section) => section.id === activeId);
          setTimeout(() => scrollTo(target), 100);
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={productsPull.refreshing} onRefresh={productsPull.onRefresh} tintColor={colors.tealDark} />}
        contentContainerStyle={[styles.gridContent, !tablet && totals.count > 0 && styles.cartClearance]}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHead}>
            <AppText accessibilityRole="header" style={styles.tabText}>{section.name}</AppText>
            <AppText variant="caption" color={colors.muted}>{section.products.length} produk</AppText>
            <View style={styles.sectionLine} />
          </View>
        )}
        renderItem={({ item: row }) => <View style={styles.tiles}>{row.map(tile)}</View>}
        ListFooterComponent={
          <>
            {!list.items.length && !list.loading && !list.error ? (
              <EmptyState icon="box" title={search ? "Produk tidak ditemukan" : "Katalog masih kosong"} subtitle="Hanya produk aktif yang tampil di mode Kasir." />
            ) : null}
            <PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />
          </>
        }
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
    <View style={styles.fill}>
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  fill: { flex: 1 },
  hidden: { display: "none" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 16, paddingRight: 6, paddingTop: 6 },
  brand: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, flexShrink: 1 },
  headerActions: { flexDirection: "row", alignItems: "center" },
  iconBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  outletRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 44, paddingHorizontal: 16, marginBottom: 6 },
  rowActions: { flexDirection: "row", gap: 8 },
  circle: { width: 48, height: 48, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.chipBorder, alignItems: "center", justifyContent: "center" },
  segment: { marginHorizontal: 16, marginBottom: 12 },
  static: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  toolbar: { paddingHorizontal: 16, gap: 10 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 14 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.text, paddingVertical: 0 },
  tabs: { borderBottomWidth: 1, borderBottomColor: colors.chipBorder },
  tab: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12 },
  tabText: { fontFamily: fonts.bold, fontSize: 14 },
  tabLine: { position: "absolute", left: 8, right: 8, bottom: 0, height: 3, borderRadius: radius.pill, backgroundColor: colors.army },
  gridContent: { paddingHorizontal: 16, paddingBottom: 16 },
  cartClearance: { paddingBottom: 96 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 14 },
  sectionLine: { flex: 1, height: 1, backgroundColor: colors.chipBorder },
  tiles: { flexDirection: "row", gap: GAP, paddingTop: 12 },
  tile: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: 14, backgroundColor: colors.white },
  tileContent: { flex: 1, padding: 13, gap: 4 },
  tileOut: { opacity: 0.55 },
  tileImage: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.sm, overflow: "hidden", backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  initial: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32 },
  tileName: { fontFamily: fonts.bold, minHeight: 40 },
  // Area sentuh 48dp agar ketukan yang sedikit meleset tidak menambah barang.
  qtyMinus: { position: "absolute", top: 0, right: 36, width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  qtyMinusDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.ink, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  qtyBadge: { position: "absolute", top: 10, right: 10, minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 6, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  qtyText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 },
  cbar: {
    position: "absolute", left: 12, right: 12, bottom: 12, flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: colors.ink, borderRadius: radius.xl, paddingVertical: 10, paddingLeft: 18, paddingRight: 10, ...shadow.floating,
  },
  panel: { width: "38%", borderLeftWidth: 1, borderLeftColor: colors.divider, padding: 16, gap: 10 },
  panelTotal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10 },
});
