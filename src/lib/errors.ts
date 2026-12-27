import { ApiError } from "@/services/http";

export const errorMessage = (error: unknown, fallback = "Silakan coba lagi.") =>
  error instanceof Error && error.message ? error.message : fallback;

/** Ditampilkan saat polling status pembayaran gagal beruntun. */
export const CONNECTION_LOST = "Koneksi terputus, status belum diperbarui.";

/** 422 `details` → { field: message } for inline form errors. */
export function fieldErrors(error: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (error instanceof ApiError) for (const detail of error.details ?? []) result[detail.field] ??= detail.message;
  return result;
}
