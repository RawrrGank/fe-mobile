import { Directory, File, Paths } from "expo-file-system";
import { printToFileAsync } from "expo-print";
import { shareAsync } from "expo-sharing";
import { Platform } from "react-native";
import type Svg from "react-native-svg";

import type { Drawing } from "./drawing";

export type ExportOptions = {
  /** tanpa ekstensi */
  name: string;
  /** judul dialog, mis. "Bagikan struk" */
  title: string;
  /** simpan ke perangkat, bukan membagikan */
  download?: boolean;
};
export type PngOptions = ExportOptions & { pixelWidth: number };

const PNG = { mimeType: "image/png", UTI: "public.png", extension: "png" };
const PDF = { mimeType: "application/pdf", UTI: "com.adobe.pdf", extension: "pdf" };

/** iOS menyimpan file lewat menu bagikan ("Simpan ke File"); Android punya pemilih folder sendiri. */
export const savesToFolder = Platform.OS === "android";

/** `null` bila pengguna membatalkan pemilihan folder. */
async function pickFolder() {
  try {
    return await Directory.pickDirectoryAsync();
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_PICKER_CANCELLED") return null;
    throw error;
  }
}

/** Mengembalikan `false` bila pengguna batal memilih folder. */
async function deliver(type: typeof PNG, { name, title, download }: ExportOptions, content: () => Promise<string | Uint8Array>) {
  const filename = `${name}.${type.extension}`;
  const write = async (file: File, value: string | Uint8Array) =>
    typeof value === "string" ? file.write(value, { encoding: "base64" }) : file.write(value);
  if (download && savesToFolder) {
    const folder = await pickFolder();
    if (!folder) return false;
    await write(folder.createFile(filename, type.mimeType), await content());
    return true;
  }
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await write(file, await content());
  await shareAsync(file.uri, { mimeType: type.mimeType, UTI: type.UTI, dialogTitle: title });
  return true;
}

export function exportPng(drawing: Drawing, svg: Svg, options: PngOptions) {
  return deliver(PNG, options, () => new Promise<string>((resolve, reject) => {
    svg.toDataURL((data) => {
      if (data) resolve(data);
      else reject(new Error("Gambar gagal dibuat. Silakan coba lagi."));
    }, { width: options.pixelWidth, height: Math.round(options.pixelWidth * drawing.height / drawing.width) });
  }));
}

export const exportPdfBytes = (bytes: Uint8Array, options: ExportOptions) => deliver(PDF, options, async () => bytes);

/** Ukuran halaman dalam poin (72 per inci). */
export const exportHtmlPdf = (html: string, page: { width: number; height: number }, options: ExportOptions) =>
  deliver(PDF, options, async () => {
    // textZoom tetap 100 supaya ukuran huruf sistem tidak memotong halaman.
    const { base64 } = await printToFileAsync({ html, ...page, base64: true, textZoom: 100, margins: { top: 0, right: 0, bottom: 0, left: 0 } });
    if (!base64) throw new Error("PDF gagal dibuat. Silakan coba lagi.");
    return base64;
  });
