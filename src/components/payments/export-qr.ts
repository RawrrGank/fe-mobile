import { Directory, File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { Platform } from "react-native";

import { qrSvg, type QrGraphic } from "./qr-code";

export async function exportQr(graphic: QrGraphic, download: boolean) {
  const filename = "qris-statis.svg";
  const mimeType = "image/svg+xml";
  if (download && Platform.OS === "android") {
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch (error) {
      if ((error as { code?: string }).code === "ERR_PICKER_CANCELLED") return;
      throw error;
    }
    await folder.createFile(filename, mimeType).write(qrSvg(graphic));
    return;
  }

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(qrSvg(graphic));
  await shareAsync(file.uri, { mimeType, UTI: "public.svg-image", dialogTitle: download ? "Simpan QRIS" : "Bagikan QRIS" });
}

export async function exportQrPdf(bytes: Uint8Array) {
  const mimeType = "application/pdf";
  const file = new File(Paths.cache, "qris-statis.pdf");
  file.create({ overwrite: true });
  file.write(bytes);
  await shareAsync(file.uri, { mimeType, UTI: "com.adobe.pdf", dialogTitle: "Simpan QRIS siap cetak" });
}
