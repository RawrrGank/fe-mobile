import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { OutletSelect } from "@/components/outlets";
import { StockBadge } from "@/components/pos/stock-badge";
import { pickProductPhoto, ProductPhotos, StockChangeSheet, StockHistory } from "@/components/pos";
import {
  AppText, Badge, Button, Card, ErrorView, Icon, InfoRow, LoadingView, Screen,
} from "@/components/ui";
import { useStockOutlet } from "@/hooks/use-stock-outlet";
import { errorMessage } from "@/lib/errors";
import { rupiah } from "@/lib/format";
import { ApiError } from "@/services/http";
import { pos, type Category, type Product } from "@/services/pos";
import { colors, fonts, radius } from "@/theme";

type StockSheet = null | "IN" | "ADJUSTMENT";

/** Detail produk: status, foto, stok masuk/koreksi, dan riwayat stok (PRD-02–05). */
export default function ProductDetail() {
  const { id, stock: stockAction, outletId: preferred } = useLocalSearchParams<{ id: string; stock?: string; outletId?: string }>();
  const { outlets, outlet, outletId, choose, recover, error: outletError, retry: retryOutlets } = useStockOutlet(preferred);
  const [loadedOutlet, setLoadedOutlet] = useState<string>();
  const [product, setProduct] = useState<Product>();
  const [category, setCategory] = useState<Category>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<StockSheet>(null);
  const [historyOutlet, setHistoryOutlet] = useState<string | null>(null);
  const request = useRef(0);
  const [historyVersion, setHistoryVersion] = useState(0);
  const locked = useRef(false);
  // "+ Stok" from Beranda POS (Part 4 B) opens the Stok masuk sheet once the product is loaded.
  const autoOpened = useRef(false);

  const reload = useCallback(() => {
    if (!id || !outletId) return;
    const current = ++request.current;
    setError("");
    void Promise.all([pos.product(id, outletId), pos.categories()])
      .then(([item, categories]) => {
        if (current !== request.current) return;
        setProduct(item);
        setLoadedOutlet(outletId);
        setCategory(categories.find((entry) => entry.id === item.categoryId));
      })
      .catch((failure: unknown) => {
        if (current === request.current && !recover(failure, outletId)) setError(errorMessage(failure));
      });
  }, [id, outletId, recover]);

  useFocusEffect(useCallback(() => {
    reload();
    return () => { request.current += 1; };
  }, [reload]));

  useEffect(() => {
    if (stockAction !== "in" || autoOpened.current || !product || product.unlimitedStock || loadedOutlet !== outletId) return;
    const timer = setTimeout(() => {
      autoOpened.current = true;
      setSheet("IN");
    }, 0);
    return () => clearTimeout(timer);
  }, [stockAction, product, loadedOutlet, outletId]);

  const recoverHistory = useCallback((failure: unknown) => {
    if (historyOutlet && failure instanceof ApiError && failure.code === "OUTLET_NOT_FOUND") {
      setHistoryOutlet((current) => current === historyOutlet ? null : current);
    }
  }, [historyOutlet]);

  const run = async (action: () => Promise<void>, title: string) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      Alert.alert(title, errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace("/pos/products"));
  if (outletError || (outlets && !outletId)) {
    return <Screen title="Produk" back={back}><ErrorView message={outletError || "Outlet belum tersedia."} onRetry={retryOutlets} /></Screen>;
  }
  if (error) return <Screen title="Produk" back={back}><ErrorView message={error} onRetry={reload} /></Screen>;
  if (!product || !id || !outletId || loadedOutlet !== outletId) return <Screen title="Produk" back={back}><LoadingView /></Screen>;

  const stock = product.stockCurrent ?? 0;
  const images = product.images ?? [];

  const toggleActive = () =>
    run(async () => {
      const { active } = await pos.setProductStatus(id, !product.active);
      setProduct((current) => current && { ...current, active });
    }, "Gagal mengubah status");

  const remove = () =>
    Alert.alert(`Hapus ${product.name}?`, "Produk yang pernah terjual tidak bisa dihapus, hanya dinonaktifkan.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => void run(async () => {
          await pos.deleteProduct(id);
          router.replace("/pos/products");
        }, "Tidak bisa menghapus"),
      },
    ]);

  const addPhoto = () => {
    if (images.length) return;
    return run(async () => {
      const photo = await pickProductPhoto();
      if (!photo) return;
      const image = await pos.uploadImage(id, photo);
      setProduct((current) => current && { ...current, images: [...(current.images ?? []), image] });
    }, "Gagal mengunggah foto");
  };

  const removePhoto = (imageId: string) =>
    run(async () => {
      await pos.deleteImage(id, imageId);
      setProduct((current) => current && { ...current, images: current.images?.filter((image) => image.id !== imageId) });
    }, "Gagal menghapus foto");

  return (
    <Screen
      title="Detail Produk"
      back={back}
      headerRight={
        <Pressable onPress={() => router.push({ pathname: "/pos/products/form", params: { id } })} style={styles.iconBtn}
          accessibilityRole="button" accessibilityLabel="Ubah produk" testID="btn-product-edit">
          <Icon name="edit" size={20} />
        </Pressable>
      }
    >
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <Badge label={product.active ? "Aktif" : "Nonaktif"} tone={product.active ? "ok" : "mut"} />
          <StockBadge product={product} />
        </View>
        <AppText variant="h1">{product.name}</AppText>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 20 }}>{rupiah(product.sellPrice)}</AppText>
        {product.description ? <AppText variant="small" color={colors.muted}>{product.description}</AppText> : null}
      </View>

      <Card>
        <InfoRow label="Kategori" value={category?.name ?? "—"} />
        <InfoRow label="SKU" value={product.sku ?? "—"} />
        <InfoRow label="Satuan" value={product.unit ?? "—"} />
        <InfoRow label="Harga modal" value={product.costPrice == null ? "—" : rupiah(product.costPrice)} />
        <InfoRow label="Batas stok menipis" value={product.minStockThreshold == null ? "—" : String(product.minStockThreshold)} last />
      </Card>

      <ProductPhotos image={images[0]} disabled={busy} onAdd={() => void addPhoto()} onRemove={(imageId) => void removePhoto(imageId)} />

      <OutletSelect items={outlets} value={outletId} onChange={(next) => { setSheet(null); choose(next); }}
        label="Outlet stok" disabled={busy || !!sheet} />
      <View style={styles.stockCard}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.muted}>Stok saat ini</AppText>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 24 }}>
            {product.unlimitedStock ? "Tanpa stok" : `${stock} ${product.unit ?? ""}`}
          </AppText>
        </View>
        {!product.unlimitedStock ? (
          <View style={{ gap: 6 }}>
            <Button title="Stok masuk" size="sm" icon="plus" disabled={busy} onPress={() => setSheet("IN")} testID="btn-stock-in" />
            <Button title="Koreksi" size="sm" variant="outline" icon="edit" disabled={busy} onPress={() => setSheet("ADJUSTMENT")} testID="btn-stock-adjust" />
          </View>
        ) : null}
      </View>

      {!product.unlimitedStock && product.stockTotal != null ? (
        <Card>
          <AppText variant="h2">Stok per outlet</AppText>
          <InfoRow label="Total semua outlet" value={String(product.stockTotal)} last={!product.outletStocks?.length} />
          {product.outletStocks?.map((entry, index, items) => (
            <InfoRow key={entry.outlet.id}
              label={`${entry.outlet.name}${entry.outlet.status === "INACTIVE" ? " (Nonaktif)" : ""}`}
              value={`${entry.stockCurrent}${entry.low ? " · Menipis" : ""}`} last={index === items.length - 1} />
          ))}
        </Card>
      ) : null}

      <View style={{ gap: 8 }}>
        <AppText variant="h2">Riwayat stok</AppText>
        <OutletSelect items={outlets} value={historyOutlet} allowAll onChange={setHistoryOutlet} label="Outlet riwayat" />
        <StockHistory productId={id} outletId={historyOutlet ?? undefined} version={historyVersion} onFailure={recoverHistory}
          onOpenOrder={(orderId) => router.push({ pathname: "/kasir/order/[id]", params: { id: orderId } })} />
      </View>

      <Button title={product.active ? "Nonaktifkan produk" : "Aktifkan produk"} variant="outline" loading={busy} onPress={() => void toggleActive()}
        testID="btn-product-toggle" />
      <AppText variant="caption" color={colors.muted} center>Produk nonaktif tidak muncul di mode Kasir, tetapi tetap ada di riwayat transaksi.</AppText>
      <Button title="Hapus produk" variant="danger" disabled={busy} onPress={remove} />

      {sheet ? (
        <StockChangeSheet product={product} outletId={outletId} outletName={outlet?.name} type={sheet}
          onClose={() => setSheet(null)} onFailure={recover}
          onSaved={(saved) => {
            setProduct((current) => current && { ...current, ...saved });
            setSheet(null);
            setHistoryVersion((n) => n + 1);
          }} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  stockCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14 },
});
