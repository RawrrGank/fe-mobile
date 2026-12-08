import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";

import { ShopPic } from "@/components/illustrations";
import { AppText, Button, Icon } from "@/components/ui";
import { MAX_UPLOAD_BYTES } from "@/constants/onboarding";
import { fileSize } from "@/lib/format";
import { colors, radius } from "@/theme";
import type { Photo } from "@/types";

/**
 * Prototype `.fcard` (onb-foto / onb-revisi): title, good/bad examples, hint,
 * "Ambil Foto" + gallery button. After picking: thumbnail, file name, "tersimpan", "Ulangi".
 * The photo only stays on the phone for now.
 * TODO(integrasi): upload foto ke backend setelah dipilih.
 */
export function PhotoCard({
  title,
  hint,
  showExamples,
  photo,
  error,
  fixRequired,
  onPicked,
  testKey,
}: {
  title: string;
  hint: string;
  showExamples: boolean;
  photo?: Photo;
  error?: string;
  /** reviewer asked for a new photo → show the "take photo" state even if one exists */
  fixRequired?: boolean;
  onPicked: (photo: Photo) => void;
  testKey?: string;
}) {
  async function pick(source: "CAMERA" | "GALLERY") {
    const perm =
      source === "CAMERA" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Izin dibutuhkan", source === "CAMERA" ? "Izinkan akses kamera untuk mengambil foto." : "Izinkan akses galeri.", [
        { text: "Batal", style: "cancel" },
        { text: "Buka Pengaturan", onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7, exif: false };
    const res = source === "CAMERA" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const asset = res.canceled ? null : res.assets[0];
    if (!asset) return;
    if (asset.fileSize && asset.fileSize > MAX_UPLOAD_BYTES) {
      Alert.alert("Foto terlalu besar", "Ukuran foto lebih dari 5 MB. Ambil ulang ya.");
      return;
    }
    onPicked({ uri: asset.uri, fileName: asset.fileName ?? "foto.jpg", sizeBytes: asset.fileSize ?? 1_887_436 });
  }

  const done = !!photo && !fixRequired;

  return (
    <View style={[styles.card, !!error && { borderColor: colors.dangerBorder }]}>
      <AppText variant="bodyStrong" weight="bold">
        {title}
      </AppText>

      {done ? (
        <View style={styles.done}>
          {photo!.uri ? <Image source={{ uri: photo!.uri }} style={styles.thumb} contentFit="cover" /> : <ShopPic width={64} height={72} />}
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {photo!.fileName}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {fileSize(photo!.sizeBytes)} · tersimpan
            </AppText>
          </View>
          <Button title="Ulangi" variant="link" onPress={() => pick("CAMERA")} />
        </View>
      ) : (
        <>
          {showExamples ? (
            <View style={styles.exs}>
              <Example good />
              <Example good={false} />
            </View>
          ) : null}
          <AppText variant="small" color={colors.muted}>
            {hint}
          </AppText>
          <Button title="Ambil Foto" icon="cam" size="sm" onPress={() => pick("CAMERA")} testID={`btn-photo-${testKey}`} />
          <View style={{ alignItems: "center" }}>
            <Pressable
              onPress={() => pick("GALLERY")}
              style={styles.gi}
              accessibilityRole="button"
              accessibilityLabel="Pilih dari galeri"
              testID={`btn-gallery-${testKey}`}
            >
              <Icon name="file" size={18} color={colors.tealDark} />
            </Pressable>
          </View>
        </>
      )}

      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

function Example({ good }: { good: boolean }) {
  return (
    <View>
      <ShopPic good={good} />
      <View style={[styles.badge, { backgroundColor: good ? colors.success : colors.dangerBorder }]}>
        <Icon name={good ? "check" : "x"} size={12} color={colors.white} strokeWidth={3} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderStyle: "dashed", borderColor: "#9FB6B3", borderRadius: radius.lg - 2, padding: 14, gap: 10 },
  done: { flexDirection: "row", alignItems: "center", gap: 12 },
  thumb: { width: 64, height: 72, borderRadius: 10, backgroundColor: colors.surface },
  exs: { flexDirection: "row", gap: 12, justifyContent: "center" },
  badge: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  gi: {
    width: 44,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.teal,
    backgroundColor: "#E6F6F5",
    alignItems: "center",
    justifyContent: "center",
  },
});
