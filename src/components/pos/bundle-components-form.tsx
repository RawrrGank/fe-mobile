import { useCallback, useState } from "react";
import { View } from "react-native";

import { AppText, Button, ErrorView, LoadingView, SelectField, TextField } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { onlyDigits, rupiah } from "@/lib/format";
import { colors } from "@/theme";
import { pos, type BundleComponent, type BundleComponentInput } from "@/services/pos";

export function BundleComponentsForm({ outletId, value, initial, errors, disabled, onChange }: {
  outletId: string;
  value: BundleComponentInput[];
  initial: BundleComponent[];
  errors: Record<string, string>;
  disabled: boolean;
  onChange: (components: BundleComponentInput[]) => void;
}) {
  const [candidate, setCandidate] = useState("");
  const load = useCallback(async () => {
    const query = { outletId, productType: "SINGLE", active: true, size: 100 } as const;
    const first = await pos.products({ ...query, page: 1 });
    const products = [...first.data];
    for (let page = 2; page <= first.meta.totalPages; page++) {
      products.push(...(await pos.products({ ...query, page })).data);
    }
    return products;
  }, [outletId]);
  const { value: products, error, retry } = usePaymentRequest(load);
  const choices = (products ?? []).filter((product) => !value.some((component) => component.productId === product.id));
  const lines = value.map((component) => {
    const product = products?.find(({ id }) => id === component.productId)
      ?? initial.find(({ productId }) => productId === component.productId);
    return { ...component, name: product?.name, cost: product?.costPrice, price: product?.sellPrice, active: product?.active };
  });
  const unitTotal = lines.reduce((total, item) => total + (item.price ?? 0) * item.quantity, 0);
  const cost = lines.every((item) => item.cost != null)
    ? lines.reduce((total, item) => total + (item.cost ?? 0) * item.quantity, 0) : null;

  return (
    <View style={{ gap: 10 }}>
      <AppText variant="h2">Isi paket</AppText>
      <AppText variant="caption">Pilih 2–20 produk satuan aktif dari outlet ini.</AppText>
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
          <SelectField label="Produk satuan" value={candidate} disabled={disabled} onChange={setCandidate}
            options={choices.map((product) => ({ value: product.id, label: product.name }))} />
          <Button title="Tambah komponen" disabled={disabled || !choices.some(({ id }) => id === candidate)} onPress={() => {
            onChange([...value, { productId: candidate, quantity: 1 }]);
            setCandidate("");
          }} variant="outline" />
        </>
      ) : null}
      {errors.components ? <AppText color={colors.danger}>{errors.components}</AppText> : null}
      {lines.length ? (
        <>
          <AppText variant="caption">Harga jika dibeli satuan {rupiah(unitTotal)}</AppText>
          <AppText variant="caption">Harga modal paket {cost == null ? "belum lengkap" : rupiah(cost)}</AppText>
        </>
      ) : null}
    </View>
  );
}
