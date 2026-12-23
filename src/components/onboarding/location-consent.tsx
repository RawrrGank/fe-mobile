import { Linking, Platform, StyleSheet, View } from "react-native";

import { AppText, Button } from "@/components/ui";
import { colors, radius } from "@/theme";

/** Penjelasan sebelum dialog izin lokasi milik sistem (materi Sesi 5, UU PDP). */
export function LocationConsent({ onAllow, onCancel }: { onAllow: () => void; onCancel: () => void }) {
  return (
    <View style={styles.card}>
      <AppText variant="bodyStrong" accessibilityRole="header">Izinkan akses lokasi?</AppText>
      <AppText variant="caption">
        Lokasi dipakai untuk mengisi titik dan alamat usaha. Koordinatnya dikirim ke Photon (data OpenStreetMap), layanan
        pihak ketiga, untuk mencari alamat. Lokasi hanya dibaca saat kamu memintanya.
      </AppText>
      <View style={styles.actions}>
        <Button title="Nanti saja" size="sm" variant="outline" onPress={onCancel} testID="btn-location-later" />
        <Button title="Lanjutkan" size="sm" onPress={onAllow} testID="btn-location-allow" />
      </View>
    </View>
  );
}

/** Jalan keluar saat izin diblokir: dialog sistem tidak akan muncul lagi. */
export function LocationSettingsButton() {
  if (Platform.OS === "web") return null;
  return (
    <Button title="Buka Pengaturan" size="sm" variant="outline" testID="btn-location-settings"
      onPress={() => void Linking.openSettings().catch(() => undefined)} />
  );
}

const styles = StyleSheet.create({
  card: { gap: 6, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 8 },
});
