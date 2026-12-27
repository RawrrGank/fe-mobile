import { useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, View } from "react-native";

import { AppText, Button, EmptyState, ErrorView, FlatRow, LoadingView, PagedFooter, Screen, Segmented, TextField } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { useApiQuery } from "@/hooks/use-api-query";
import { bundlesEnabled, pos, type Product } from "@/services/pos";
import { colors } from "@/theme";
import type { OutletRef } from "@/types";

import { StockBadge } from "./stock-badge";
import { StockChangeSheet } from "./stock-change-sheet";
import { StockHistory } from "./stock-history";

type Props = {
  outlet: OutletRef;
  productId?: string;
  onBack: () => void;
  onProduct: (id: string) => void;
};

const outOfStock = (product: Product) => !product.unlimitedStock && (product.stockCurrent ?? 0) <= 0;

export function CashierStock({ outlet, productId, onBack, onProduct }: Props) {
  if (productId) return <CashierStockProduct id={productId} outlet={outlet} onBack={onBack} />;
  return <CashierStockList outlet={outlet} onBack={onBack} onProduct={onProduct} />;
}

function CashierStockList({ outlet, onBack, onProduct }: Omit<Props, "productId">) {
  const [tab, setTab] = useState<"products" | "low">("products");
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const seen = useRef(false);
  const focused = useIsFocused();

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);

  // Stok kasir selalu diambil dari outlet sesi.
  const load = useCallback((page: number) => pos.products({ page, search, ...(bundlesEnabled ? { productType: "SINGLE" } : {}) }), [search]);
  const products = usePagedList(["cashier-stock", search, bundlesEnabled], load, (item: Product) => item.id);
  const low = useApiQuery(["low-stock", "session"], () => pos.lowStock(), { enabled: focused && tab === "low" });
  const productsPull = usePullRefresh(products.refresh);
  const lowPull = usePullRefresh(low.refresh);

  // Stok berubah setelah transaksi; muat ulang saat kembali ke layar ini.
  const refreshProducts = products.refresh;
  const client = useQueryClient();
  useFocusEffect(useCallback(() => {
    if (seen.current) {
      refreshProducts();
      // invalidate (bukan refetch): hanya memuat ulang bila tab Stok menipis sedang aktif.
      void client.invalidateQueries({ queryKey: ["low-stock", "session"] });
    }
    seen.current = true;
  }, [refreshProducts, client]));

  return (
    <Screen title="Stok outlet" back={onBack} scroll={false}>
      <AppText variant="small" color={colors.muted}>{outlet.name}</AppText>
      <Segmented label="Tampilan stok" value={tab} onChange={setTab} options={[
        { value: "products", label: "Produk" }, { value: "low", label: "Stok menipis" },
      ]} />
      {tab === "products" ? (
        <>
          <TextField label="Cari produk" value={term} onChangeText={setTerm} placeholder="Nama atau SKU" autoCorrect={false} />
          <FlatList testID="cashier-stock-list" data={products.items.filter((item) => item.productType !== "BUNDLE")} keyExtractor={(item) => item.id} keyboardShouldPersistTaps="handled"
            refreshing={productsPull.refreshing} onRefresh={productsPull.onRefresh}
            renderItem={({ item }) => (
              <FlatRow title={item.name} subtitle={[
                item.unlimitedStock ? "Tanpa stok" : `Stok ${item.stockCurrent ?? 0} ${item.unit ?? ""}`.trim(),
                item.active ? null : "Nonaktif",
              ].filter(Boolean).join(" · ")} right={outOfStock(item) ? <StockBadge product={item} /> : undefined} chevron onPress={() => onProduct(item.id)} />
            )}
            ListEmptyComponent={!products.loading && !products.error ? <EmptyState title="Produk tidak ditemukan" /> : undefined}
            ListFooterComponent={<PagedFooter loading={products.loading} error={products.error} hasNext={products.hasNext}
              onRetry={products.retry} onMore={products.loadMore} />} />
        </>
      ) : low.error ? (
        <ErrorView message={low.error} onRetry={low.retry} />
      ) : !low.value ? (
        <LoadingView />
      ) : (
        <FlatList data={low.value} keyExtractor={(item) => item.productId} refreshing={lowPull.refreshing} onRefresh={lowPull.onRefresh}
          renderItem={({ item }) => (
            <FlatRow title={item.name} subtitle={item.stockCurrent <= 0 ? "Habis" : `Sisa ${item.stockCurrent}`} chevron
              onPress={() => onProduct(item.productId)} />
          )}
          ListEmptyComponent={<EmptyState title="Tidak ada stok menipis" />} />
      )}
    </Screen>
  );
}

function CashierStockProduct({ id, outlet, onBack }: { id: string; outlet: OutletRef; onBack: () => void }) {
  const { value, error, retry } = useApiQuery(["pos", "product", id], () => pos.product(id));
  const [updated, setUpdated] = useState<Product>();
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const product = updated ?? value;

  return (
    <Screen title="Stok produk" back={onBack}>
      {error ? <ErrorView message={error} onRetry={retry} /> : !product ? <LoadingView /> : product.productType === "BUNDLE" ? (
        <EmptyState title="Stok paket mengikuti komponen" subtitle="Pilih produk satuan untuk mencatat stok masuk." />
      ) : (
        <>
          <View style={{ gap: 4 }}>
            <AppText variant="caption" color={colors.muted}>{outlet.name}</AppText>
            <AppText variant="h1">{product.name}</AppText>
            <AppText variant="bodyStrong">
              {product.unlimitedStock ? "Tanpa stok" : `Stok ${product.stockCurrent ?? 0} ${product.unit ?? ""}`.trim()}
            </AppText>
            {outOfStock(product) ? <StockBadge product={product} /> : null}
          </View>
          {!product.unlimitedStock ? <Button title="Stok masuk" icon="plus" onPress={() => setAdding(true)} /> : null}
          <AppText variant="h2">Riwayat stok</AppText>
          <StockHistory productId={id} version={version} />
          {adding ? (
            <StockChangeSheet type="IN" product={product} outletName={outlet.name} onClose={() => setAdding(false)}
              onSaved={(saved) => {
                setUpdated(saved);
                setAdding(false);
                setVersion((current) => current + 1);
              }} />
          ) : null}
        </>
      )}
    </Screen>
  );
}
