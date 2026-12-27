import * as Sentry from "@sentry/react-native";
import * as Updates from "expo-updates";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

/** Pesan galat bisa memuat data nasabah: buang email, URL, dan deret angka panjang (rekening, NIK, telepon, OTP). */
export const redact = (text: string) => text
  .replace(/https?:\/\/\S+/gi, "[url]")
  .replace(/[^\s@"']+@[^\s@"']+\.[^\s@"']+/g, "[email]")
  .replace(/\+?\d(?:[ .-]?\d){5,}/g, "[angka]");

export function scrubEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  if (event.message) event.message = redact(event.message);
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = redact(exception.value);
  }
  delete event.user;
  delete event.request;
  delete event.extra;
  return event;
}

/** Jejak hanya menyimpan metode dan status HTTP. URL bisa memuat tautan dokumen KTP, alamat, dan koordinat. */
export function scrubBreadcrumb(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null {
  if (breadcrumb.category === "xhr" || breadcrumb.category === "fetch" || breadcrumb.category === "http") {
    const { method, status_code } = breadcrumb.data ?? {};
    return { ...breadcrumb, message: undefined, data: { method, status_code } };
  }
  return breadcrumb.category === "app.lifecycle" ? breadcrumb : null;
}

/** Laporan crash (Sentry). Mati jika DSN kosong atau saat pengembangan. */
export function startCrashReporting() {
  if (!dsn || __DEV__) return;
  Sentry.init({
    dsn,
    environment: Updates.channel || "tanpa-channel",
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  });
  Sentry.setTags({
    "expo-update-id": Updates.updateId ?? "embedded",
    "expo-is-embedded-update": Updates.isEmbeddedLaunch,
  });
}
