import { Image } from "expo-image";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import type { ReactNode } from "react";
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
 */
export function PhotoCard({
  title,
  children,
  hint,
  showExamples,
  useFrontCamera,
  photo,
  error,
  fixRequired,
  onChange,
  onRemove,
  testKey,
  disabled,
}: {
  title: string;
  children?: ReactNode;
  hint: string;
  showExamples: boolean;
  useFrontCamera?: boolean;
  photo?: Photo;
  error?: string;
  /** reviewer asked for a new photo → show the "take photo" state even if one exists */
  fixRequired?: boolean;
  onChange: (photo: Photo) => void;
  onRemove?: () => void;
  testKey?: string;
  disabled?: boolean;
}) {
  async function pick(source: "CAMERA" | "GALLERY") {
    try {
      if (source === "CAMERA") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert("Izin kamera dibutuhkan", "Izinkan akses kamera untuk mengambil foto.", [
            { text: "Batal", style: "cancel" },
            { text: "Buka Pengaturan", onPress: () => Linking.openSettings() },
          ]);
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7, exif: false, cameraType: useFrontCamera ? ImagePicker.CameraType.front : ImagePicker.CameraType.back, preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible };
      const result = source === "CAMERA"
        ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets[0];
      const size = asset.fileSize ?? asset.file?.size;
      onPick(asset.uri, asset.fileName ?? "foto.jpg", size, asset.mimeType);
    } catch (failure) {
      Alert.alert("Gagal memilih foto", failure instanceof Error ? failure.message : "Coba lagi.");
    }
  }

  function onPick(uri: string, fileName: string, reportedSize?: number, mimeType?: string | null) {
    const sizeBytes = reportedSize ?? new File(uri).size;
    if (!sizeBytes || sizeBytes > MAX_UPLOAD_BYTES) {
      Alert.alert("Berkas tidak dapat dipakai", "Pilih berkas JPG, PNG, atau PDF dengan ukuran maksimal 5 MB.");
      return;
    }
    const mime = mimeType || (/\.png$/i.test(fileName) ? "image/png" : /\.pdf$/i.test(fileName) ? "application/pdf" : /\.jpe?g$/i.test(fileName) ? "image/jpeg" : "");
    if (!["image/jpeg", "image/png", "application/pdf"].includes(mime)) {
      Alert.alert("Format berkas tidak didukung", "Pilih berkas JPG, PNG, atau PDF.");
      return;
    }
    onChange({ uri, fileName, sizeBytes, mimeType: mime });
  }

  async function pickPdf() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
      if (result.canceled) return;
      const asset = result.assets[0];
      onPick(asset.uri, asset.name, asset.size ?? asset.file?.size, asset.mimeType);
    } catch (failure) {
      Alert.alert("Gagal memilih dokumen", failure instanceof Error ? failure.message : "Coba lagi.");
    }
  }

  const done = !!photo && !fixRequired;

  return (
    <View style={[styles.card, !!error && { borderColor: colors.dangerBorder }]}>
      <AppText variant="bodyStrong" weight="bold">
        {title}
      </AppText>
      {children}

      {done ? (
        <View style={styles.done}>
          {photo!.uri && photo!.mimeType !== "application/pdf" ? <Image source={{ uri: photo!.uri }} style={styles.thumb} contentFit="cover" /> : <ShopPic width={64} height={72} />}
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {photo!.fileName}
            </AppText>
            <AppText variant="caption" color={colors.muted}>
              {fileSize(photo!.sizeBytes)} · tersimpan
            </AppText>
          </View>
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
        </>
      )}
      <Button title={done ? "Ambil ulang foto" : "Ambil Foto"} disabled={disabled}
        icon="cam" size="sm" onPress={() => pick("CAMERA")} testID={`btn-photo-${testKey}`} />
      <View style={styles.options}>
        <View style={{ alignItems: "center" }}>
            <Pressable
              disabled={disabled}
              onPress={() => pick("GALLERY")}
              style={styles.gi}
              accessibilityRole="button"
              accessibilityLabel="Pilih dari galeri"
              testID={`btn-gallery-${testKey}`}
            >
              <Icon name="file" size={18} color={colors.tealDark} />
            </Pressable>
          </View>
        <Button title="Pilih PDF" variant="link" disabled={disabled} onPress={pickPdf} />
      </View>

      {done && onRemove ? <Button title="Hapus pilihan" disabled={disabled} variant="link" onPress={onRemove} /> : null}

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
  options: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 12 },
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
