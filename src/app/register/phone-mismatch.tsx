import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppText, Button, Hero, Icon, Screen, ScreenTitle, type IconName } from "@/components/ui";
import { DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts } from "@/theme";

const STEPS: [IconName, string, string][] = [
  ["file", "Foto KTP pemilik rekening", "Untuk mencocokkan data dengan rekening BNI."],
  ["cam", "Verifikasi wajah", "Wajah dicocokkan dengan foto KTP."],
  [
    "shield",
    "Konfirmasi kode WhatsApp",
    "No. HP rekening diperbarui setelah kode di langkah 3 terverifikasi. Nomor lama menerima pemberitahuan keamanan.",
  ],
];

const mask = (p: string) => `${p.slice(0, 3)}••••${p.slice(-4)}`;

/** Prototype `onb-hp` — only shown when the No. HP is not the one on the BNI account. */
export default function PhoneMismatch() {
  const phone = useOnboarding((s) => s.phone);
  const rek = useOnboarding((s) => s.accountNumber);

  return (
    <Screen
      back
      step={1}
      footer={
        <>
          <Button title="Perbarui No. HP secara digital" onPress={() => router.push("/register/phone-ktp")} testID="btn-update-phone" />
          <Button title="Ubah nomor yang dimasukkan" variant="outline" onPress={() => router.back()} />
        </>
      }
    >
      <Hero icon="phone" warn />
      <ScreenTitle
        title="No. HP beda dengan data rekening"
        subtitle={
          <AppText style={{ fontSize: 12.5, lineHeight: 18 }} color={colors.muted}>
            No. HP <AppText style={styles.b}>+62 {mask(phone)}</AppText> tidak sama dengan No. HP yang terdaftar di rekening BNI{" "}
            ••{rek.slice(-4)} (+62 {mask(DUMMY_ACCOUNT.registeredPhone)}).
          </AppText>
        }
      />
      <View style={{ gap: 12 }}>
        <AppText variant="bodyStrong" weight="bold">
          Perbarui sekarang, tanpa ke kantor cabang
        </AppText>
        {STEPS.map(([icon, title, desc], i) => (
          <View key={title} style={styles.row}>
            <View style={styles.av}>
              <Icon name={icon} size={18} color={colors.tealDark} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong" weight="bold">
                {i + 1}. {title}
              </AppText>
              <AppText variant="caption" color={colors.muted}>
                {desc}
              </AppText>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  b: { fontSize: 12.5, fontFamily: fonts.bold, color: colors.ink },
  row: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  av: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
});
