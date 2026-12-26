import { useQueryClient } from "@tanstack/react-query";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { StockBadge } from "@/components/pos/stock-badge";
import { pickProductPhoto, ProductPhotos, StockChangeSheet, StockHistory } from "@/components/pos";
import {
  AppText, Badge, Button, Card, ErrorView, Icon, InfoRow, LoadingView, Screen, confirmDialog,
} from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useCatalogWrites } from "@/hooks/use-mutations";
import { useStockOutlet } from "@/hooks/use-stock-outlet";
import { errorMessage } from "@/lib/errors";
import { rupiah } from "@/lib/format";
import { MAX_PRODUCT_IMAGES } from "@/services/upload";
import { pos, type Product } from "@/services/pos";
import { colors, fonts, radius } from "@/theme";

type StockSheet = null | "IN" | "ADJUSTMENT";

/** Detail produk: status, foto, stok masuk/koreksi, dan riwayat stok (PRD-02–05). */
export default function ProductDetail() {
  const { id, stock: stockAction, outletId: preferred } = useLocalSearchParams<{ id: string; stock?: string; outletId?: string }>();
  const { outlets, outletId, error: outletError, retry: retryOutlets } = useStockOutlet(preferred);
  const client = useQueryClient();
  // Di luar kelompok "catalog": menghapus produk tidak boleh memuat ulang produk yang sudah hilang.
  const productKey = ["product-detail", id, outletId];
  const { value, error, retry: reload, refresh } = useApiQuery(productKey, async () => {
    const product = await pos.product(id, outletId);
    const categories = await pos.categories(product.outletId ?? product.stockOutletId ?? outletId);
    return { product, category: categories.find((entry) => entry.id === product.categoryId) };
  }, { enabled: !!id && !!outletId });
  const pull = usePullRefresh(refresh);
  const product = value?.product;
  const category = value?.category;
  const setProduct = (update: (current: Product) => Product) =>
    client.setQueryData<NonNullable<typeof value>>(productKey, (current) => current && { ...current, product: update(current.product) });
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<StockSheet>(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const writes = useCatalogWrites();
  const locked = useRef(false);
  // "+ Stok" from Beranda POS (Part 4 B) opens the Stok masuk sheet once the product is loaded.
  const autoOpened = useRef(false);

  // Pemuatan pertama ditangani query; di sini hanya saat kembali ke layar.
  const focusedBefore = useRef(false);
  useFocusEffect(useCallback(() => {
    if (focusedBefore.current && id && outletId) reload();
    focusedBefore.current = true;
  }, [id, outletId, reload]));

  useEffect(() => {
    if (stockAction !== "in" || autoOpened.current || !product || product.unlimitedStock || product.productType === "BUNDLE") return;
    const timer = setTimeout(() => {
      autoOpened.current = true;
      setSheet("IN");
    }, 0);
    return () => clearTimeout(timer);
  }, [stockAction, product]);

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
  if (!product || !id || !outletId) return <Screen title="Produk" back={back}><LoadingView /></Screen>;

  const ownerOutletId = product.outletId ?? product.stockOutletId ?? outletId;
  const outletName = outlets?.find((item) => item.id === ownerOutletId)?.name;
  const stock = product.stockCurrent ?? 0;
  const bundle = product.productType === "BUNDLE";
  const images = product.images ?? [];

  const toggleActive = () =>
    run(async () => {
      const { active } = await writes.setProductStatus(id, !product.active);
      setProduct((current) => ({ ...current, active }));
    }, "Gagal mengubah status");

  const remove = () =>
    confirmDialog(`Hapus ${product.name}?`, "Produk yang pernah terjual tidak bisa dihapus, hanya dinonaktifkan.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => void run(async () => {
          await writes.deleteProduct(id);
          router.replace("/pos/products");
        }, "Tidak bisa menghapus"),
      },
    ]);

  const addPhoto = () => {
    if (images.length >= MAX_PRODUCT_IMAGES) return;
    return run(async () => {
      const photo = await pickProductPhoto();
      if (!photo) return;
      const image = await writes.uploadImage(id, photo);
      setProduct((current) => ({ ...current, images: [...(current.images ?? []), image] }));
    }, "Gagal mengunggah foto");
  };

  const removePhoto = (imageId: string) =>
    run(async () => {
      await writes.deleteImage(id, imageId);
      setProduct((current) => ({ ...current, images: current.images?.filter((image) => image.id !== imageId) }));
    }, "Gagal menghapus foto");

  return (
    <Screen {...pull}
      title="Detail Produk"
      back={back}
      headerRight={
        <Pressable onPress={() => router.push({ pathname: "/pos/products/form", params: { id, outletId: ownerOutletId } })} style={styles.iconBtn}
          accessibilityRole="button" accessibilityLabel="Ubah produk" testID="btn-product-edit">
          <Icon name="edit" size={20} />
        </Pressable>
      }
    >
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <Badge label={product.active ? "Aktif" : "Nonaktif"} tone={product.active ? "ok" : "mut"} />
          {bundle ? <Badge label="Paket" tone="mut" /> : null}
          <StockBadge product={product} />
        </View>
        <AppText variant="h1">{product.name}</AppText>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 20 }}>{rupiah(product.sellPrice)}</AppText>
        {product.description ? <AppText variant="small" color={colors.muted}>{product.description}</AppText> : null}
      </View>

      <Card>
        {outletName ? <InfoRow label="Outlet" value={outletName} /> : null}
        <InfoRow label="Kategori" value={category?.name ?? "—"} />
        <InfoRow label="SKU" value={product.sku ?? "—"} />
        <InfoRow label="Satuan" value={product.unit ?? "—"} />
        <InfoRow label="Harga modal" value={product.costPrice == null ? "—" : rupiah(product.costPrice)} last={bundle} />
        {!bundle ? <InfoRow label="Batas stok menipis" value={product.minStockThreshold == null ? "—" : String(product.minStockThreshold)} last /> : null}
      </Card>

      <ProductPhotos images={images} disabled={busy} onAdd={() => void addPhoto()} onRemove={(imageId) => void removePhoto(imageId)} />

      <View style={styles.stockCard}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.muted}>{bundle ? "Stok dari komponen" : "Stok saat ini"}</AppText>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 24 }}>
            {product.unlimitedStock ? "Tanpa stok" : `${stock} ${product.unit ?? ""}`}
          </AppText>
        </View>
        {!product.unlimitedStock && !bundle ? (
          <View style={{ gap: 6 }}>
            <Button title="Stok masuk" size="sm" icon="plus" disabled={busy} onPress={() => setSheet("IN")} testID="btn-stock-in" />
            <Button title="Koreksi" size="sm" variant="outline" icon="edit" disabled={busy} onPress={() => setSheet("ADJUSTMENT")} testID="btn-stock-adjust" />
          </View>
        ) : null}
      </View>

      {bundle ? (
        <Card>
          <AppText variant="h2">Isi paket</AppText>
          {product.components?.map((item, index) => (
            <InfoRow key={item.productId} label={`${item.quantity} × ${item.name}`}
              value={`${rupiah(item.sellPrice)} · ${item.unlimitedStock ? "Tanpa stok" : `Stok ${item.stockCurrent}`}${item.active ? "" : " · Nonaktif"}`}
              last={index + 1 === product.components?.length} />
          ))}
        </Card>
      ) : <View style={{ gap: 8 }}>
        <AppText variant="h2">Riwayat stok</AppText>
        <StockHistory productId={id} version={historyVersion}
          onOpenOrder={(orderId) => router.push({ pathname: "/kasir/order/[id]", params: { id: orderId } })} />
      </View>}

      <Button title={product.active ? "Nonaktifkan produk" : "Aktifkan produk"} variant="outline" loading={busy} onPress={() => void toggleActive()}
        testID="btn-product-toggle" />
      <AppText variant="caption" color={colors.muted} center>Produk nonaktif tidak muncul di mode Kasir, tetapi tetap ada di riwayat transaksi.</AppText>
      <Button title="Hapus produk" variant="danger" disabled={busy} onPress={remove} />

      {sheet && !bundle ? (
        <StockChangeSheet product={product} outletName={outletName} type={sheet}
          onClose={() => setSheet(null)}
          onSaved={(saved) => {
            setProduct((current) => ({ ...current, ...saved }));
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
