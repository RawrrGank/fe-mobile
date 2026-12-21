import { router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, View } from "react-native";

import { OutletSelect } from "@/components/outlets";
import { pickProductPhoto, ProductPhotos } from "@/components/pos";
import { AppText, Button, Checkbox, ErrorView, LoadingView, Notice, Screen, SelectField, TextField } from "@/components/ui";
import { useOutlets } from "@/hooks/use-outlets";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { onlyDigits, rupiah } from "@/lib/format";
import { ApiError } from "@/services/http";
import { pos, type Category, type Product, type ProductImage, type ProductInput } from "@/services/pos";
import { colors } from "@/theme";
import type { Photo } from "@/types";

type Form = {
  name: string;
  categoryId: string;
  sku: string;
  sellPrice: string;
  costPrice: string;
  unit: string;
  description: string;
  unlimitedStock: boolean;
  initialStock: string;
  minStockThreshold: string;
};

const empty: Form = {
  name: "", categoryId: "", sku: "", sellPrice: "", costPrice: "", unit: "pcs", description: "",
  unlimitedStock: false, initialStock: "", minStockThreshold: "",
};

const fromProduct = (p: Product): Form => ({
  name: p.name,
  categoryId: p.categoryId,
  sku: p.sku ?? "",
  sellPrice: String(p.sellPrice),
  costPrice: p.costPrice == null ? "" : String(p.costPrice),
  unit: p.unit ?? "",
  description: p.description ?? "",
  unlimitedStock: p.unlimitedStock,
  initialStock: "",
  minStockThreshold: p.minStockThreshold == null ? "" : String(p.minStockThreshold),
});

const optionalNumber = (value: string) => (value === "" ? undefined : Number(value));

/** Tambah / ubah produk — prototype `M.pform` (PRD-02/04/06). */
export default function ProductForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const [form, setForm] = useState<Form>(empty);
  const [categories, setCategories] = useState<Category[]>();
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [savedImages, setSavedImages] = useState<ProductImage[]>([]);
  const [pendingPhoto, setPendingPhoto] = useState<Photo>();
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [createdId, setCreatedId] = useState<string>();
  const [initialOutlet, setInitialOutlet] = useState<string | null>(null);
  const [createdOutlet, setCreatedOutlet] = useState<string>();
  const { value: outlets, error: outletError, retry: retryOutlets } = useOutlets(undefined, !editing && !createdId);
  const primary = outlets?.find((item) => item.isPrimary) ?? outlets?.[0];
  const stockOutlet = outlets?.find((item) => item.id === initialOutlet) ?? primary;
  const needsOutlet = !editing && !createdId && !form.unlimitedStock;
  const [photoError, setPhotoError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const locked = useRef(false);
  const savedChanges = useRef(false);
  // Snapshot of the form as loaded, to tell whether leaving would drop changes (T-13).
  const [baseline, setBaseline] = useState<string>();

  useEffect(() => {
    let alive = true;
    Promise.all([pos.categories(), id ? pos.product(id) : Promise.resolve(undefined)])
      .then(([items, product]) => {
        if (!alive) return;
        setCategories(items);
        setLoadError("");
        if (product) {
          setForm(fromProduct(product));
          setBaseline(JSON.stringify(fromProduct(product)));
          setSavedImages(product.images ?? []);
        } else {
          const start = { ...empty, categoryId: items[0]?.id ?? "" };
          setForm((current) => (current.categoryId || !items[0] ? current : { ...current, categoryId: items[0].id }));
          setBaseline(JSON.stringify(start));
        }
      })
      .catch((error: unknown) => alive && setLoadError(errorMessage(error)));
    return () => { alive = false; };
  }, [id, attempt]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const visiblePhoto = savedImages.find((image) => !removedImageIds.includes(image.id))
    ?? (pendingPhoto && { id: pendingPhoto.uri, url: pendingPhoto.uri });

  const addPhoto = async () => {
    if (locked.current || visiblePhoto) return;
    locked.current = true;
    setPickingPhoto(true);
    try {
      const photo = await pickProductPhoto();
      if (!photo) return;
      setPhotoError("");
      setPendingPhoto(photo);
    } catch (error) {
      setPhotoError(errorMessage(error));
    } finally {
      locked.current = false;
      setPickingPhoto(false);
    }
  };

  const removePhoto = (imageId: string) => {
    if (locked.current) return;
    setPhotoError("");
    if (savedImages.some((image) => image.id === imageId)) setRemovedImageIds((current) => [...current, imageId]);
    else if (pendingPhoto?.uri === imageId) setPendingPhoto(undefined);
  };

  const submit = async () => {
    if (locked.current || (needsOutlet && !stockOutlet)) return;
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Isi nama produk";
    if (!form.categoryId) e.categoryId = "Pilih kategori";
    if (!(Number(form.sellPrice) >= 1)) e.sellPrice = "Harga jual minimal Rp1";
    if (!form.unit.trim()) e.unit = "Isi satuan, mis. pcs atau gelas";
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;

    const productId = id ?? createdId;
    const input: ProductInput = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      sku: form.sku.trim() || undefined,
      sellPrice: Number(form.sellPrice),
      costPrice: optionalNumber(form.costPrice),
      unit: form.unit.trim(),
      description: form.description.trim() || undefined,
      unlimitedStock: form.unlimitedStock,
      initialStock: needsOutlet ? optionalNumber(form.initialStock) ?? 0 : undefined,
      outletId: needsOutlet ? stockOutlet?.id : undefined,
      minStockThreshold: form.unlimitedStock ? undefined : optionalNumber(form.minStockThreshold),
    };
    locked.current = true;
    setBusy(true);
    setPhotoError("");
    try {
      const saved = productId ? await pos.updateProduct(productId, input) : await pos.createProduct(input);
      const savedOutlet = createdOutlet ?? saved.stockOutletId ?? input.outletId;
      if (!productId) {
        setCreatedId(saved.id);
        setCreatedOutlet(savedOutlet ?? undefined);
      }

      try {
        for (const imageId of removedImageIds) {
          try {
            await pos.deleteImage(saved.id, imageId);
          } catch (error) {
            if (!(error instanceof ApiError) || error.status !== 404) throw error;
          }
          setRemovedImageIds((current) => current.filter((value) => value !== imageId));
          setSavedImages((current) => current.filter((image) => image.id !== imageId));
        }
        if (pendingPhoto) {
          const image = await pos.uploadImage(saved.id, pendingPhoto);
          setPendingPhoto(undefined);
          setSavedImages((current) => [...current, image]);
        }
      } catch (error) {
        setPhotoError(`Data produk tersimpan, tetapi perubahan foto belum selesai. ${errorMessage(error)}`);
        return;
      }

      savedChanges.current = true;
      if (editing) router.back();
      else router.replace({ pathname: "/pos/products/[id]", params: { id: saved.id, outletId: savedOutlet ?? undefined } });
    } catch (error) {
      if (error instanceof ApiError && error.code === "OUTLET_NOT_FOUND" && needsOutlet) {
        setInitialOutlet(null);
        retryOutlets();
      }
      const details = fieldErrors(error);
      if (Object.keys(details).length) setErrors(details);
      else Alert.alert("Gagal menyimpan produk", errorMessage(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const dirty = baseline !== undefined && !busy
    && (JSON.stringify(form) !== baseline || !!initialOutlet || !!pendingPhoto || removedImageIds.length > 0);
  // Header back, Android back, and swipe all pass through here while there are unsaved changes.
  usePreventRemove(dirty, ({ repeat }) => {
    if (savedChanges.current) {
      repeat();
      return;
    }
    Alert.alert("Buang perubahan?", "Isian produk yang belum disimpan akan hilang.", [
      { text: "Lanjut mengisi", style: "cancel" },
      { text: "Buang", style: "destructive", onPress: repeat },
    ]);
  });

  const back = () => {
    if (locked.current) return;
    if (createdId) router.replace({ pathname: "/pos/products/[id]", params: { id: createdId, outletId: createdOutlet } });
    else if (router.canGoBack()) router.back();
    else router.replace("/pos/products");
  };

  if (loadError) return <Screen title={editing ? "Ubah Produk" : "Tambah Produk"} back={back}><ErrorView message={loadError} onRetry={() => setAttempt((n) => n + 1)} /></Screen>;
  if (!categories) return <Screen title={editing ? "Ubah Produk" : "Tambah Produk"} back={back}><LoadingView /></Screen>;

  return (
    <Screen
      title={editing ? "Ubah Produk" : "Tambah Produk"}
      back={back}
      footer={<Button title={editing || createdId ? "Simpan Perubahan" : "Simpan Produk"} loading={busy} disabled={pickingPhoto || (needsOutlet && !stockOutlet)}
        onPress={() => void submit()} testID="btn-product-save" />}
    >
      {!categories.length ? (
        <Notice tone="warn" title="Belum ada kategori">
          <Button title="Buat kategori dulu" variant="link" onPress={() => router.push("/pos/categories")} />
        </Notice>
      ) : null}
      <TextField label="Nama produk" value={form.name} onChangeText={(v) => set("name", v)} error={errors.name || undefined}
        maxLength={60} placeholder="Contoh: Kopi Susu Gula Aren" />
      <SelectField label="Kategori" value={form.categoryId} onChange={(v) => set("categoryId", v)} error={errors.categoryId || undefined}
        options={categories.map((item) => ({ value: item.id, label: item.name }))} />
      <TextField label="Harga jual" value={form.sellPrice} onChangeText={(v) => set("sellPrice", onlyDigits(v).slice(0, 9))}
        error={errors.sellPrice || undefined} keyboardType="number-pad" prefix={<AppText color={colors.muted}>Rp</AppText>}
        hint={form.sellPrice ? rupiah(Number(form.sellPrice)) : undefined} />
      <TextField label="Harga modal (opsional)" value={form.costPrice} onChangeText={(v) => set("costPrice", onlyDigits(v).slice(0, 9))}
        error={errors.costPrice || undefined} keyboardType="number-pad" prefix={<AppText color={colors.muted}>Rp</AppText>}
        hint="Dipakai untuk estimasi laba kotor." />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <TextField label="Satuan" value={form.unit} onChangeText={(v) => set("unit", v)} error={errors.unit || undefined} maxLength={20} />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="SKU (opsional)" value={form.sku} onChangeText={(v) => set("sku", v)} error={errors.sku || undefined}
            maxLength={30} autoCapitalize="characters" hint={editing ? undefined : "Dibuat otomatis jika kosong"} />
        </View>
      </View>
      <TextField label="Deskripsi (opsional)" value={form.description} onChangeText={(v) => set("description", v)} maxLength={200} multiline />
      <ProductPhotos image={visiblePhoto} disabled={busy || pickingPhoto} onAdd={() => void addPhoto()} onRemove={removePhoto} />
      {photoError ? <Notice tone="err">{photoError}</Notice> : null}

      <AppText variant="h2">Stok</AppText>
      <Checkbox checked={form.unlimitedStock} onChange={(v) => set("unlimitedStock", v)}
        label="Tanpa stok (produk jasa atau tak terbatas)" />
      {!form.unlimitedStock ? (
        <>
          {!editing && !createdId ? (
            <>
              <OutletSelect items={outlets} value={stockOutlet?.id ?? null} onChange={(value) => setInitialOutlet(value === primary?.id ? null : value)}
                label="Outlet stok awal" error={outletError} retry={retryOutlets} disabled={busy} />
              <TextField label="Stok awal" value={form.initialStock} onChangeText={(v) => set("initialStock", onlyDigits(v).slice(0, 6))}
                error={errors.initialStock || undefined} keyboardType="number-pad" placeholder="0" />
            </>
          ) : (
            <AppText variant="caption" color={colors.muted}>Ubah jumlah stok lewat Stok masuk atau Koreksi di halaman produk.</AppText>
          )}
          <TextField label="Batas stok menipis (opsional)" value={form.minStockThreshold}
            onChangeText={(v) => set("minStockThreshold", onlyDigits(v).slice(0, 6))} error={errors.minStockThreshold || undefined}
            keyboardType="number-pad" hint="Kamu dapat notifikasi saat stok turun ke angka ini." />
        </>
      ) : null}
    </Screen>
  );
}
