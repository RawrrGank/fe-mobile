import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, EmptyState, ErrorView, Icon, LoadingView, Screen, TextField } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { pos, type Category } from "@/services/pos";
import { colors, fonts } from "@/theme";

/** Kategori produk (PRD-01): nama unik, kategori berisi produk tidak bisa dihapus. */
export default function Categories() {
  const [version, setVersion] = useState(0);
  // `version` re-creates the loader so the list reloads after each change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(() => pos.categories(), [version]);
  const { value, error, retry } = usePaymentRequest(load);
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  const open = (target: Category | "new") => {
    setEditing(target);
    setName(target === "new" ? "" : target.name);
    setNameError("");
  };

  const save = async () => {
    if (locked.current || !editing) return;
    if (!name.trim()) return setNameError("Isi nama kategori");
    locked.current = true;
    setBusy(true);
    try {
      if (editing === "new") await pos.createCategory(name.trim());
      else await pos.renameCategory(editing.id, name.trim());
      setEditing(null);
      setVersion((n) => n + 1);
    } catch (failure) {
      setNameError(fieldErrors(failure).name ?? errorMessage(failure));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  const remove = (item: Category) =>
    Alert.alert(`Hapus kategori ${item.name}?`, undefined, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await pos.deleteCategory(item.id);
            setVersion((n) => n + 1);
          } catch (failure) {
            Alert.alert("Tidak bisa menghapus", errorMessage(failure));
          }
        },
      },
    ]);

  return (
    <Screen
      title="Kategori"
      back={() => (router.canGoBack() ? router.back() : router.replace("/pos"))}
      headerRight={
        <Pressable onPress={() => open("new")} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          accessibilityRole="button" accessibilityLabel="Tambah kategori" testID="btn-category-new">
          <Icon name="plus" size={22} />
        </Pressable>
      }
    >
      {error ? <ErrorView message={error} onRetry={retry} /> : !value ? <LoadingView /> : value.length ? (
        <View>
          {value.map((item) => (
            // Part 4: flat row — name, product count, chevron. Tap to rename; delete lives in the sheet.
            <Pressable key={item.id} onPress={() => open(item)} accessibilityRole="button" accessibilityLabel={`Ubah ${item.name}`}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
              <AppText style={{ flex: 1, fontFamily: fonts.bold, fontSize: 15 }} numberOfLines={1}>{item.name}</AppText>
              <AppText variant="small" color={colors.muted}>{`${item.productCount ?? 0} produk`}</AppText>
              <Icon name="chev" size={18} color={colors.ink} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyState icon="tag" title="Belum ada kategori" subtitle="Kategori wajib dipilih saat menambah produk."
          action={<Button title="Buat kategori" size="sm" onPress={() => open("new")} />} />
      )}

      <BottomSheet visible={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Kategori baru" : "Ubah kategori"}>
        <TextField label="Nama kategori" value={name} onChangeText={(text) => { setName(text); setNameError(""); }}
          error={nameError || undefined} maxLength={50} autoFocus placeholder="Contoh: Kopi" />
        <AppText variant="caption" color={colors.muted}>Nama kategori harus unik.</AppText>
        <Button title="Simpan" loading={busy} onPress={() => void save()} testID="btn-category-save" />
        {editing && editing !== "new" ? (
          <Pressable accessibilityRole="button" style={styles.remove} disabled={busy}
            onPress={() => { const item = editing; setEditing(null); remove(item); }}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.danger}>Hapus kategori</AppText>
          </Pressable>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.divider },
  remove: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
});
