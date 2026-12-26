import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, Icon, Screen, ScreenTitle, TextField } from "@/components/ui";
import { DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { fileSize, onlyDigits } from "@/lib/format";
import { ktpSchema } from "@/lib/validation";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, radius } from "@/theme";

/** Prototype `onb-hpktp`: KTP photo → NIK + name read from the KTP (editable). Phone-mismatch path only. */
export default function PhoneKtp() {
  const { ktp, ktpPhoto, set } = useOnboarding();
  const [nik, setNik] = useState(ktp?.nik ?? "");
  const [name, setName] = useState(ktp?.name ?? "");
  const [errors, setErrors] = useState<{ nik?: string; name?: string }>({});

  const [tried, setTried] = useState(false);

  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Izin kamera dibutuhkan", "Izinkan akses kamera untuk memotret KTP.", [
        { text: "Batal", style: "cancel" },
        { text: "Buka Pengaturan", onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.7, cameraType: ImagePicker.CameraType.back });
    const asset = res.canceled ? null : res.assets[0];
    if (!asset) return;
    // TODO(BE): baca NIK + nama dari foto KTP (OCR). Sementara diisi data dummy.
    const read = useMock ? DUMMY_ACCOUNT.ktp : { nik, name };
    set({ ktpPhoto: { uri: asset.uri, fileName: asset.fileName ?? "foto_ktp.jpg", sizeBytes: asset.fileSize ?? 1_363_148 }, ktp: read });
    setNik(read.nik);
    setName(read.name);
    setErrors({});
  }

  const next = () => {
    setTried(true);
    if (!ktpPhoto) return;
    const r = ktpSchema.safeParse({ nik, name });
    if (!r.success) {
      const f = r.error.flatten().fieldErrors;
      return setErrors({ nik: f.nik?.[0], name: f.name?.[0] });
    }
    set({ ktp: { nik, name: name.toUpperCase().trim() } });
    router.push("/register/phone-liveness");
  };

  const done = !!ktpPhoto;

  return (
    <Screen back step={1} footer={<Button title="Lanjut ke verifikasi wajah" onPress={next} testID="btn-next" />}>
      <ScreenTitle title="Foto KTP pemilik rekening" subtitle="Pastiin seluruh sisi KTP terlihat jelas, tidak buram, dan tanpa pantulan cahaya." />

      <Pressable
        onPress={takePhoto}
        style={[styles.upl, done && styles.uplDone]}
        accessibilityRole="button"
        accessibilityLabel={done ? "Ulangi foto KTP" : "Ambil foto KTP"}
        testID="btn-ktp-photo"
      >
        <View style={[styles.av, done && { borderColor: "#BFE3D2" }]}>
          <Icon name={done ? "check" : "cam"} size={20} color={done ? colors.success : colors.tealDark} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">{done ? "Foto KTP tersimpan" : "Ambil foto KTP"}</AppText>
          <AppText variant="caption" color={colors.muted}>
            {done ? `${ktpPhoto!.fileName} · ${fileSize(ktpPhoto!.sizeBytes)} · ketuk untuk ulangi` : "Gunakan kamera belakang"}
          </AppText>
        </View>
      </Pressable>

      {tried && !done ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Ambil foto KTP dulu.</AppText> : null}

      {done ? (
        <>
          <AppText style={{ fontSize: 12.5 }} color={colors.muted}>
            {useMock ? "Periksa data simulasi dan ubah jika perlu." : "Isi data sesuai KTP."}
          </AppText>
          <TextField label="NIK" value={nik} onChangeText={(t) => setNik(onlyDigits(t))} error={errors.nik} keyboardType="number-pad" maxLength={16} />
          <TextField label="Nama sesuai KTP" value={name} onChangeText={setName} error={errors.name} autoCapitalize="characters" maxLength={60} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  upl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: radius.lg - 2,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#9FB6B3",
  },
  uplDone: { borderStyle: "solid", borderColor: "#BFE3D2", backgroundColor: "#F3FBF7" },
  av: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
