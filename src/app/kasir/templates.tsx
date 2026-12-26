import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";

import { AppText, Button, Card, ErrorView, LoadingView, Notice, Screen, Segmented, SwipeToDelete, TextField, confirmDialog } from "@/components/ui";
import { useNoteTemplates } from "@/hooks/use-note-templates";
import { errorMessage } from "@/lib/errors";
import { itemNotesEnabled } from "@/services/orders";
import {
  NOTE_TEMPLATE_LIMIT,
  NOTE_TEMPLATE_MAX_LENGTH,
  cleanNoteTemplate,
  noteKindLabel,
  noteTemplates,
  noteTemplatesAvailable,
  type NoteKind,
  type NoteTemplate,
} from "@/services/note-templates";
import { colors } from "@/theme";

const hints: Record<NoteKind, { text: string; example: string }> = {
  ORDER: { text: "Jenis pesanan untuk satu bill, mis. Dine in atau Takeaway. Masuk ke catatan pesanan.", example: "Contoh: Takeaway" },
  ITEM: { text: "Catatan untuk satu produk di keranjang, mis. Tanpa gula. Masuk ke catatan produk.", example: "Contoh: Tanpa gula" },
};

/** Kelola template catatan kasir untuk satu outlet: tambah, lihat, ubah, hapus. */
export default function NoteTemplates() {
  const params = useLocalSearchParams<{ outletId?: string; kind?: string }>();
  const [kind, setKind] = useState<NoteKind>(itemNotesEnabled && params.kind === "ITEM" ? "ITEM" : "ORDER");

  return (
    <Screen title="Template catatan" back>
      {!noteTemplatesAvailable ? (
        <Notice tone="info">Template catatan membutuhkan konfigurasi Firebase (EXPO_PUBLIC_FIREBASE_*).</Notice>
      ) : !params.outletId ? (
        <Notice tone="info">Pilih outlet di checkout terlebih dahulu.</Notice>
      ) : (
        <>
          {itemNotesEnabled ? <Segmented
            value={kind}
            onChange={setKind}
            options={[{ value: "ORDER", label: noteKindLabel.ORDER }, { value: "ITEM", label: noteKindLabel.ITEM }]}
          /> : null}
          <TemplateEditor key={kind} outletId={params.outletId} kind={kind} />
        </>
      )}
    </Screen>
  );
}

function TemplateEditor({ outletId, kind }: { outletId: string; kind: NoteKind }) {
  const { items, setItems, loading, error, reload } = useNoteTemplates(outletId, kind);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<NoteTemplate | null>(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => { setText(""); setEditing(null); setFormError(""); };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const value = cleanNoteTemplate(text);
      if (items.some((item) => item.id !== editing?.id && item.text.toLowerCase() === value.toLowerCase())) {
        throw new Error("Template ini sudah ada.");
      }
      if (editing) {
        const saved = await noteTemplates.update(editing.id, value, outletId);
        setItems((list) => list.map((item) => (item.id === saved.id ? saved : item)));
      } else {
        const created = await noteTemplates.create(outletId, kind, value);
        // Listener Firestore bisa lebih dulu memasukkan template ini; mode demo tidak punya listener.
        setItems((list) => (list.some((item) => item.id === created.id) ? list : [...list, created]));
      }
      reset();
    } catch (failure) {
      setFormError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const remove = (item: NoteTemplate) =>
    confirmDialog("Hapus template?", `"${item.text}" tidak akan muncul lagi di checkout.`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          try {
            await noteTemplates.remove(item.id, outletId);
            setItems((list) => list.filter((entry) => entry.id !== item.id));
            if (editing?.id === item.id) reset();
          } catch (failure) {
            Alert.alert("Gagal menghapus", errorMessage(failure));
          }
        },
      },
    ]);

  const full = !editing && items.length >= NOTE_TEMPLATE_LIMIT;

  return (
    <>
      <AppText variant="small" color={colors.muted}>{hints[kind].text} Berlaku untuk semua kasir di outlet ini.</AppText>

      <TextField
        label={editing ? "Ubah template" : "Template baru"}
        value={text}
        onChangeText={(value) => { setText(value); setFormError(""); }}
        maxLength={NOTE_TEMPLATE_MAX_LENGTH}
        counter
        placeholder={hints[kind].example}
        error={formError || undefined}
        disabled={full}
        hint={full ? `Maksimal ${NOTE_TEMPLATE_LIMIT} template per jenis.` : undefined}
      />
      <View style={{ flexDirection: "row", gap: 10 }}>
        {editing ? <View style={{ flex: 1 }}><Button title="Batal" variant="outline" onPress={reset} disabled={busy} /></View> : null}
        <View style={{ flex: 1 }}>
          <Button title={editing ? "Simpan" : "Tambah"} onPress={() => void save()} loading={busy} disabled={!text.trim() || full} />
        </View>
      </View>

      {loading && !items.length ? (
        <LoadingView />
      ) : error ? (
        <ErrorView message={error} onRetry={reload} />
      ) : items.length ? (
        <Card>
          {items.map((item) => (
            <SwipeToDelete key={item.id} label={`Hapus template ${item.text}`} onDelete={() => remove(item)}>
            <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 16, backgroundColor: colors.white }}>
              <AppText variant="bodyStrong" style={{ flex: 1 }}>{item.text}</AppText>
              <Pressable onPress={() => { setEditing(item); setText(item.text); setFormError(""); }} hitSlop={8} accessibilityRole="button">
                <AppText variant="small" color={colors.link} weight="bold">Ubah</AppText>
              </Pressable>
              <Pressable onPress={() => remove(item)} hitSlop={8} accessibilityRole="button">
                <AppText variant="small" color={colors.danger} weight="bold">Hapus</AppText>
              </Pressable>
            </View>
            </SwipeToDelete>
          ))}
        </Card>
      ) : (
        <AppText variant="small" color={colors.muted} center>Belum ada template. Tambahkan yang pertama di atas.</AppText>
      )}
    </>
  );
}
