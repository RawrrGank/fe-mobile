import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Icon, Stepper, SwipeToDelete, TextField } from "@/components/ui";
import { rupiah } from "@/lib/format";
import { NOTE_MAX_LENGTH } from "@/services/note-templates";
import { itemNotesEnabled } from "@/services/orders";
import { useCart } from "@/store/cart-store";
import { colors, fonts } from "@/theme";

import { NoteTemplateChips } from "./note-template-chips";

/**
 * Editable cart lines (POS-02): quantity cannot exceed known stock.
 * With `noteOutletId` (checkout), each line can carry a product note such as "Tanpa gula".
 */
export function CartLines({ noteOutletId }: { noteOutletId?: string }) {
  const items = useCart((s) => s.items);
  const change = useCart((s) => s.change);
  const remove = useCart((s) => s.remove);
  const setItemNote = useCart((s) => s.setItemNote);
  const [open, setOpen] = useState<string | null>(null);
  const editable = !!noteOutletId && itemNotesEnabled;

  if (!items.length) {
    return <AppText variant="small" color={colors.muted} style={{ paddingVertical: 12 }}>Keranjang kosong. Pilih produk dari katalog.</AppText>;
  }
  return (
    <View>
      {items.map((item) => {
        const expanded = editable && open === item.productId;
        return (
          <SwipeToDelete key={item.productId} label={`Hapus ${item.name}`} onDelete={() => remove(item.productId)}>
          <View style={styles.line}>
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodyStrong" numberOfLines={2}>{item.name}</AppText>
                <AppText variant="caption" color={colors.muted}>{rupiah(item.price)}</AppText>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }}>{rupiah(item.price * item.quantity)}</AppText>
              </View>
              <View style={{ alignItems: "flex-end", gap: 6 }}>
                <Stepper
                  label={item.name}
                  value={item.quantity}
                  onDec={() => change(item.productId, -1)}
                  onInc={() => change(item.productId, 1)}
                  incDisabled={item.max !== undefined && item.quantity >= item.max}
                />
                <Pressable onPress={() => remove(item.productId)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Hapus ${item.name}`}
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Icon name="trash" size={14} color={colors.danger} />
                  <AppText variant="caption" color={colors.danger}>Hapus</AppText>
                </Pressable>
              </View>
            </View>

            {editable ? (
              <Pressable onPress={() => setOpen(expanded ? null : item.productId)} hitSlop={6} accessibilityRole="button"
                accessibilityLabel={`Catatan untuk ${item.name}`} testID={`btn-item-note-${item.productId}`}>
                <AppText variant="caption" color={colors.tealDark} weight="bold">
                  {item.note ? `Catatan: ${item.note}` : "+ Catatan produk"}
                </AppText>
              </Pressable>
            ) : item.note ? (
              <AppText variant="caption" color={colors.muted}>Catatan: {item.note}</AppText>
            ) : null}

            {expanded ? (
              <View style={{ gap: 10 }}>
                <TextField label="Catatan produk" value={item.note ?? ""} onChangeText={(value) => setItemNote(item.productId, value)}
                  maxLength={NOTE_MAX_LENGTH} placeholder="Contoh: tanpa gula" />
                <NoteTemplateChips kind="ITEM" outletId={noteOutletId} note={item.note ?? ""} maxLength={NOTE_MAX_LENGTH}
                  onChange={(value) => setItemNote(item.productId, value)} />
              </View>
            ) : null}
          </View>
          </SwipeToDelete>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { backgroundColor: colors.white, gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  row: { flexDirection: "row", gap: 12 },
});
