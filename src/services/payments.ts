import { mockPayments } from "@/mocks/payments";
import { withMerchantWrite, withSession } from "@/store/session-store";
import type { OutletRef } from "@/types";
import { outletQuery } from "./outlets";
import type { PaymentSearch } from "@/lib/payment-search";
import { ApiError, binary, data, http, useMock } from "./http";

export const DEFAULT_QRIS_LIMITS = { min: 1, max: 10_000_000 };

export type Status = "PENDING" | "SUCCESS" | "EXPIRED" | "CANCELLED" | "NEEDS_REVIEW" | "FAILED";
export type QrMode = "MPM" | "CPM";
export type Source = "STATIC_QRIS" | "TERIMA_PEMBAYARAN" | "POS";
export const sourceLabel: Record<Source, string> = {
  STATIC_QRIS: "QRIS Statis",
  TERIMA_PEMBAYARAN: "Terima Pembayaran",
  POS: "Kasir (POS)",
};
export const statusLabel: Record<Status, string> = {
  PENDING: "Menunggu pembayaran",
  SUCCESS: "Berhasil",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
  NEEDS_REVIEW: "Dalam pemeriksaan",
  FAILED: "Gagal",
};

/** Dipakai bila sebab NEEDS_REVIEW tidak dikirim atau tidak dikenal. */
export const NEEDS_REVIEW_TEXT = "Uang masuk, tetapi tidak cocok dengan tagihan. Bisa karena dibayar terlambat, nominalnya berbeda, atau dibayar dua kali.";

export type ReviewReason = "LATE" | "AMOUNT_MISMATCH" | "DOUBLE_PAYMENT";
const reviewReasonText: Record<ReviewReason, string> = {
  LATE: "Uang masuk, tetapi dibayar setelah QR berakhir.",
  AMOUNT_MISMATCH: "Uang masuk, tetapi nominalnya berbeda dengan tagihan.",
  DOUBLE_PAYMENT: "Uang masuk, tetapi QR ini sudah pernah dibayar.",
};
export const needsReviewText = (reason?: ReviewReason | null) => (reason && reviewReasonText[reason]) || NEEDS_REVIEW_TEXT;

export type PaymentDetail = {
  id: string;
  outlet: OutletRef | null;
  source: Source;
  method: "QRIS" | "CASH";
  amount: number;
  status: Status;
  qrMode?: QrMode;
  createdAt: string;
  completedAt?: string | null;
  settlementId?: string | null;
  orderId?: string | null;
  referenceNo?: string | null;
  partnerReferenceNo?: string | null;
  /** Catatan dari pembuat pembayaran. */
  note?: string | null;
  /** Sebab dan pembayaran asal, hanya terisi untuk NEEDS_REVIEW. */
  reviewReason?: ReviewReason | null;
  relatedPaymentId?: string | null;
  mdr?: { tariffPercent?: number; mdrAmount?: number; netAmount?: number };
  /**
   * Dikirim backend di GET /payments/{id} hanya untuk QRIS PENDING (null bila sudah lunas/batal/kedaluwarsa),
   * sehingga QR bisa dibuka dari perangkat lain. Tetap opsional untuk backend lama: tanpa field ini
   * QR hanya bisa dibuka dari memori sesi.
   */
  qrString?: string | null;
  validityPeriod?: string | null;
};

type StaticQr = { qrString: string; merchantName?: string; displayNameQris: string; nmid: string; outlet: OutletRef };
export type CpmPaymentInput = { amount: number; qrContent: string; outletId?: string; requestId?: string };
export type DynamicQr = {
  paymentId: string;
  outlet: OutletRef;
  qrString: string;
  amount: number;
  validityPeriod: string;
  status: Status;
};

type Query = {
  outletId?: string | null; page: number; date?: string; dateFrom?: string; dateTo?: string; source?: Source; status?: Status;
  /** nominal persis dalam rupiah */
  amount?: number;
  /** sebagian nomor referensi atau ID transaksi */
  reference?: string;
};
export const PAGE_SIZE = 20;
/** Ukuran halaman terbesar yang diterima backend, dipakai saat nominal disaring di aplikasi. */
export const SCAN_PAGE_SIZE = 100;
/**
 * Backend yang belum mengenal `amount` dan `reference` mengabaikannya tanpa galat dan mengirim semua transaksi,
 * jadi keduanya hanya dikirim bila flag ini aktif (docs/bantuan-pengaduan-handoff.md).
 */
export const paymentSearchEnabled = useMock || process.env.EXPO_PUBLIC_PAYMENT_SEARCH_ENABLED === "true";
type Page = { data: PaymentDetail[]; meta: { totalPages: number; total?: number } };

export type PaymentService = {
  limits: () => Promise<{ min: number; max: number; cpmMax?: number }>;
  staticQr: (outletId?: string | null) => Promise<StaticQr>;
  create: (amount: number, note?: string, outletId?: string | null) => Promise<DynamicQr>;
  createCpm: (input: CpmPaymentInput) => Promise<PaymentDetail>;
  cancel: (id: string) => Promise<PaymentDetail>;
  detail: (id: string) => Promise<PaymentDetail>;
  inquiry: (id: string) => Promise<{ status: Status }>;
  list: (query: Query) => Promise<Page>;
};

const paymentPath = (id: string) => `/payments/${encodeURIComponent(id)}`;

const real: PaymentService = {
  limits: () => withSession((token) => data("/reference/nominal-limits", { token })),
  staticQr: (outletId) => withSession((token) => data(`/qris/static${outletQuery(outletId)}`, { token })),
  create: (amount, note, outletId) => withMerchantWrite((token) => data("/qris/dynamic", { method: "POST", body: { amount, note, outletId: outletId ?? undefined }, token })),
  createCpm: (body) => withMerchantWrite((token) => data("/qris/cpm", { method: "POST", body, token })),
  cancel: (id) => withMerchantWrite((token) => data(`${paymentPath(id)}/cancel`, { method: "POST", token })),
  detail: (id) => withSession((token) => data(paymentPath(id), { token })),
  inquiry: (id) => withSession((token) => data(`${paymentPath(id)}/inquiry`, { method: "POST", token })),
  list: ({ outletId, page, date, dateFrom = date, dateTo = date, source, status = "SUCCESS", amount, reference }) => {
    if (reference && !paymentSearchEnabled) return Promise.reject(new Error("Pencarian nomor referensi belum tersedia."));
    const scan = amount != null && !paymentSearchEnabled;
    const query = new URLSearchParams({ page: String(page), size: String(scan ? SCAN_PAGE_SIZE : PAGE_SIZE), status });
    if (paymentSearchEnabled && amount != null) query.set("amount", String(amount));
    if (reference) query.set("reference", reference);
    if (dateFrom) query.set("dateFrom", dateFrom);
    if (dateTo) query.set("dateTo", dateTo);
    if (outletId) query.set("outletId", outletId);
    if (source) query.set("source", source);
    // TODO(BE): Verify newest-first ordering across pages in staging.
    const result = withSession((token) => http<Page>(`/payments?${query}`, { token }));
    if (!scan) return result;
    // `total` milik server menghitung semua transaksi, bukan yang cocok, jadi tidak diteruskan.
    return result.then(({ data: items, meta }) => ({ data: items.filter((item) => item.amount === amount), meta: { totalPages: meta.totalPages } }));
  },
};

export function downloadStaticQrPdf(outletId: string) {
  return withSession((token) => binary(`/qris/static/pdf${outletQuery(outletId)}`, token, "application/pdf"));
}

export const payments: PaymentService = useMock ? mockPayments : real;

/** Satu halaman hasil pencarian. ID transaksi dibuka langsung, tanpa memperhitungkan filter. */
export async function searchPayments(search: PaymentSearch, query: Omit<Query, "amount" | "reference">): Promise<Page> {
  if (search.kind === "amount") return payments.list({ ...query, amount: search.amount });
  if (search.kind === "reference") return payments.list({ ...query, reference: search.reference });
  try {
    const item = await payments.detail(search.id);
    // Riwayat hanya memuat QRIS (QR-10).
    if (item.method === "QRIS") return { data: [item], meta: { totalPages: 1, total: 1 } };
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }
  return { data: [], meta: { totalPages: 1, total: 0 } };
}
