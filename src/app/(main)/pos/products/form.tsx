import { useQuery } from "@tanstack/react-query";
import { router, useFocusEffect, useLocalSearchParams, usePreventRemove } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";

import { OutletSelect } from "@/components/outlets";
import { pickProductPhoto, ProductOutletSheet, ProductPhotos } from "@/components/pos";
import { BundleComponentsForm } from "@/components/pos/bundle-components-form";
import { AppText, Button, Checkbox, ErrorView, LoadingView, Notice, Screen, SelectField, TextField, confirmDialog } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useCatalogWrites } from "@/hooks/use-mutations";
import { useOutlets } from "@/hooks/use-outlets";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { onlyDigits, rupiah } from "@/lib/format";
import { ApiError } from "@/services/http";
import { bundlesEnabled, pos, type BundleComponent, type Product, type ProductImage, type ProductInput } from "@/services/pos";
import { MAX_PRODUCT_IMAGES } from "@/services/upload";
import { useFormDraft, type ProductFormValues } from "@/store/form-draft-store";
import { useOutletStore } from "@/store/outlet-store";
import { colors } from "@/theme";
import type { Photo } from "@/types";

type Form = ProductFormValues;

const empty: Form = {
  name: "", categoryId: "", sku: "", sellPrice: "", costPrice: "", unit: "pcs", description: "",
  unlimitedStock: false, initialStock: "", minStockThreshold: "", productType: "SINGLE", components: [],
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
  productType: p.productType ?? "SINGLE",
  components: p.components?.map(({ productId, quantity }) => ({ productId, quantity })) ?? [],
});

const optionalNumber = (value: string) => (value === "" ? undefined : Number(value));

/** Tambah / ubah produk — prototype `M.pform` (PRD-02/04/06). */
export default function ProductFormRoute() {
  const { id, outletId: preferred } = useLocalSearchParams<{ id?: string; outletId?: string }>();
  // `gcTime: 0`: form diisi sekali dari respons, jadi tidak boleh berasal dari cache lama.
  const query = useQuery({ queryKey: ["product-form", id, preferred], queryFn: () => pos.product(id!, preferred), enabled: !!id, gcTime: 0 });
  const back = () => (router.canGoBack() ? router.back() : router.replace("/pos/products"));
  if (!id) return <ProductForm preferred={preferred} />;
  if (query.data) return <ProductForm key={id} id={id} preferred={preferred} product={query.data} />;
  return (
    <Screen title="Ubah Produk" back={back}>
      {query.isError && !query.isFetching
        ? <ErrorView message={errorMessage(query.error)} onRetry={() => void query.refetch()} /> : <LoadingView />}
    </Screen>
  );
}

function ProductForm({ id, preferred, product }: { id?: string; preferred?: string; product?: Product }) {
  const selectedOutlet = useOutletStore((state) => state.selectedOutletId);
  const editing = !!id;
  const [draft] = useState(() => (editing ? null : useFormDraft.getState().product));
  const [form, setForm] = useState<Form>(() => (product ? fromProduct(product) : draft?.form ?? empty));
  const [initialComponents] = useState<BundleComponent[]>(() => product?.components ?? []);
  const bundle = form.productType === "BUNDLE";
  const [errors, setErrors] = useState<Record<string, string>>({});
  const writes = useCatalogWrites();
  const [busy, setBusy] = useState(false);
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [savedImages, setSavedImages] = useState<ProductImage[]>(() => product?.images ?? []);
  const [pendingPhotos, setPendingPhotos] = useState<{ id: string; photo: Photo }[]>([]);
  const nextPhotoId = useRef(0);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [createdProduct, setCreatedProduct] = useState<Product>();
  const createdId = createdProduct?.id;
  const [initialOutlet, setInitialOutlet] = useState<string | null>(draft?.outletId ?? null);
  const [additionalOutletIds, setAdditionalOutletIds] = useState<string[]>([]);
  const [choosingOutlets, setChoosingOutlets] = useState(false);
  const [productOutlet, setProductOutlet] = useState<string | undefined>(
    () => product?.outletId ?? product?.stockOutletId ?? (product ? preferred : undefined));
  const { value: outlets, error: outletError, retry: retryOutlets } = useOutlets();
  const primary = outlets?.find((item) => item.isPrimary) ?? outlets?.[0];
  const requestedOutlet = initialOutlet ?? preferred ?? selectedOutlet;
  const newOutlet = outlets?.find((item) => item.id === requestedOutlet) ?? primary;
  const additionalOutlets = outlets?.filter((item) => item.id !== newOutlet?.id) ?? [];
  const needsOutlet = !editing && !createdId;
  const photoOnly = !!createdProduct && additionalOutletIds.length > 0;
  const catalogueOutletId = needsOutlet ? newOutlet?.id : productOutlet ?? primary?.id;
  const { value: categories, error: categoryError, retry: retryCategories } = useApiQuery(["pos", "categories", catalogueOutletId],
    () => catalogueOutletId ? pos.categories(catalogueOutletId) : Promise.resolve([]));
  useFocusEffect(useCallback(() => { retryCategories(); }, [retryCategories]));
  const categoryId = form.categoryId || (needsOutlet ? categories?.[0]?.id : undefined) || "";
  const [photoError, setPhotoError] = useState("");
  const locked = useRef(false);
  const savedChanges = useRef(false);
  // Snapshot of the form as loaded, to tell whether leaving would drop changes (T-13).
  const [baseline] = useState(() => (product ? JSON.stringify(fromProduct(product)) : undefined));

  // Draf hanya untuk produk yang belum ada di server, supaya pemulihan tidak membuat produk ganda.
  useEffect(() => {
    if (editing || createdId) return;
    const untouched = !initialOutlet && JSON.stringify(form) === JSON.stringify(empty);
    useFormDraft.getState().setProduct(untouched ? null : { form, outletId: initialOutlet });
  }, [editing, createdId, form, initialOutlet]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const visiblePhotos = [
    ...savedImages.filter((image) => !removedImageIds.includes(image.id)),
    ...pendingPhotos.map(({ id, photo }) => ({ id, url: photo.uri })),
  ];

  const addPhoto = async () => {
    if (locked.current || visiblePhotos.length >= MAX_PRODUCT_IMAGES) return;
    locked.current = true;
    setPickingPhoto(true);
    try {
      const photo = await pickProductPhoto();
      if (!photo) return;
      setPhotoError("");
      const id = `pending-${nextPhotoId.current++}`;
      setPendingPhotos((current) => [...current, { id, photo }]);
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
    else setPendingPhotos((current) => current.filter((item) => item.id !== imageId));
  };

  const submit = async () => {
    if (locked.current || !catalogueOutletId || (!photoOnly && !categories)) return;
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Isi nama produk";
    if (!photoOnly && !categories?.some((item) => item.id === categoryId)) e.categoryId = "Pilih kategori";
    if (!(Number(form.sellPrice) >= 1)) e.sellPrice = "Harga jual minimal Rp1";
    if (!form.unit.trim()) e.unit = "Isi satuan, mis. pcs atau gelas";
    else if (!/[a-z]/i.test(form.unit)) e.unit = "Satuan berupa nama, mis. pcs atau gelas, bukan angka";
    if (bundle && (form.components.length < 2 || form.components.some(({ quantity }) => quantity < 1))) {
      e.components = "Pilih minimal 2 produk dengan jumlah per paket antara 1 dan 999.";
    }
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;

    const productId = id ?? createdId;
    const input: ProductInput = {
      name: form.name.trim(),
      categoryId,
      sku: form.sku.trim() || undefined,
      sellPrice: Number(form.sellPrice),
      unit: form.unit.trim(),
      description: form.description.trim() || undefined,
      ...(bundle ? { components: form.components } : {
        costPrice: optionalNumber(form.costPrice),
        unlimitedStock: form.unlimitedStock,
        minStockThreshold: form.unlimitedStock ? undefined : optionalNumber(form.minStockThreshold),
      }),
    };
    locked.current = true;
    setBusy(true);
    setPhotoError("");
    try {
      const saved = photoOnly ? createdProduct : productId ? await writes.updateProduct(productId, input) : await writes.createProduct({
        ...input,
        ...(bundle ? { productType: "BUNDLE", outletId: catalogueOutletId } : additionalOutletIds.length
          ? { outletIds: [catalogueOutletId, ...additionalOutletIds] }
          : { outletId: catalogueOutletId }),
        ...(bundle || form.unlimitedStock ? {} : { initialStock: optionalNumber(form.initialStock) ?? 0 }),
      });
      const savedOutlet = saved.outletId ?? saved.stockOutletId ?? catalogueOutletId;
      if (!productId) {
        useFormDraft.getState().setProduct(null);
        setForm((current) => ({ ...current, categoryId }));
        setCreatedProduct(saved);
        setProductOutlet(savedOutlet);
      }

      try {
        for (const imageId of removedImageIds) {
          try {
            await writes.deleteImage(saved.id, imageId);
          } catch (error) {
            if (!(error instanceof ApiError) || error.status !== 404) throw error;
          }
          setRemovedImageIds((current) => current.filter((value) => value !== imageId));
          setSavedImages((current) => current.filter((image) => image.id !== imageId));
        }
        for (const pending of pendingPhotos) {
          const image = await writes.uploadImage(saved.id, pending.photo);
          setPendingPhotos((current) => current.filter((item) => item.id !== pending.id));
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
        setAdditionalOutletIds([]);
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

  const dirty = !busy
    && (JSON.stringify(form) !== (baseline ?? JSON.stringify(empty)) || !!initialOutlet || additionalOutletIds.length > 0
      || pendingPhotos.length > 0 || removedImageIds.length > 0);
  // Header back, Android back, and swipe all pass through here while there are unsaved changes.
  usePreventRemove(dirty, ({ repeat }) => {
    if (savedChanges.current) {
      repeat();
      return;
    }
    confirmDialog("Buang perubahan?", "Isian produk yang belum disimpan akan hilang.", [
      { text: "Lanjut mengisi", style: "cancel" },
      { text: "Buang", style: "destructive", onPress: () => {
        if (!editing) useFormDraft.getState().setProduct(null);
        repeat();
      } },
    ]);
  });

  const back = () => {
    if (locked.current) return;
    if (createdId) router.replace({ pathname: "/pos/products/[id]", params: { id: createdId, outletId: productOutlet } });
    else if (router.canGoBack()) router.back();
    else router.replace("/pos/products");
  };

  return (
    <Screen
      title={editing ? "Ubah Produk" : "Tambah Produk"}
      back={back}
      footer={<Button title={photoOnly ? "Simpan Foto" : editing || createdId ? "Simpan Perubahan" : "Simpan Produk"} loading={busy} disabled={pickingPhoto || !catalogueOutletId || (!photoOnly && !categories?.length)}
        onPress={() => void submit()} testID="btn-product-save" />}
    >
      {needsOutlet ? (
        <OutletSelect items={outlets} value={newOutlet?.id ?? null} onChange={(value) => {
          setInitialOutlet(value);
          setAdditionalOutletIds((ids) => ids.filter((id) => id !== value));
          set("categoryId", "");
          set("components", []);
        }} label="Outlet katalog" error={outletError} retry={retryOutlets} disabled={busy || pickingPhoto} />
      ) : null}
      {needsOutlet && bundlesEnabled ? (
        <SelectField label="Jenis produk" value={form.productType}
          options={[{ value: "SINGLE", label: "Satuan" }, { value: "BUNDLE", label: "Paket" }]}
          disabled={busy} onChange={(type) => {
            set("productType", type === "BUNDLE" ? "BUNDLE" : "SINGLE");
            setAdditionalOutletIds([]);
          }} />
      ) : null}
      {needsOutlet && !bundle && newOutlet && additionalOutlets.length ? (
        <>
          <Button title={additionalOutletIds.length ? `Outlet tambahan (${additionalOutletIds.length})` : "Tambah outlet tujuan"}
            variant="outline" disabled={busy || pickingPhoto} onPress={() => setChoosingOutlets(true)} />
          {additionalOutletIds.length ? (
            <AppText variant="caption" color={colors.muted}>
              {additionalOutlets.filter((outlet) => additionalOutletIds.includes(outlet.id)).map((outlet) => outlet.name).join(", ")}
            </AppText>
          ) : null}
          {choosingOutlets ? <ProductOutletSheet catalogueOutlet={newOutlet} outlets={additionalOutlets}
            selectedIds={additionalOutletIds} onChange={setAdditionalOutletIds} onClose={() => setChoosingOutlets(false)} /> : null}
        </>
      ) : null}
      {!photoOnly && categoryError ? <ErrorView message={categoryError} onRetry={retryCategories} /> : null}
      {!photoOnly && catalogueOutletId && categories?.length === 0 ? (
        <Notice tone="warn" title="Belum ada kategori">
          <Button title="Buat kategori dulu" variant="link" onPress={() => router.push({ pathname: "/pos/categories", params: { outletId: catalogueOutletId } })} />
        </Notice>
      ) : null}
      <TextField label="Nama produk" value={form.name} disabled={photoOnly || busy} onChangeText={(v) => set("name", v)} error={errors.name || undefined}
        maxLength={60} placeholder="Contoh: Kopi Susu Gula Aren" />
      <SelectField label="Kategori" value={categoryId} disabled={!categories?.length || photoOnly || busy} onChange={(v) => set("categoryId", v)} error={errors.categoryId || undefined}
        options={(categories ?? []).map((item) => ({ value: item.id, label: item.name }))} />
      <TextField label="Harga jual" value={form.sellPrice} disabled={photoOnly || busy} onChangeText={(v) => set("sellPrice", onlyDigits(v).slice(0, 9))}
        error={errors.sellPrice || undefined} keyboardType="number-pad" prefix={<AppText color={colors.muted}>Rp</AppText>}
        hint={form.sellPrice ? rupiah(Number(form.sellPrice)) : undefined} />
      {!bundle ? <TextField label="Harga modal (opsional)" value={form.costPrice} disabled={photoOnly || busy} onChangeText={(v) => set("costPrice", onlyDigits(v).slice(0, 9))}
        error={errors.costPrice || undefined} keyboardType="number-pad" prefix={<AppText color={colors.muted}>Rp</AppText>}
        hint="Dipakai untuk estimasi laba kotor." /> : null}
      {bundle && catalogueOutletId ? (
        <BundleComponentsForm key={catalogueOutletId} outletId={catalogueOutletId} initial={initialComponents} sellPrice={Number(form.sellPrice)}
          value={form.components} errors={errors} disabled={busy} onChange={(value) => {
            set("components", value);
            setErrors((previous) => Object.fromEntries(Object.entries(previous).filter(([field]) => !field.startsWith("components."))));
          }} />
      ) : null}
      <TextField label="SKU (opsional)" value={form.sku} disabled={photoOnly || busy} onChangeText={(v) => set("sku", v)} error={errors.sku || undefined}
        maxLength={30} autoCapitalize="characters" hint={editing ? undefined : "Dibuat otomatis jika kosong"} />
      <TextField label="Deskripsi (opsional)" value={form.description} disabled={photoOnly || busy} onChangeText={(v) => set("description", v)} maxLength={200} multiline />
      {additionalOutletIds.length > 0 ? (
        <AppText variant="caption" color={colors.muted}>
          Foto dari formulir ini disimpan di outlet katalog. Tambahkan foto untuk outlet lain dari detail produk di outlet masing-masing.
        </AppText>
      ) : null}
      <ProductPhotos images={visiblePhotos} disabled={busy || pickingPhoto} onAdd={() => void addPhoto()} onRemove={removePhoto} />
      {photoError ? <Notice tone="err">{photoError}</Notice> : null}

      {!bundle ? <>
        <AppText variant="h2">Stok</AppText>
        <Checkbox checked={form.unlimitedStock} disabled={photoOnly || busy} onChange={(v) => set("unlimitedStock", v)}
          label="Tanpa stok (produk jasa atau tak terbatas)" />
      </> : null}
      {!bundle && !form.unlimitedStock ? (
        needsOutlet ? (
          <TextField label="Stok awal" value={form.initialStock} onChangeText={(v) => set("initialStock", onlyDigits(v).slice(0, 6))}
            error={errors.initialStock || undefined} disabled={busy} keyboardType="number-pad" placeholder="0"
            hint={additionalOutletIds.length ? "Jumlah ini berlaku untuk setiap outlet yang dipilih." : "Jumlah barang yang tersedia, mis. 50."} />
        ) : (
          <AppText variant="caption" color={colors.muted}>Ubah jumlah stok lewat Stok masuk atau Koreksi di halaman produk.</AppText>
        )
      ) : null}
      <TextField label="Satuan" value={form.unit} disabled={photoOnly || busy} onChangeText={(v) => set("unit", v)} error={errors.unit || undefined}
        maxLength={20} selectTextOnFocus placeholder="pcs" hint="Nama satuan, bukan jumlah. Mis. pcs, gelas, porsi." />
      {!bundle && !form.unlimitedStock ? (
        <TextField label="Batas stok menipis (opsional)" value={form.minStockThreshold} disabled={photoOnly || busy}
          onChangeText={(v) => set("minStockThreshold", onlyDigits(v).slice(0, 6))} error={errors.minStockThreshold || undefined}
          keyboardType="number-pad" hint="Kamu dapat notifikasi saat stok turun ke angka ini." />
      ) : null}
    </Screen>
  );
}
