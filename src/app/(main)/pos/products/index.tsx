import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";

import { OutletSelect } from "@/components/outlets";
import { CatalogCopySheet, ProductCover } from "@/components/pos";
import { AppText, BottomSheet, Button, Chip, EmptyState, Icon, LoadingView, PagedFooter, Screen, SheetOption } from "@/components/ui";
import { useStockOutlet } from "@/hooks/use-stock-outlet";
import { useApiQuery } from "@/hooks/use-api-query";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { rupiah } from "@/lib/format";
import { bundlesEnabled, pos, productTypeLabel, type Product, type ProductType } from "@/services/pos";
import { colors, fonts, radius } from "@/theme";

type Status = "all" | "active" | "inactive";
const STATUS_LABEL: Record<Status, string> = { all: "Semua status", active: "Aktif", inactive: "Nonaktif" };

/** Stock as text (Part 4): red only for Habis, amber for menipis, muted otherwise; inactive products say "Nonaktif". */
function stockText(product: Pick<Product, "active" | "unlimitedStock" | "stockCurrent" | "minStockThreshold" | "unit">) {
  if (!product.active) return { label: "Nonaktif", color: colors.disabledText };
  if (product.unlimitedStock) return { label: "Tanpa stok", color: colors.muted };
  const stock = product.stockCurrent ?? 0;
  if (stock <= 0) return { label: "Habis", color: colors.danger };
  const low = product.minStockThreshold != null && stock <= product.minStockThreshold;
  return { label: low ? `Sisa ${stock}` : `${stock}${product.unit ? ` ${product.unit}` : ""}`, color: low ? colors.warning : colors.muted };
}

/** Produk & Stok (PRD-03/06/07), Part 4: search, one filter row, flat low-stock row, stock as text. */
export default function Products() {
  const params = useLocalSearchParams<{ filter?: string; lowScope?: string }>();
  const { outlets, outlet, outletId, choose, recover, error: outletError, retry: retryOutlets } = useStockOutlet();
  const [allLow, setAllLow] = useState(params.lowScope === "all");
  const [lowOnly, setLowOnly] = useState(params.filter === "low");
  const [sheet, setSheet] = useState<"category" | "status" | "type" | null>(null);
  const [type, setType] = useState<ProductType>();
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [status, setStatus] = useState<Status>("all");
  const [copyOpen, setCopyOpen] = useState(false);
  const { value: categories = [], retry: retryCategories } = useApiQuery(["pos", "categories", outletId],
    () => outletId ? pos.categories(outletId) : Promise.resolve([]));
  const seen = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 350);
    return () => clearTimeout(timer);
  }, [term]);

  const loadLow = useCallback(async () => {
    if (!outletId) return [];
    try {
      return await pos.lowStock(allLow ? undefined : outletId);
    } catch (failure) {
      if (!allLow) recover(failure, outletId);
      throw failure;
    }
  }, [outletId, allLow, recover]);
  const { value: low, error: lowError, retry: retryLow, refresh: reloadLow } = useApiQuery(["low-stock", allLow ? "all" : outletId], loadLow);
  const load = useCallback(async (page: number) => {
    if (!outletId) return { data: [], meta: { page, perPage: 0, total: 0, totalPages: 0 } };
    try {
      return await pos.products({
        page, search, outletId, productType: type,
        categoryId: categoryId === "all" ? undefined : categoryId,
        active: status === "all" ? undefined : status === "active",
      });
    } catch (failure) {
      recover(failure, outletId);
      throw failure;
    }
  }, [search, categoryId, status, type, outletId, recover]);
  const list = usePagedList(["products", outletId, search, categoryId, status, type], load, (item: Product) => item.id);
  const { refresh: refreshList } = list;
  const lowPull = usePullRefresh(reloadLow);
  const listPull = usePullRefresh(refreshList, reloadLow);

  // Stok dan katalog berubah di layar lain; muat ulang saat kembali ke sini.
  useFocusEffect(useCallback(() => {
    if (seen.current) {
      refreshList();
      retryCategories();
      retryLow();
    }
    seen.current = true;
  }, [refreshList, retryCategories, retryLow]));
  const categoryName = (id: string) => categories.find((item) => item.id === id)?.name ?? "";

  return (
    <Screen
      title="Produk & Stok"
      scroll={false}
      back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
      headerRight={
        <Pressable disabled={!outletId} onPress={() => router.push({ pathname: "/pos/products/form", params: { outletId } })} style={styles.iconBtn} accessibilityRole="button"
          accessibilityLabel="Tambah produk" testID="btn-product-new">
          <Icon name="plus" size={22} />
        </Pressable>
      }
      contentStyle={{ paddingBottom: 0, gap: 10 }}
    >
      <OutletSelect items={outlets} value={outletId ?? null} onChange={(id) => { setAllLow(false); setCategoryId("all"); choose(id); }}
        label="Outlet katalog" error={outletError} retry={retryOutlets} />
      {outlet && outlets && outlets.length > 1 ? (
        <>
          <Button title="Salin katalog dari outlet lain" variant="link" size="sm" onPress={() => setCopyOpen(true)} />
          {copyOpen ? <CatalogCopySheet target={outlet} outlets={outlets} onClose={() => setCopyOpen(false)}
            onCopied={() => {
              setCopyOpen(false);
              setCategoryId("all");
              list.refresh();
              retryCategories();
              retryLow();
            }} /> : null}
        </>
      ) : null}
      <View style={styles.search}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput value={term} onChangeText={setTerm} placeholder="Cari nama atau SKU" placeholderTextColor={colors.placeholder}
          style={styles.input} accessibilityLabel="Cari produk" autoCorrect={false} returnKeyType="search" />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <Chip dropdown selected={categoryId !== "all"} label={categoryId === "all" ? "Semua kategori" : categoryName(categoryId) || "Kategori"}
          onPress={() => setSheet("category")} testID="chip-category" />
        <Chip dropdown selected={status !== "all"} label={STATUS_LABEL[status]} onPress={() => setSheet("status")} testID="chip-status" />
        {bundlesEnabled ? <Chip dropdown selected={!!type} label={type ? productTypeLabel[type] : "Semua jenis"}
          onPress={() => setSheet("type")} /> : null}
        {categoryId !== "all" || status !== "all" || type || lowOnly ? (
          <Pressable onPress={() => { setCategoryId("all"); setStatus("all"); setType(undefined); setLowOnly(false); setAllLow(false); }} accessibilityRole="button" style={styles.reset}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Reset</AppText>
          </Pressable>
        ) : null}
      </View>
      {low?.length ? (
        <Pressable onPress={() => { if (lowOnly) setAllLow(false); setLowOnly((value) => !value); }} accessibilityRole="button" accessibilityState={{ selected: lowOnly }}
          style={({ pressed }) => [styles.lowRow, pressed && { backgroundColor: colors.surface }]} testID="row-low-stock">
          <View style={styles.lowDot} />
          <AppText style={{ flex: 1, fontFamily: fonts.bold, fontSize: 14 }}>{`${low.length} stok menipis atau habis · ${allLow ? "Semua outlet aktif" : outlet?.name ?? "Outlet utama"}`}</AppText>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>{lowOnly ? "Semua produk" : "Lihat"}</AppText>
        </Pressable>
      ) : null}
      <BottomSheet visible={sheet === "category"} onClose={() => setSheet(null)} title="Kategori">
        {[{ id: "all", name: "Semua kategori" }, ...categories].map((item) => (
          <SheetOption key={item.id} label={item.name} selected={item.id === categoryId} onPress={() => { setCategoryId(item.id); setSheet(null); }} />
        ))}
      </BottomSheet>
      <BottomSheet visible={sheet === "status"} onClose={() => setSheet(null)} title="Status produk">
        {(Object.keys(STATUS_LABEL) as Status[]).map((key) => (
          <SheetOption key={key} label={STATUS_LABEL[key]} selected={key === status} onPress={() => { setStatus(key); setSheet(null); }} />
        ))}
      </BottomSheet>
      <BottomSheet visible={sheet === "type"} onClose={() => setSheet(null)} title="Jenis produk">
        <SheetOption label="Semua jenis" selected={!type} onPress={() => { setType(undefined); setSheet(null); }} />
        {(["SINGLE", "BUNDLE"] as const).map((option) => (
          <SheetOption key={option} label={productTypeLabel[option]} selected={type === option}
            onPress={() => { setType(option); setLowOnly(false); setSheet(null); }} />
        ))}
      </BottomSheet>

      {lowOnly ? (
        <FlatList
          data={low}
          keyExtractor={(item) => `${item.productId}:${item.outlet?.id ?? ""}`}
          refreshing={lowPull.refreshing}
          onRefresh={lowPull.onRefresh}
          ListEmptyComponent={lowError
            ? <PagedFooter error={lowError} loading={false} hasNext={false} onRetry={retryLow} onMore={retryLow} />
            : outletId ? low ? <EmptyState title="Tidak ada stok menipis" /> : <LoadingView /> : undefined}
          renderItem={({ item }) => {
            const empty = item.stockCurrent <= 0;
            return (
              <Pressable onPress={() => router.push({ pathname: "/pos/products/[id]", params: { id: item.productId, outletId: item.outlet?.id ?? outletId } })} accessibilityRole="button"
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
                <View style={[styles.lowDot, { backgroundColor: empty ? colors.danger : colors.warning }]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong" numberOfLines={1}>{item.name}</AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {[item.outlet?.name ?? outlet?.name, item.minStockThreshold != null ? `Batas menipis ${item.minStockThreshold}` : null].filter(Boolean).join(" · ")}
                  </AppText>
                </View>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={empty ? colors.danger : colors.warning}>{empty ? "Habis" : `Sisa ${item.stockCurrent}`}</AppText>
              </Pressable>
            );
          }}
        />
      ) : (
      <FlatList
        data={list.items}
        keyExtractor={(item) => item.id}
        refreshing={listPull.refreshing}
        onRefresh={listPull.onRefresh}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: "/pos/products/[id]", params: { id: item.id, outletId: item.outletId ?? outletId } })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}
          >
            <View style={styles.pa}>
              <AppText style={{ fontFamily: fonts.bold }} color={colors.tealDeep}>{item.name.slice(0, 1).toUpperCase()}</AppText>
              <ProductCover images={item.images} dimmed={!item.active} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="bodyStrong" numberOfLines={1} color={item.active ? colors.ink : colors.disabledText}>{item.name}</AppText>
              <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                {[item.productType === "BUNDLE" ? "Paket" : null, categoryName(item.categoryId), rupiah(item.sellPrice), item.sku].filter(Boolean).join(" · ")}
              </AppText>
            </View>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={stockText(item).color}>{stockText(item).label}</AppText>
          </Pressable>
        )}
        ListEmptyComponent={
          outletId && !list.loading && !list.error ? (
            <EmptyState icon="box" title={search || categoryId !== "all" || status !== "all" || type ? "Produk tidak ditemukan" : "Belum ada produk"}
              subtitle="Tambahkan produk agar bisa dipilih di mode Kasir." />
          ) : undefined
        }
        ListFooterComponent={
          <>
            {list.total ? <AppText variant="caption" color={colors.muted} center>{list.items.length} dari {list.total} produk</AppText> : undefined}
            <PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />
          </>
        }
      />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 14 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text, paddingVertical: 0 },
  reset: { minHeight: 44, justifyContent: "center", paddingHorizontal: 6 },
  lowRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider },
  lowDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.warning },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
  pa: { width: 40, height: 40, borderRadius: 20, overflow: "hidden", backgroundColor: colors.tealSoft, alignItems: "center", justifyContent: "center" },
});
