import { MAX_UPLOAD_BYTES } from "@/constants/onboarding";
import type { Photo } from "@/types";
import { ApiError } from "./http";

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
