import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText, Button, Checkbox, Notice } from "@/components/ui";
import { useMdrTariffs } from "@/hooks/use-reference";
import { legalConfig } from "@/lib/legal";
import { currentTariff, MDR_SCALES, mdrScaleLabel, tariffLines, type MdrScale } from "@/lib/mdr";
import { colors, fonts, radius } from "@/theme";

/**
 * Persetujuan S&K beserta biayanya (S28, BC-11). Tarif selalu dari server, tidak pernah ditulis tetap, dan
 * centang baru bisa dipakai setelah tarif tampil, supaya pengguna tidak menyetujui biaya yang belum dilihat.
 */
export function TermsConsent({ scale, checked, onChange, disabled }: {
  /** skala dari omzet; tanpa ini semua skala ditampilkan */
  scale?: MdrScale;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const { value: tariffs, error, retry } = useMdrTariffs();
  const [linkError, setLinkError] = useState(false);
  const { termsUrl } = legalConfig();
  const rows = (scale ? [scale] : MDR_SCALES).flatMap((item) => {
    const tariff = tariffs && currentTariff(tariffs, item);
    return tariff ? [{ scale: item, tariff }] : [];
  });

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.card} testID="mdr-cost">
        <AppText style={styles.title}>Biaya MDR QRIS</AppText>
        <AppText variant="caption" color={colors.muted}>Dipotong dari setiap pembayaran QRIS sebelum dana dicairkan.</AppText>
        {rows.map((row) => (
          <View key={row.scale} style={styles.group}>
            <AppText variant="small" weight="semibold">{mdrScaleLabel[row.scale]}</AppText>
            {tariffLines(row.tariff).map(({ label, value }) => (
              <View key={label} style={styles.row} accessible accessibilityLabel={`${label}, ${value} per transaksi`}>
                <AppText variant="small" color={colors.muted} style={{ flex: 1 }}>{label}</AppText>
                <AppText style={styles.rate}>{value}</AppText>
              </View>
            ))}
          </View>
        ))}
        {rows.length ? (
          <AppText variant="caption" color={colors.muted}>
            {scale ? "Skala usaha dihitung dari omzet yang kamu isi dan dipastikan BNI saat verifikasi." : "Skala usahamu ditetapkan BNI saat verifikasi."}
          </AppText>
        ) : error || tariffs ? (
          <Notice tone="err" title={error ? "Tarif MDR gagal dimuat" : "Tarif untuk skala usahamu belum tersedia"}>
            <AppText variant="small">Persetujuan bisa dicentang setelah tarif tampil.</AppText>
            <Button title="Coba lagi" variant="link" onPress={retry} />
          </Notice>
        ) : <ActivityIndicator color={colors.tealDark} accessibilityLabel="Memuat tarif MDR" />}
      </View>
      {termsUrl ? (
        <View style={{ alignItems: "flex-start" }}>
          <Button title="Baca Syarat & Ketentuan" variant="link" testID="link-terms"
            onPress={() => { setLinkError(false); openBrowserAsync(termsUrl).catch(() => setLinkError(true)); }} />
          {linkError ? <AppText variant="caption" color={colors.danger} accessibilityRole="alert">Halaman tidak bisa dibuka. Periksa koneksi lalu coba lagi.</AppText> : null}
        </View>
      ) : null}
      <Checkbox checked={checked} onChange={onChange} disabled={disabled || !rows.length}
        label="Saya menyetujui Syarat & Ketentuan merchant wondr dan biaya MDR QRIS di atas." />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, padding: 14 },
  title: { fontFamily: fonts.bold, fontSize: 14 },
  group: { gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 2 },
  rate: { fontFamily: fonts.bold, fontSize: 14 },
});
