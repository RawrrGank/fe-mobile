import { router } from "expo-router";
import { Alert, StyleSheet, View } from "react-native";

import { StoreIllustration } from "@/components/illustrations";
import { AppText, Button, Icon, Screen, ScreenTitle } from "@/components/ui";
import { DUMMY_ACCOUNT } from "@/data/dummy";
import { dateLong, timeHM } from "@/lib/format";
import { useOnboarding } from "@/store/onboarding-store";
import { useSession } from "@/store/session-store";
import { colors } from "@/theme";

/** Prototype `onb-status`: "Pendaftaran lagi diproses BNI". */
export default function StatusScreen() {
  const o = useOnboarding();
  const login = useSession((s) => s.login);
  const at = o.submittedAt ?? new Date().toISOString();

  // Simulation buttons, like the prototype's side panel ("Verifikasi disetujui" / "Minta perbaikan berkas").
  // TODO(integrasi): status berubah dari hasil verifikasi BNI (polling/push), bukan dari tombol ini.
  const approve = () => {
    o.set({ status: "approved" });
    login({ fullName: DUMMY_ACCOUNT.holderName.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), email: o.email });
    router.replace("/home");
  };
  const askRevision = () => {
    o.set({
      status: "revision",
      revisionNotes: [
        {
          type: "STOREFRONT",
          title: "Foto lokasi usaha kurang jelas",
          note: "Papan nama dan bagian depan toko belum terlihat. Ambil foto dari depan, di tempat terang.",
        },
      ],
    });
    router.replace("/onboarding/revision");
  };

  return (
    <Screen
      footer={
        <Button
          title="Hubungi Merchant Care"
          variant="outline"
          icon="help"
          // TODO(konten): nomor/email Merchant Care dari PO.
          onPress={() => Alert.alert("Merchant Care", "Kontak Merchant Care menunggu data dari PO.")}
        />
      }
    >
      <View style={{ paddingTop: 24, alignItems: "center" }}>
        <StoreIllustration width={300} />
      </View>
      <ScreenTitle title="Status pendaftaran" subtitle={`Email pendaftaran: ${o.email || "-"}`} />

      <View style={styles.item}>
        <View style={styles.icon}>
          <Icon name="clock" size={14} color={colors.tealDark} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="small" color={colors.muted}>
            {dateLong(at)} · {timeHM(at)} WIB
          </AppText>
          <AppText variant="bodyStrong" weight="bold">
            Pendaftaran lagi diproses BNI
          </AppText>
          <AppText variant="small">Cek lagi progresnya di sini atau lewat email dalam rentang waktu 1 hari kerja.</AppText>
        </View>
      </View>

      <View style={styles.sim}>
        <AppText variant="caption" weight="bold" color={colors.link}>
          Simulasi (hanya untuk demo slicing)
        </AppText>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button title="Verifikasi disetujui" size="sm" variant="outline" style={{ flex: 1, paddingHorizontal: 8 }} onPress={approve} />
          <Button title="Minta perbaikan" size="sm" variant="outline" style={{ flex: 1, paddingHorizontal: 8 }} onPress={askRevision} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", gap: 10 },
  icon: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#E6F6F5", alignItems: "center", justifyContent: "center" },
  sim: {
    marginTop: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.promoBorder,
    backgroundColor: colors.promoBg,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
});
