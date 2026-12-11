import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, View } from "react-native";

import { AppText, BottomSheet, Button, EmptyState, ErrorView, Icon, ListItem, LoadingView, Screen, TextField } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { pos, type Category } from "@/services/pos";
import { colors } from "@/theme";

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
            <ListItem
              key={item.id}
              icon="tag"
              title={item.name}
              subtitle={`${item.productCount ?? 0} produk`}
              chevron={false}
              right={
                <View style={{ flexDirection: "row", gap: 4 }}>
                  <Pressable onPress={() => open(item)} hitSlop={6} style={{ padding: 8 }} accessibilityRole="button" accessibilityLabel={`Ubah ${item.name}`}>
                    <Icon name="edit" size={18} color={colors.muted} />
                  </Pressable>
                  <Pressable onPress={() => remove(item)} hitSlop={6} style={{ padding: 8 }} accessibilityRole="button" accessibilityLabel={`Hapus ${item.name}`}>
                    <Icon name="trash" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              }
            />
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
      </BottomSheet>
    </Screen>
  );
}
