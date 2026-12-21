import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";

import { StockBadge } from "@/components/pos/stock-badge";
import { ProductCover } from "@/components/pos";
import { AppText, Badge, ChipRow, EmptyState, Icon, Notice, PagedFooter, Screen } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { rupiah } from "@/lib/format";
import { pos, type Category, type LowStock, type Product } from "@/services/pos";
import { colors, fonts, radius } from "@/theme";

type Status = "all" | "active" | "inactive";

/** Produk & Stok — prototype `M.produk` (PRD-03/06/07). */
export default function Products() {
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
      <ChipRow
        value={categoryId}
        onChange={setCategoryId}
        options={[{ value: "all", label: "Semua kategori" }, ...categories.map((item) => ({ value: item.id, label: item.name }))]}
      />
      <ChipRow<Status>
        value={status}
        onChange={setStatus}
        options={[{ value: "all", label: "Semua status" }, { value: "active", label: "Aktif" }, { value: "inactive", label: "Nonaktif" }]}
      />
      {low.length ? (
        <Notice tone="warn" icon="box" title={`${low.length} produk stok menipis`}>
          {low.slice(0, 3).map((item) => `${item.name} (${item.stockCurrent})`).join(", ") + (low.length > 3 ? ", …" : "")}
        </Notice>
      ) : null}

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
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <StockBadge product={item} />
              {!item.active ? <Badge label="Nonaktif" /> : null}
            </View>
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft, paddingHorizontal: 14 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text, paddingVertical: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
  pa: { width: 40, height: 40, borderRadius: 11, overflow: "hidden", backgroundColor: colors.tealSoft, alignItems: "center", justifyContent: "center" },
});
