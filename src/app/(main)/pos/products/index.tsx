import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";

import { ProductCover } from "@/components/pos";
import { AppText, BottomSheet, Chip, EmptyState, Icon, PagedFooter, Screen, SheetOption } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { rupiah } from "@/lib/format";
import { pos, type Category, type LowStock, type Product } from "@/services/pos";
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
  const params = useLocalSearchParams<{ filter?: string }>();
  const [lowOnly, setLowOnly] = useState(params.filter === "low");
  const [sheet, setSheet] = useState<"category" | "status" | null>(null);
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [status, setStatus] = useState<Status>("all");
  const [categories, setCategories] = useState<Category[]>([]);
  const [low, setLow] = useState<LowStock[]>([]);
  const [version, setVersion] = useState(0);
  const seen = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 350);
    return () => clearTimeout(timer);
  }, [term]);

  useFocusEffect(useCallback(() => {
    let alive = true;
    pos.categories().then((items) => alive && setCategories(items)).catch(() => undefined);
    pos.lowStock().then((items) => alive && setLow(items)).catch(() => undefined);
    if (seen.current) setVersion((n) => n + 1);
    seen.current = true;
    return () => { alive = false; };
  }, []));

  const load = useCallback(
    (page: number) => pos.products({
      page,
      search,
      categoryId: categoryId === "all" ? undefined : categoryId,
      active: status === "all" ? undefined : status === "active",
    }),
    // `version` reloads after returning from the form/detail screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search, categoryId, status, version],
  );
  const list = usePagedList(load, (item: Product) => item.id);
  const categoryName = (id: string) => categories.find((item) => item.id === id)?.name ?? "";

  return (
    <Screen
      title="Produk & Stok"
      scroll={false}
      back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
      headerRight={
        <Pressable onPress={() => router.push("/pos/products/form")} style={styles.iconBtn} accessibilityRole="button"
          accessibilityLabel="Tambah produk" testID="btn-product-new">
          <Icon name="plus" size={22} />
        </Pressable>
      }
      contentStyle={{ paddingBottom: 0, gap: 10 }}
    >
      <View style={styles.search}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput value={term} onChangeText={setTerm} placeholder="Cari nama atau SKU" placeholderTextColor={colors.placeholder}
          style={styles.input} accessibilityLabel="Cari produk" autoCorrect={false} returnKeyType="search" />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <Chip dropdown selected={categoryId !== "all"} label={categoryId === "all" ? "Semua kategori" : categoryName(categoryId) || "Kategori"}
          onPress={() => setSheet("category")} testID="chip-category" />
        <Chip dropdown selected={status !== "all"} label={STATUS_LABEL[status]} onPress={() => setSheet("status")} testID="chip-status" />
        {categoryId !== "all" || status !== "all" || lowOnly ? (
          <Pressable onPress={() => { setCategoryId("all"); setStatus("all"); setLowOnly(false); }} accessibilityRole="button" style={styles.reset}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Reset</AppText>
          </Pressable>
        ) : null}
      </View>
      {low.length ? (
        <Pressable onPress={() => setLowOnly((value) => !value)} accessibilityRole="button" accessibilityState={{ selected: lowOnly }}
          style={({ pressed }) => [styles.lowRow, pressed && { backgroundColor: colors.surface }]} testID="row-low-stock">
          <View style={styles.lowDot} />
          <AppText style={{ flex: 1, fontFamily: fonts.bold, fontSize: 14 }}>{`${low.length} produk menipis atau habis`}</AppText>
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

      {lowOnly ? (
        <FlatList
          data={low}
          keyExtractor={(item) => item.productId}
          renderItem={({ item }) => {
            const empty = item.stockCurrent <= 0;
            return (
              <Pressable onPress={() => router.push({ pathname: "/pos/products/[id]", params: { id: item.productId } })} accessibilityRole="button"
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
                <View style={[styles.lowDot, { backgroundColor: empty ? colors.danger : colors.warning }]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong" numberOfLines={1}>{item.name}</AppText>
                  {item.minStockThreshold != null ? <AppText variant="caption" color={colors.muted}>{`Batas menipis ${item.minStockThreshold}`}</AppText> : null}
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
        refreshing={false}
        onRefresh={list.refresh}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: "/pos/products/[id]", params: { id: item.id } })}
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
                {[categoryName(item.categoryId), rupiah(item.sellPrice), item.sku].filter(Boolean).join(" · ")}
              </AppText>
            </View>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={stockText(item).color}>{stockText(item).label}</AppText>
          </Pressable>
        )}
        ListEmptyComponent={
          !list.loading && !list.error ? (
            <EmptyState icon="box" title={search || categoryId !== "all" || status !== "all" ? "Produk tidak ditemukan" : "Belum ada produk"}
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
