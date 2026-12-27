import { useState } from "react";
import { View } from "react-native";

import { AppText, BottomSheet, Button, ErrorView, LoadingView, SheetOption, TextField } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { onlyDigits, rupiah } from "@/lib/format";
import { colors } from "@/theme";
import { pos, type BundleComponent, type BundleComponentInput } from "@/services/pos";

export function BundleComponentsForm({ outletId, value, initial, sellPrice, errors, disabled, onChange }: {
  outletId: string;
  value: BundleComponentInput[];
  initial: BundleComponent[];
  /** Harga paket yang sedang diisi; 0 bila kosong. */
  sellPrice: number;
  errors: Record<string, string>;
  disabled: boolean;
  onChange: (components: BundleComponentInput[]) => void;
}) {
  const [picking, setPicking] = useState(false);
  const load = async () => {
    const query = { outletId, productType: "SINGLE", active: true, size: 100 } as const;
    const first = await pos.products({ ...query, page: 1 });
    const products = [...first.data];
    for (let page = 2; page <= first.meta.totalPages; page++) {
      products.push(...(await pos.products({ ...query, page })).data);
    }
    return products;
  };
  const { value: products, error, retry } = useApiQuery(["pos", "bundle-choices", outletId], load);
  const choices = (products ?? []).filter((product) => !value.some((component) => component.productId === product.id));
  const lines = value.map((component) => {
    const product = products?.find(({ id }) => id === component.productId)
      ?? initial.find(({ productId }) => productId === component.productId);
    return { ...component, name: product?.name, cost: product?.costPrice, price: product?.sellPrice, active: product?.active };
  });
  const unitTotal = lines.reduce((total, item) => total + (item.price ?? 0) * item.quantity, 0);
  const cost = lines.every((item) => item.cost != null)
    ? lines.reduce((total, item) => total + (item.cost ?? 0) * item.quantity, 0) : null;

  const guide = !value.length ? "Pilih minimal 2 produk untuk dijadikan paket. Contoh: 1 Kopi + 2 Roti."
    : value.length === 1 && value[0].quantity > 0 ? "Tambah 1 produk lagi." : "Pilih 2–20 produk satuan aktif dari outlet ini.";
  const complete = lines.length >= 2 && sellPrice > 0 && lines.every((item) => item.price != null && item.quantity > 0);

  return (
    <View style={{ gap: 10 }}>
      <AppText variant="h2">Isi paket</AppText>
      <AppText variant="caption">{guide}</AppText>
      {error ? <ErrorView message={error} onRetry={retry} /> : !products ? <LoadingView /> : null}
      {lines.map((item, index) => (
        <View key={item.productId} style={{ gap: 4 }}>
          <AppText weight="semibold">{item.name ?? "Produk"}{item.active === false ? " · Nonaktif" : ""}</AppText>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <TextField label="Jumlah per paket" value={String(item.quantity || "")} keyboardType="number-pad"
                error={errors[`components.${index}.quantity`] || errors[`components.${index}.productId`]}
                disabled={disabled} onChangeText={(text) => onChange(value.map((entry, i) =>
                  i === index ? { ...entry, quantity: Number(onlyDigits(text).slice(0, 3)) } : entry))} />
            </View>
            <Button title="Hapus" variant="outline" size="sm" disabled={disabled}
              onPress={() => onChange(value.filter((entry) => entry.productId !== item.productId))} />
          </View>
        </View>
      ))}
      {choices.length && value.length < 20 ? (
        <>
          <Button title="+ Tambah produk ke paket" variant="outline" disabled={disabled} onPress={() => setPicking(true)} />
          <BottomSheet visible={picking} onClose={() => setPicking(false)} title="Tambah produk ke paket">
            <View>
              {choices.map((product) => (
                <SheetOption key={product.id} label={`${product.name} · ${rupiah(product.sellPrice)}`} selected={false}
                  onPress={() => {
                    onChange([...value, { productId: product.id, quantity: 1 }]);
                    setPicking(false);
                  }} />
              ))}
            </View>
          </BottomSheet>
        </>
      ) : null}
      {errors.components ? <AppText color={colors.danger}>{errors.components}</AppText> : null}
      {lines.length ? (
        <>
          <AppText variant="caption">Harga jika dibeli satuan {rupiah(unitTotal)}</AppText>
          <AppText variant="caption">Harga modal paket {cost == null ? "belum lengkap" : rupiah(cost)}</AppText>
          {complete ? sellPrice < unitTotal
            ? <AppText weight="semibold">Pembeli hemat {rupiah(unitTotal - sellPrice)}</AppText>
            : <AppText color={colors.danger}>Harga paket belum lebih murah daripada beli satuan.</AppText> : null}
        </>
      ) : null}
    </View>
  );
}
