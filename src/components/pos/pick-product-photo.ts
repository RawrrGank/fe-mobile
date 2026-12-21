import * as ImagePicker from "expo-image-picker";

import { productImageMime } from "@/services/upload";
import type { Photo } from "@/types";

export async function pickProductPhoto(): Promise<Photo | undefined> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6, exif: false });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return;

  const photo = {
    uri: asset.uri,
    fileName: asset.fileName ?? asset.file?.name ?? asset.uri.split("/").pop() ?? "foto-produk",
    sizeBytes: asset.fileSize ?? asset.file?.size ?? 0,
    mimeType: asset.mimeType ?? (asset.file?.type || undefined),
  };
  productImageMime(photo);
  return photo;
}
