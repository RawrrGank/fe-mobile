import { useRef, useState } from "react";

import { AppText, BottomSheet, Button, Notice, TextField } from "@/components/ui";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { onlyDigits } from "@/lib/format";
import type { Product, StockChange } from "@/services/pos";
import { colors } from "@/theme";
import { useCatalogWrites } from "@/hooks/use-mutations";

type Props = {
  product: Product;
  outletName?: string;
  type: StockChange["type"];
  onClose: () => void;
  onSaved: (product: Product) => void;
};

export function StockChangeSheet({ product, outletName, type, onClose, onSaved }: Props) {
  const stock = product.stockCurrent ?? 0;
  const incoming = type === "IN";
  const [quantity, setQuantity] = useState(incoming ? "" : String(stock));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { changeStock } = useCatalogWrites();
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const delta = incoming ? Number(quantity) : Number(quantity) - stock;

  const submit = async () => {
    if (locked.current) return;
    const issues: Record<string, string> = {};
    if (!quantity) issues.quantity = incoming ? "Isi jumlah stok masuk" : "Isi jumlah stok fisik";
    else if (incoming && delta < 1) issues.quantity = "Jumlah minimal 1";
    else if (!incoming && delta === 0) issues.quantity = "Stok fisik sama dengan stok tercatat";
    if (!incoming && !note.trim()) issues.note = "Catatan koreksi wajib diisi";
    setErrors(issues);
    if (Object.keys(issues).length) return;

    locked.current = true;
    setBusy(true);
    try {
      const saved = await changeStock(product.id, { type, quantity: delta, note: note.trim() || undefined });
      onSaved(saved);
    } catch (failure) {
      const details = fieldErrors(failure);
      setErrors(Object.keys(details).length ? details : { request: errorMessage(failure) });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible onClose={() => { if (!locked.current) onClose(); }} title={incoming ? "Stok masuk" : "Koreksi stok"}>
      <AppText variant="bodyStrong">{product.name}</AppText>
      <AppText variant="small" color={colors.muted}>
        {[outletName, `Stok tercatat: ${stock} ${product.unit ?? ""}`.trim()].filter(Boolean).join(" · ")}
      </AppText>
      {errors.request ? <Notice tone="err">{errors.request}</Notice> : null}
      <TextField label={incoming ? "Jumlah masuk" : "Stok fisik sekarang"} value={quantity}
        onChangeText={(value) => { setQuantity(onlyDigits(value).slice(0, 10)); setErrors((current) => ({ ...current, quantity: "", request: "" })); }}
        keyboardType="number-pad" error={errors.quantity || undefined} autoFocus editable={!busy}
        hint={!incoming && quantity ? `Selisih ${delta >= 0 ? "+" : ""}${delta}` : undefined} />
      <TextField label={incoming ? "Catatan (opsional)" : "Catatan koreksi (wajib)"} value={note}
        onChangeText={(value) => { setNote(value); setErrors((current) => ({ ...current, note: "", request: "" })); }}
        error={errors.note || undefined} maxLength={500} editable={!busy}
        placeholder={incoming ? "Contoh: kiriman dari supplier" : "Contoh: 2 barang rusak"}
        hint={incoming ? undefined : "Tulis alasan stok dikoreksi, mis. barang rusak, hilang, atau hasil stok opname."} />
      <Button title="Simpan" loading={busy} onPress={() => void submit()} testID="btn-stock-save" />
    </BottomSheet>
  );
}
