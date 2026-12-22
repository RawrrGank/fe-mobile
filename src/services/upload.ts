import { File } from "expo-file-system";
import { Platform } from "react-native";

import { MAX_UPLOAD_BYTES } from "@/constants/onboarding";
import type { Photo } from "@/types";
import { ApiError } from "./http";

export async function appendUploadFile(form: FormData, photo: Photo) {
  const unreadable = "Berkas yang dipilih tidak dapat dibaca. Pilih ulang berkasnya.";
  if (Platform.OS === "web") {
    const response = await fetch(photo.uri);
    if (!response.ok) throw new Error(unreadable);
    form.append("file", await response.blob(), photo.fileName);
    return;
  }

  const file = new File(photo.uri);
  if (!file.exists) throw new Error(unreadable);
  form.append("file", file);
}

export function documentMime(photo: Photo) {
  if (photo.sizeBytes > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, "Ukuran berkas maksimal 5 MB.", "FILE_TOO_LARGE");
  }
  const mime = photo.mimeType ?? {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    pdf: "application/pdf",
  }[photo.fileName.split(".").pop()?.toLowerCase() ?? ""];
  if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "application/pdf") {
    throw new ApiError(415, "Gunakan berkas JPG, PNG, atau PDF.", "UNSUPPORTED_FILE_TYPE");
  }
  return mime;
}

export const MAX_PRODUCT_IMAGES = 3;
export const MAX_PRODUCT_IMAGE_BYTES = 2 * 1024 * 1024;

/** Product photos: JPG/PNG up to 2 MB (PRD-02). */
export function productImageMime(photo: Photo) {
  if (photo.sizeBytes > MAX_PRODUCT_IMAGE_BYTES) {
    throw new ApiError(413, "Ukuran foto produk maksimal 2 MB.", "FILE_TOO_LARGE");
  }
  const ext = photo.fileName.split(".").pop()?.toLowerCase() ?? "";
  const mime = photo.mimeType ?? ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" } as Record<string, string>)[ext];
  if (mime !== "image/jpeg" && mime !== "image/png") {
    throw new ApiError(415, "Gunakan foto JPG atau PNG.", "UNSUPPORTED_FILE_TYPE");
  }
  return mime;
}
