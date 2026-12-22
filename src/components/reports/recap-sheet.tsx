import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, Notice } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { analytics, RECAP_MIME, type RecapFormat } from "@/services/analytics";
import { colors, fonts, radius } from "@/theme";

import { monthName, monthShort, recentMonths } from "./period";

const FORMATS: { value: RecapFormat; label: string; note: string; uti: string }[] = [
  { value: "pdf", label: "PDF", note: "Untuk dibaca dan dicetak", uti: "com.adobe.pdf" },
  { value: "csv", label: "CSV", note: "Untuk diolah di Excel", uti: "public.comma-separated-values-text" },
];

/** Unduh rekap bulanan (ANL-03) as PDF or CSV, then hand it to the share sheet to save or send. */
export function RecapSheet({ visible, onClose, outletId, outletName }: {
  visible: boolean;
  onClose: () => void;
  outletId: string | null;
  outletName: string;
}) {
  const months = recentMonths();
  const [month, setMonth] = useState<string>(months[1] ?? months[0]);
  const [format, setFormat] = useState<RecapFormat>("pdf");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const option = FORMATS.find((item) => item.value === format)!;

  async function download() {
    setBusy(true);
    setError(undefined);
    try {
      const bytes = await analytics.exportRecap(month, format, outletId);
      const filename = `rekap-${month}.${format}`;
      const file = new File(Paths.cache, filename);
      file.create({ overwrite: true });
      file.write(bytes);
      await shareAsync(file.uri, { mimeType: RECAP_MIME[format], UTI: option.uti, dialogTitle: "Simpan rekap" });
      onClose();
    } catch (cause) {
      setError(errorMessage(cause, "Rekap gagal diunduh. Silakan coba lagi."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Unduh rekap">
      <AppText variant="small" weight="semibold">Bulan</AppText>
      <View style={styles.grid}>
        {months.map((item) => (
          <Choice key={item} on={item === month} onPress={() => setMonth(item)} style={styles.month}>
            <AppText variant="small" style={{ fontFamily: item === month ? fonts.bold : fonts.medium }}>{monthShort(item)}</AppText>
          </Choice>
        ))}
      </View>
      <AppText variant="small" weight="semibold" style={{ marginTop: 6 }}>Format</AppText>
      <View style={styles.grid}>
        {FORMATS.map((item) => (
          <Choice key={item.value} on={item.value === format} onPress={() => setFormat(item.value)} style={styles.format}>
            <AppText variant="bodyStrong" style={{ fontFamily: fonts.bold }}>{item.label}</AppText>
            <AppText variant="caption" color={colors.muted}>{item.note}</AppText>
          </Choice>
        ))}
      </View>
      <AppText variant="small" color={colors.muted}>
        Isi rekap: total uang masuk, rincian sumber, penjualan POS, dan rincian harian · {outletName}.
      </AppText>
      {error ? <Notice tone="err">{error}</Notice> : null}
      <Button title={`Unduh ${option.label} ${monthName(month).split(" ")[0]}`} loading={busy} onPress={() => void download()} testID="btn-download-recap" />
    </BottomSheet>
  );
}

function Choice({ on, onPress, style, children }: { on: boolean; onPress: () => void; style: object; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={[styles.choice, style, on && styles.choiceOn]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.white },
  choiceOn: { borderColor: colors.tealDark, backgroundColor: colors.infoBg },
  month: { flexBasis: "30%", flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center" },
  format: { flexBasis: "45%", flexGrow: 1, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10 },
});
