import { useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, Notice } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { useMock } from "@/services/http";
import { documentTitles, onboarding, type ApiDocument } from "@/services/onboarding";
import { withSession } from "@/store/session-store";
import { colors } from "@/theme";

/** Links to uploaded files. `collapsible` folds them behind one "n berkas terunggah" row. */
export function ApplicationDocuments({ documents, collapsible }: { documents: ApiDocument[]; collapsible?: boolean }) {
  const [open, setOpen] = useState(false);
  const opening = useRef(false);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState("");
  const preview = async (id: string) => {
    if (opening.current) return;
    opening.current = true;
    setBusy(id);
    setError("");
    try {
      const result = useMock ? await onboarding.preview("", id) : await withSession((token) => onboarding.preview(token, id));
      if (!useMock && !/^https?:\/\//i.test(result.url)) throw new Error("Tautan pratinjau tidak valid.");
      await Linking.openURL(result.url);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      opening.current = false;
      setBusy(undefined);
    }
  };
  const files = documents.filter(({ fileName }) => fileName || !useMock);
  if (collapsible) {
    if (!files.length) return null;
    return (
      <View style={styles.group}>
        <Pressable style={styles.toggle} onPress={() => setOpen((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
          <AppText weight="bold" style={styles.name}>{files.length} berkas terunggah</AppText>
          <AppText weight="bold" color={colors.link}>{open ? "Tutup" : "Lihat"}</AppText>
        </Pressable>
        {open ? files.map(({ id, type }) => {
          const title = documentTitles[type];
          return (
            <Pressable key={id} style={styles.file} disabled={!!busy} onPress={() => void preview(id)} accessibilityRole="button"
              accessibilityLabel={`Buka ${title}`} accessibilityState={{ disabled: !!busy, busy: busy === id }}>
              <AppText style={styles.name}>{title.charAt(0).toUpperCase() + title.slice(1)}</AppText>
              {busy === id ? <ActivityIndicator color={colors.link} /> : <AppText weight="bold" color={colors.link}>Buka</AppText>}
            </Pressable>
          );
        }) : null}
        {error ? <Notice tone="err">{error}</Notice> : null}
      </View>
    );
  }
  return <>
    {files.map(({ id, type }) => (
      <Button key={id} title={`Lihat ${documentTitles[type]}`} variant="link" loading={busy === id}
        disabled={!!busy && busy !== id} onPress={() => void preview(id)} />
    ))}
    {error ? <Notice tone="err">{error}</Notice> : null}
  </>;
}

const styles = StyleSheet.create({
  group: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
  toggle: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12 },
  file: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12 },
  name: { flex: 1 },
});
