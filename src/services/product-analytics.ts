import { randomUUID } from "expo-crypto";
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { Platform } from "react-native";

import { useProductAnalyticsStore } from "@/store/product-analytics-store";
import { ApiError, http, NetworkError, useMock } from "./http";

/**
 * Pengukuran pemakaian aplikasi (metrik di README). Bukan `analytics.ts`, yang berisi laporan uang masuk merchant.
 *
 * Aturan privasi: properti hanya boleh berupa pilihan tetap di bawah ini. Jangan menambah nominal, nama, nomor
 * transaksi, isi formulir, atau ID akun/merchant. Permintaan dikirim tanpa token supaya tidak terkait dengan akun.
 * Kontrak dan keputusan yang tertunda: docs/product-analytics-handoff.md
 */
type EventProps = {
  screen_view: Record<never, never>;
  onboarding_submitted: { kind: "first" | "revision" };
  pos_activated: Record<never, never>;
  /** QRIS yang tampil masih PENDING; hasil akhirnya dihitung dari data pembayaran di server. */
  checkout_succeeded: { method: "CASH" | "QRIS" | "CPM"; status: string };
  checkout_failed: { method: "CASH" | "QRIS" | "CPM"; reason: string };
  receipt_exported: { format: "png" | "pdf" | "text"; action: "share" | "save" | "print" };
  shift_closed: { balanced: boolean };
};
export type EventName = keyof EventProps;
export type QueuedEvent = {
  id: string;
  name: EventName;
  at: string;
  sessionId: string;
  role: "OWNER" | "CASHIER" | "GUEST";
  /** pola rute, mis. "/transactions/[id]"; tidak pernah memuat ID sebenarnya */
  screen: string;
  props: Record<string, string | boolean>;
};

export const productAnalyticsEnabled = useMock || process.env.EXPO_PUBLIC_PRODUCT_ANALYTICS_ENABLED === "true";

const BATCH = 50;
const FLUSH_AT = 20;
const FLUSH_AFTER_MS = 30_000;
const SESSION_GAP_MS = 30 * 60_000;
/** Jeda setelah gagal, supaya server yang bermasalah tidak dihujani permintaan. */
const RETRY_AFTER_MS = 5 * 60_000;

let sessionId = randomUUID();
let hiddenAt = 0;
let retryAt = 0;
let screen = "";
let role: QueuedEvent["role"] = "GUEST";
let timer: ReturnType<typeof setTimeout> | undefined;
let sending: Promise<void> | undefined;

/** Di demo tidak ada yang dikirim ke mana pun. */
const send = (events: QueuedEvent[]) => useMock ? Promise.resolve() : http<void>("/telemetry/events", {
  method: "POST",
  body: {
    installId: useProductAnalyticsStore.getState().installId,
    app: { version: Constants.expoConfig?.version ?? null, updateId: Updates.updateId ?? null, channel: Updates.channel ?? null, platform: Platform.OS },
    events,
  },
});

async function drain() {
  const store = useProductAnalyticsStore;
  while (store.getState().queue.length) {
    const events = store.getState().queue.slice(0, BATCH);
    try {
      await send(events);
    } catch (failure) {
      // Ditolak permanen (mis. 400): dibuang supaya antrean tidak macet. Selain itu dicoba lagi nanti.
      const rejected = failure instanceof ApiError && failure.status < 500 && ![401, 404, 408, 429].includes(failure.status);
      if (!rejected) {
        retryAt = Date.now() + RETRY_AFTER_MS;
        return;
      }
    }
    store.getState().drop(events.map(({ id }) => id));
  }
}

/** Tidak pernah melempar: pengukuran tidak boleh mengganggu pembayaran. */
export function flushProductAnalytics() {
  clearTimeout(timer);
  timer = undefined;
  if (!productAnalyticsEnabled || Date.now() < retryAt) return Promise.resolve();
  sending ??= drain().catch(() => undefined).finally(() => { sending = undefined; });
  return sending;
}

export function track<Name extends EventName>(name: Name, ...[props]: Record<never, never> extends EventProps[Name] ? [] : [EventProps[Name]]) {
  try {
    const store = useProductAnalyticsStore.getState();
    if (!productAnalyticsEnabled || store.optedOut) return;
    store.enqueue({ id: randomUUID(), name, at: new Date().toISOString(), sessionId, role, screen, props: { ...props } });
    if (useProductAnalyticsStore.getState().queue.length >= FLUSH_AT) void flushProductAnalytics();
    else timer ??= setTimeout(() => void flushProductAnalytics(), FLUSH_AFTER_MS);
  } catch {
    // Sengaja diabaikan.
  }
}

/** `segments` dari Expo Router sudah berupa pola; nama grup seperti "(main)" dibuang. */
export function trackScreen(segments: string[], nextRole: QueuedEvent["role"]) {
  role = nextRole;
  const next = `/${segments.filter((segment) => !segment.startsWith("(")).join("/")}`;
  // Peran berubah sesaat setelah login, sebelum layarnya berpindah; itu bukan kunjungan baru.
  if (next === screen) return;
  screen = next;
  track("screen_view");
}

/** Sesi baru setelah aplikasi ditinggal 30 menit; antrean dikirim saat aplikasi ditinggalkan. */
export function onAppStateChange(active: boolean, now = Date.now()) {
  if (!active) {
    hiddenAt = now;
    void flushProductAnalytics();
  } else if (hiddenAt && now - hiddenAt > SESSION_GAP_MS) sessionId = randomUUID();
}

/** Kode galat server atau jenis gangguan. Pesan galat tidak dikirim karena bisa memuat data pengguna. */
export const failureReason = (failure: unknown) =>
  failure instanceof ApiError ? failure.code ?? `HTTP_${failure.status}` : failure instanceof NetworkError ? "NETWORK" : "UNKNOWN";

export async function trackCheckout<T extends { status: string }>(method: "CASH" | "QRIS" | "CPM", checkout: Promise<T>) {
  try {
    const order = await checkout;
    track("checkout_succeeded", { method, status: order.status });
    return order;
  } catch (failure) {
    track("checkout_failed", { method, reason: failureReason(failure) });
    throw failure;
  }
}
