import { router } from "expo-router";
import { View } from "react-native";

import { AppText, Button, Chip } from "@/components/ui";
import { useNoteTemplates } from "@/hooks/use-note-templates";
import { noteTemplatesAvailable, type NoteKind } from "@/services/note-templates";
import { colors } from "@/theme";

const SEPARATOR = ", ";

/** Template catatan: ketuk untuk menambahkan ke catatan, ketuk lagi untuk melepas. */
export function NoteTemplateChips({ kind, outletId, note, maxLength, onChange }: {
  kind: NoteKind;
  outletId?: string;
  note: string;
  maxLength: number;
  onChange: (note: string) => void;
}) {
  const { items, loading, error, reload } = useNoteTemplates(outletId, kind);
  if (!outletId || !noteTemplatesAvailable) return null;

  const parts = note.split(SEPARATOR).map((part) => part.trim()).filter(Boolean);
  const toggle = (text: string) => {
    if (parts.includes(text)) return onChange(parts.filter((part) => part !== text).join(SEPARATOR));
    const next = [...parts, text].join(SEPARATOR);
    if (next.length <= maxLength) onChange(next);
  };
  const manage = () => router.push({ pathname: "/kasir/templates", params: { outletId, kind } });

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <AppText variant="small" color={colors.muted}>{kind === "ORDER" ? "Jenis pesanan" : "Catatan cepat"}</AppText>
        <Button title="Kelola" variant="link" onPress={manage} testID={`btn-note-templates-${kind}`} />
      </View>
      {error ? (
        <Button title={`${error} Coba lagi`} variant="link" onPress={reload} />
      ) : items.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {items.map((item) => (
            <Chip key={item.id} label={item.text} selected={parts.includes(item.text)} onPress={() => toggle(item.text)} />
          ))}
        </View>
      ) : loading ? null : (
        <Button title="Tambah template catatan" variant="link" icon="plus" onPress={manage} />
      )}
    </View>
  );
}
