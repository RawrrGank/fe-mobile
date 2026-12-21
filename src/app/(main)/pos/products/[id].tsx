import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { StockBadge } from "@/components/pos/stock-badge";
import { pickProductPhoto, ProductPhotos } from "@/components/pos";
import {
  AppText, Badge, BottomSheet, Button, Card, ErrorView, Icon, InfoRow, LoadingView, PagedFooter, Screen, TextField,
} from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { dateTime, onlyDigits, rupiah } from "@/lib/format";
import {
  pos, stockMoveLabel, type Category, type Product, type StockMove,
} from "@/services/pos";
import { colors, fonts, radius } from "@/theme";

type StockSheet = null | "IN" | "ADJUSTMENT";

/** Detail produk: status, foto, stok masuk/koreksi, dan riwayat stok (PRD-02–05). */
export default function ProductDetail() {
  const { id, stock: stockAction } = useLocalSearchParams<{ id: string; stock?: string }>();
  const [product, setProduct] = useState<Product>();
  const [category, setCategory] = useState<Category>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<StockSheet>(null);
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [sheetErrors, setSheetErrors] = useState<Record<string, string>>({});
  const [historyVersion, setHistoryVersion] = useState(0);
  const locked = useRef(false);
  // "+ Stok" from Beranda POS (Part 4 B) opens the Stok masuk sheet once the product is loaded.
  const autoOpened = useRef(false);

  const reload = useCallback(() => {
    if (!id) return;
    setError("");
    Promise.all([pos.product(id), pos.categories()])
      .then(([item, categories]) => {
        setProduct(item);
        setCategory(categories.find((entry) => entry.id === item.categoryId));
      })
      .catch((failure: unknown) => setError(errorMessage(failure)));
  }, [id]);

  useFocusEffect(reload);

  useEffect(() => {
    if (stockAction !== "in" || autoOpened.current || !product || product.unlimitedStock) return;
    autoOpened.current = true;
    const timer = setTimeout(() => {
      setSheet("IN");
      setQuantity("");
      setNote("");
      setSheetErrors({});
    }, 0);
    return () => clearTimeout(timer);
  }, [stockAction, product]);

  const loadHistory = useCallback(
    (page: number) => pos.stockHistory(id ?? "", page),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, historyVersion],
  );
  const history = usePagedList(loadHistory, (item: StockMove) => item.id);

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
  if (error) return <Screen title="Produk" back={back}><ErrorView message={error} onRetry={reload} /></Screen>;
  if (!product || !id) return <Screen title="Produk" back={back}><LoadingView /></Screen>;

  const stock = product.stockCurrent ?? 0;
  const images = product.images ?? [];

  const toggleActive = () =>
    run(async () => setProduct(await pos.setProductStatus(id, !product.active)), "Gagal mengubah status");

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

  const openSheet = (type: Exclude<StockSheet, null>) => {
    setSheet(type);
    setQuantity(type === "ADJUSTMENT" ? String(stock) : "");
    setNote("");
    setSheetErrors({});
  };

  const saveStock = () => {
    const value = Number(quantity);
    const e: Record<string, string> = {};
    if (quantity === "") e.quantity = sheet === "IN" ? "Isi jumlah stok masuk" : "Isi jumlah stok fisik";
    else if (sheet === "IN" && value < 1) e.quantity = "Jumlah minimal 1";
    else if (sheet === "ADJUSTMENT" && value === stock) e.quantity = "Stok fisik sama dengan stok tercatat";
    if (sheet === "ADJUSTMENT" && !note.trim()) e.note = "Catatan koreksi wajib diisi";
    setSheetErrors(e);
    if (Object.keys(e).length || !sheet) return;
    // ADJUSTMENT dikirim sebagai selisih dari stok tercatat (stok fisik − stok sistem).
    const change = sheet === "IN" ? value : value - stock;
    void run(async () => {
      try {
        setProduct(await pos.changeStock(id, { type: sheet, quantity: change, note: note.trim() || undefined }));
        setSheet(null);
        setHistoryVersion((n) => n + 1);
      } catch (failure) {
        const details = fieldErrors(failure);
        if (!Object.keys(details).length) throw failure;
        setSheetErrors(details);
      }
    }, "Gagal menyimpan stok");
  };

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

      <View style={styles.stockCard}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color={colors.muted}>Stok saat ini</AppText>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 24 }}>
            {product.unlimitedStock ? "Tanpa stok" : `${stock} ${product.unit ?? ""}`}
          </AppText>
        </View>
        {!product.unlimitedStock ? (
          <View style={{ gap: 6 }}>
            <Button title="Stok masuk" size="sm" icon="plus" onPress={() => openSheet("IN")} testID="btn-stock-in" />
            <Button title="Koreksi" size="sm" variant="outline" icon="edit" onPress={() => openSheet("ADJUSTMENT")} testID="btn-stock-adjust" />
          </View>
        ) : null}
      </View>

      {!product.unlimitedStock ? (
        <View>
          <AppText variant="h2">Riwayat stok</AppText>
          {history.items.map((move) => (
            <View key={move.id} style={styles.move}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong">{stockMoveLabel[move.type]}</AppText>
                <AppText variant="caption" color={colors.muted}>
                  {[dateTime(move.createdAt), move.actor, move.outlet?.name, move.orderId ? `Order ${move.orderId.slice(0, 8)}` : null].filter(Boolean).join(" · ")}
                </AppText>
                {move.orderId && !move.outlet ? <Button title="Lihat order dan outlet" variant="link" size="sm"
                  onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id: move.orderId! } })} /> : null}
                {move.note ? <AppText variant="caption">“{move.note}”</AppText> : null}
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <AppText style={{ fontFamily: fonts.bold }} color={move.stockAfter >= move.stockBefore ? colors.success : colors.danger}>
                  {move.stockAfter >= move.stockBefore ? "+" : "−"}{move.quantity}
                </AppText>
                <AppText variant="caption" color={colors.muted}>{move.stockBefore} → {move.stockAfter}</AppText>
              </View>
            </View>
          ))}
          {!history.loading && !history.error && !history.items.length ? (
            <AppText variant="caption" color={colors.muted} style={{ paddingVertical: 10 }}>Belum ada pergerakan stok.</AppText>
          ) : null}
          <PagedFooter loading={history.loading} error={history.error} hasNext={history.hasNext} onRetry={history.retry} onMore={history.loadMore} />
        </View>
      ) : null}

      <Button title={product.active ? "Nonaktifkan produk" : "Aktifkan produk"} variant="outline" loading={busy} onPress={() => void toggleActive()}
        testID="btn-product-toggle" />
      <AppText variant="caption" color={colors.muted} center>Produk nonaktif tidak muncul di mode Kasir, tetapi tetap ada di riwayat transaksi.</AppText>
      <Button title="Hapus produk" variant="danger" disabled={busy} onPress={remove} />

      <BottomSheet visible={!!sheet} onClose={() => setSheet(null)} title={sheet === "IN" ? "Stok masuk" : "Koreksi stok"}>
        <AppText variant="small" color={colors.muted}>Stok tercatat: {stock} {product.unit}</AppText>
        <TextField
          label={sheet === "IN" ? "Jumlah masuk" : "Stok fisik sekarang"}
          value={quantity}
          onChangeText={(v) => { setQuantity(onlyDigits(v).slice(0, 6)); setSheetErrors({}); }}
          keyboardType="number-pad"
          error={sheetErrors.quantity}
          autoFocus
          hint={sheet === "ADJUSTMENT" && quantity !== "" ? `Selisih ${Number(quantity) - stock >= 0 ? "+" : ""}${Number(quantity) - stock}` : undefined}
        />
        <TextField label={sheet === "IN" ? "Catatan (opsional)" : "Catatan koreksi (wajib)"} value={note}
          onChangeText={(v) => { setNote(v); setSheetErrors((c) => ({ ...c, note: "" })); }} error={sheetErrors.note || undefined}
          maxLength={100} placeholder={sheet === "IN" ? "Contoh: kiriman supplier" : "Contoh: 2 gelas pecah"} />
        <Button title="Simpan" loading={busy} onPress={saveStock} testID="btn-stock-save" />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  stockCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14 },
  move: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
