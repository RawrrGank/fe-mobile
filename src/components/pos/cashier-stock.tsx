import { useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, View } from "react-native";

import { AppText, Button, EmptyState, ErrorView, FlatRow, LoadingView, PagedFooter, Screen, Segmented, TextField } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { bundlesEnabled, pos, type Product } from "@/services/pos";
import { colors } from "@/theme";
import type { OutletRef } from "@/types";

import { StockChangeSheet } from "./stock-change-sheet";
import { StockHistory } from "./stock-history";

type Props = {
  outlet: OutletRef;
  productId?: string;
  onBack: () => void;
  onProduct: (id: string) => void;
};

export function CashierStock({ outlet, productId, onBack, onProduct }: Props) {
  if (productId) return <CashierStockProduct id={productId} outlet={outlet} onBack={onBack} />;
  return <CashierStockList outlet={outlet} onBack={onBack} onProduct={onProduct} />;
}

function CashierStockList({ outlet, onBack, onProduct }: Omit<Props, "productId">) {
  const [tab, setTab] = useState<"products" | "low">("products");
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState(0);
  const seen = useRef(false);
  const focused = useIsFocused();

  useEffect(() => {
    const timer = setTimeout(() => setSearch(term.trim()), 300);
    return () => clearTimeout(timer);
  }, [term]);

  useFocusEffect(useCallback(() => {
    if (seen.current) setVersion((value) => value + 1);
    seen.current = true;
  }, []));

  // Stok kasir selalu diambil dari outlet sesi.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback((page: number) => pos.products({ page, search, ...(bundlesEnabled ? { productType: "SINGLE" } : {}) }), [search, version]);
  const products = usePagedList(load, (item: Product) => item.id);
  const loadLow = useCallback(() => focused && tab === "low" ? pos.lowStock() : Promise.resolve(undefined), [focused, tab]);
  const low = usePaymentRequest(loadLow);

  return (
    <Screen title="Stok outlet" back={onBack} scroll={false}>
      <AppText variant="small" color={colors.muted}>{outlet.name}</AppText>
      <Segmented label="Tampilan stok" value={tab} onChange={setTab} options={[
        { value: "products", label: "Produk" }, { value: "low", label: "Stok menipis" },
      ]} />
      {tab === "products" ? (
        <>
          <TextField label="Cari produk" value={term} onChangeText={setTerm} placeholder="Nama atau SKU" autoCorrect={false} />
          <FlatList data={products.items.filter((item) => item.productType !== "BUNDLE")} keyExtractor={(item) => item.id} keyboardShouldPersistTaps="handled"
            refreshing={false} onRefresh={products.refresh}
            renderItem={({ item }) => (
              <FlatRow title={item.name} subtitle={[
                item.unlimitedStock ? "Tanpa stok" : `Stok ${item.stockCurrent ?? 0} ${item.unit ?? ""}`.trim(),
                item.active ? null : "Nonaktif",
              ].filter(Boolean).join(" · ")} chevron onPress={() => onProduct(item.id)} />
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
        <FlatList data={low.value} keyExtractor={(item) => item.productId} refreshing={false} onRefresh={low.retry}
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
  const load = useCallback(() => pos.product(id), [id]);
  const { value, error, retry } = usePaymentRequest(load);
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
