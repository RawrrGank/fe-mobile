import { Directory, File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { Platform } from "react-native";

import type Svg from "react-native-svg";

import { POSTER_PNG_WIDTH, type QrPoster } from "./qr-poster";

/** PNG base64 dari kartu QRIS yang dirender di luar layar. */
function capturePng({ width, height }: QrPoster, svg: Svg) {
  return new Promise<string>((resolve, reject) => {
    svg.toDataURL((data) => {
      if (data) resolve(data);
      else reject(new Error("Gambar QRIS gagal dibuat. Silakan coba lagi."));
    }, { width: POSTER_PNG_WIDTH, height: Math.round(POSTER_PNG_WIDTH * height / width) });
  });
}

export async function exportQr(poster: QrPoster, svg: Svg, download: boolean) {
  const filename = "qris-statis.png";
  const mimeType = "image/png";
  if (download && Platform.OS === "android") {
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch (error) {
      if ((error as { code?: string }).code === "ERR_PICKER_CANCELLED") return;
      throw error;
    }
    await folder.createFile(filename, mimeType).write(await capturePng(poster, svg), { encoding: "base64" });
    return;
  }

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(await capturePng(poster, svg), { encoding: "base64" });
  await shareAsync(file.uri, { mimeType, UTI: "public.png", dialogTitle: download ? "Simpan QRIS" : "Bagikan QRIS" });
}

export async function exportQrPdf(bytes: Uint8Array) {
  const mimeType = "application/pdf";
  const file = new File(Paths.cache, "qris-statis.pdf");
  file.create({ overwrite: true });
  file.write(bytes);
  await shareAsync(file.uri, { mimeType, UTI: "com.adobe.pdf", dialogTitle: "Simpan QRIS siap cetak" });
}
