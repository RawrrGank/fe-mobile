import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, BottomSheet, Button, Notice } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { analytics, RECAP_MIME, type RecapDataset, type RecapFormat } from "@/services/analytics";
import { colors, fonts, radius } from "@/theme";

import { monthName, monthShort, recentMonths } from "./period";

const FORMATS: { value: RecapFormat; label: string; note: string; uti: string }[] = [
  { value: "pdf", label: "PDF", note: "Dibaca dan dicetak", uti: "com.adobe.pdf" },
  { value: "csv", label: "CSV", note: "Diolah di Excel", uti: "public.comma-separated-values-text" },
];

/** Satu berkas CSV = satu tabel. Selain uang masuk, isinya berasal dari kasir (POS). */
const DATASETS: { value: RecapDataset; label: string; note: string; pos?: boolean }[] = [
  { value: "uang-masuk", label: "Uang masuk QRIS", note: "Per tanggal, outlet, dan sumber" },
  { value: "order-kasir", label: "Order kasir", note: "Tunai dan QRIS, diskon, dan refund", pos: true },
  { value: "produk", label: "Produk terjual", note: "Jumlah, pendapatan, dan HPP per produk", pos: true },
  { value: "paket", label: "Paket terjual", note: "Jumlah dan pendapatan per paket", pos: true },
];

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "outlet";

/** Unduh rekap bulanan (ANL-03) as PDF or CSV, then hand it to the share sheet to save or send. */
export function RecapSheet({ visible, onClose, outletId, outletName, posActive }: {
  visible: boolean;
  onClose: () => void;
  outletId: string | null;
  outletName: string;
  posActive: boolean;
}) {
  const months = recentMonths();
  const [month, setMonth] = useState<string>(months[1] ?? months[0]);
  const [format, setFormat] = useState<RecapFormat>("pdf");
  const [dataset, setDataset] = useState<RecapDataset>("uang-masuk");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const datasets = DATASETS.filter((item) => posActive || !item.pos);
  const running = month === months[0];
  const option = FORMATS.find((item) => item.value === format)!;

  async function download() {
    setBusy(true);
    setError(undefined);
    try {
      const csv = format === "csv";
      const bytes = await analytics.exportRecap(month, format, outletId, csv ? dataset : undefined);
      const filename = `rekap${csv ? `-${dataset}` : ""}_${month}_${outletId ? slug(outletName) : "semua-outlet"}.${format}`;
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
      {running ? (
        <AppText variant="small" color={colors.muted}>{monthName(month).split(" ")[0]} belum selesai. Rekap berisi data sampai hari ini.</AppText>
      ) : null}
      <AppText variant="small" weight="semibold" style={{ marginTop: 6 }}>Format</AppText>
      <View style={styles.grid}>
        {FORMATS.map((item) => (
          <Choice key={item.value} on={item.value === format} onPress={() => setFormat(item.value)} style={styles.format}>
            <AppText variant="bodyStrong" style={{ fontFamily: fonts.bold }}>{item.label}</AppText>
            <AppText variant="caption" color={colors.muted}>{item.note}</AppText>
          </Choice>
        ))}
      </View>
      {format === "csv" ? (
        <>
          <AppText variant="small" weight="semibold" style={{ marginTop: 6 }}>Isi berkas</AppText>
          <View style={styles.list}>
            {datasets.map((item, index) => (
              <Pressable key={item.value} onPress={() => setDataset(item.value)} accessibilityRole="button"
                accessibilityState={{ selected: item.value === dataset }} testID={`recap-dataset-${item.value}`}
                style={[styles.row, index > 0 && styles.rowLine, item.value === dataset && styles.rowOn]}>
                <AppText variant="bodyStrong" style={{ fontFamily: fonts.bold }}>{item.label}</AppText>
                <AppText variant="caption" color={colors.muted}>{item.note}</AppText>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <AppText variant="small" color={colors.muted}>
          {posActive
            ? "Berisi uang masuk per sumber, outlet, dan hari, penjualan kasir, produk, serta paket."
            : "Berisi uang masuk per sumber, outlet, dan hari."}
        </AppText>
      )}
      <AppText variant="small" color={colors.muted}>Outlet: {outletName}</AppText>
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
  choiceOn: { borderColor: colors.lime, backgroundColor: colors.lime },
  month: { flexBasis: "30%", flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center" },
  list: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: "hidden" },
  row: { minHeight: 54, paddingHorizontal: 14, paddingVertical: 8, justifyContent: "center" },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.borderSoft },
  rowOn: { backgroundColor: colors.lime },
  format: { flexBasis: "45%", flexGrow: 1, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10 },
});
