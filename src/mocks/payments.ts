import { rupiah, wibDay } from "@/lib/format";
import type { OutletRef, Payment } from "@/types";
import { ApiError } from "@/services/http";
import { getMockOutlet, outletRef, requireActiveMockOutlet } from "./outlet-state";
import { buildPayments, OUTLETS } from "./fixtures";
import { announceDemoPayment, bannerDemoPayment } from "@/services/payment-voice";
import type { PaymentDetail, PaymentService, Source } from "@/services/payments";
import { pushMockNotification } from "./notifications";
import { mockActor, type MockActor } from "./session";

const pageSize = 20;
const MOCK_QR_IN_DETAIL = process.env.EXPO_PUBLIC_MOCK_QR_IN_DETAIL === "true";
const sourceMap = { STATIC_QR: "STATIC_QRIS", DYNAMIC_MANUAL: "TERIMA_PEMBAYARAN", POS: "POS" } satisfies Record<string, Source>;
const refunded = new Map<string, string>();
const generated = new Map<string, PaymentDetail & { expires?: number; creator?: Pick<MockActor, "id" | "role"> }>();
const toPaymentSource = { STATIC_QRIS: "STATIC_QR", TERIMA_PEMBAYARAN: "DYNAMIC_MANUAL", POS: "POS" } as const;

/** Demo MDR estimate: micro-business tariff, 0% up to Rp500.000, otherwise 0,3% (QR-08). */
function withMdr(item: PaymentDetail): PaymentDetail {
  if (item.status !== "SUCCESS") return item;
  const tariffPercent = item.amount <= 500_000 ? 0 : 0.3;
  const mdrAmount = Math.round((item.amount * tariffPercent) / 100);
  return { ...item, mdr: { tariffPercent, mdrAmount, netAmount: item.amount - mdrAmount } };
}
const fixtures = buildPayments();
const seed = fixtures.map<PaymentDetail>((item) => ({
  ...item,
  outlet: OUTLETS.find((outlet) => outlet.id === item.outletId) ?? null,
  completedAt: item.status === "SUCCESS" ? item.createdAt : null,
  source: sourceMap[item.source],
  method: "QRIS",
  referenceNo: item.status === "SUCCESS" ? `DEMO-REF-${item.id}` : null,
}));

/**
 * Contoh pembayaran dari "perangkat lain" (tidak ada di memori sesi), supaya jalur QR tanpa
 * qrString, status Dalam pemeriksaan, dan Dibatalkan bisa dicoba di mock.
 */
(() => {
  const now = Date.now();
  const outlet = OUTLETS[1] ?? OUTLETS[0];
  const base = { outlet, source: "TERIMA_PEMBAYARAN", method: "QRIS" } as const;
  generated.set("other-pending", { ...base, id: "other-pending", amount: 60_000, status: "PENDING", createdAt: new Date(now - 4 * 60_000).toISOString(), expires: now + 11 * 60_000 });
  generated.set("other-review", { ...base, id: "other-review", amount: 35_000, status: "NEEDS_REVIEW", createdAt: new Date(now - 50 * 60_000).toISOString(), reviewReason: "AMOUNT_MISMATCH", relatedPaymentId: "other-cancelled" });
  // Seperti data lama di backend: tanpa outlet, sebab, dan pembayaran asal.
  generated.set("other-review-no-outlet", { ...base, outlet: null, id: "other-review-no-outlet", amount: 47_000, status: "NEEDS_REVIEW", createdAt: new Date(now - 70 * 60_000).toISOString(), referenceNo: "DEMO-REF-0047" });
  generated.set("other-cancelled", { ...base, id: "other-cancelled", amount: 28_000, status: "CANCELLED", createdAt: new Date(now - 90 * 60_000).toISOString() });
  // Lebih lama dari pilihan 30 hari: hanya terjangkau lewat pencarian atau tanggal bebas.
  for (const [id, days, amount] of [["old-45", 45, 137_500], ["old-100", 100, 45_000]] as const) {
    const at = new Date(now - days * 86_400_000).toISOString();
    generated.set(id, { ...base, id, amount, status: "SUCCESS", createdAt: at, completedAt: at, referenceNo: `DEMO-REF-${id}` });
  }
})();

function detail(id: string): PaymentDetail {
  const entry = generated.get(id);
  if (entry) {
    if (entry.status === "PENDING" && entry.expires != null && Date.now() >= entry.expires) entry.status = "EXPIRED";
    const { expires, creator: _creator, ...detail } = entry;
    // Uji jalur "dengan backend": EXPO_PUBLIC_MOCK_QR_IN_DETAIL=true meniru qrString + validityPeriod di detail PENDING.
    if (MOCK_QR_IN_DETAIL && detail.status === "PENDING" && expires != null) {
      return { ...detail, qrString: `WONDR-MERCHANT-DEMO:${id}:${detail.amount}`, validityPeriod: new Date(expires).toISOString() };
    }
    return withMdr(detail);
  }
  const fixture = seed.find((item) => item.id === id);
  if (!fixture) throw new ApiError(404, "Transaksi tidak ditemukan.", "NOT_FOUND");
  return withMdr(fixture);
}

export function mockHomePayments(): Payment[] {
  const paid = Array.from(generated.values())
    .filter((item) => item.status === "SUCCESS")
    .map<Payment>((item) => ({
      id: item.id,
      amount: item.amount,
      status: "SUCCESS",
      createdAt: item.createdAt,
      paidAt: item.completedAt ?? undefined,
      source: toPaymentSource[item.source],
      outletId: item.outlet?.id ?? "",
      outlet: item.outlet,
      payer: null,
    }));
  return [...fixtures.map((item) => ({ ...item, outlet: outletRef(getMockOutlet(item.outletId)) })), ...paid].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
}

export function simulateMockPayment(id: string) {
  const item = generated.get(id);
  if (!item || detail(id).status !== "PENDING") return;
  item.status = "SUCCESS";
  item.completedAt = new Date().toISOString();
  notifyMockPayment(item);
}

export function simulateMockStaticPayment(outletId: string, amount: number) {
  const outlet = outletRef(getMockOutlet(outletId));
  const now = new Date().toISOString();
  const item: PaymentDetail = {
    id: `static-${Date.now()}-${generated.size}`,
    outlet, amount, source: "STATIC_QRIS", method: "QRIS", status: "SUCCESS",
    createdAt: now, completedAt: now,
  };
  generated.set(item.id, item);
  notifyMockPayment(item);
}

const paymentLabels = { STATIC_QRIS: "QRIS Statis", TERIMA_PEMBAYARAN: "Terima Pembayaran", POS: "Kasir (POS)" } as const;

function notifyMockPayment(item: PaymentDetail) {
  const source = paymentLabels[item.source];
  const description = item.outlet ? `${source} · ${item.outlet.name}` : source;
  pushMockNotification({
    type: "PAYMENT_RECEIVED",
    title: "Pembayaran QRIS diterima",
    body: `${rupiah(item.amount)} · ${description}`,
    link: `/payments/${item.id}`,
  });
  announceDemoPayment(item.amount, item.outlet?.id);
  bannerDemoPayment(item.amount, description, item.completedAt ?? item.createdAt, { paymentId: item.id });
}

/** QR for a POS checkout; the order reads the payment status back (POS-04). */
export function registerMockPosPayment(orderId: string, amount: number, outlet: OutletRef) {
  const now = Date.now();
  const paymentId = `pos-${now}-${generated.size}`;
  const expires = now + 900_000;
  generated.set(paymentId, {
    id: paymentId, amount, expires, outlet, orderId, createdAt: new Date(now).toISOString(),
    source: "POS", method: "QRIS", status: "PENDING",
  });
  return { paymentId, qrString: `WONDR-MERCHANT-DEMO:${paymentId}:${amount}`, validityPeriod: new Date(expires).toISOString() };
}

const MAX_CPM = 5_000_000;
const cpmDemoStatus = (qrContent: string) => {
  if (qrContent === "DEMO-CPM-SUCCESS") return "SUCCESS";
  if (qrContent === "DEMO-CPM-FAILED") return "FAILED";
  throw new ApiError(422, "Gunakan QR pelanggan simulasi.");
};

/** Keranjang dibayar dengan memindai QR pelanggan (POS-19); hasilnya langsung final. */
export function chargeMockPosCpm(orderId: string, amount: number, outlet: OutletRef, qrContent: string, id: string) {
  if (amount < 1 || amount > MAX_CPM) throw new ApiError(422, "Nominal QRIS CPM tidak valid.", "VALIDATION_ERROR");
  const status = cpmDemoStatus(qrContent);
  const now = new Date().toISOString();
  generated.set(id, {
    id, amount, outlet, orderId, status, source: "POS", qrMode: "CPM", method: "QRIS",
    createdAt: now, completedAt: status === "SUCCESS" ? now : null,
  });
  if (status === "SUCCESS") notifyMockPayment(detail(id));
  return { paymentId: id, status, qrMode: "CPM", qrString: null, validityPeriod: null } as const;
}

export const mockPaymentStatus = (id: string) => detail(id).status;

export function cancelMockPayment(id: string) {
  const item = generated.get(id);
  if (item && detail(id).status === "PENDING") item.status = "CANCELLED";
}

export const mockSuccessPayments = () =>
  [...seed, ...Array.from(generated.keys()).map(detail)].filter((item) => item.status === "SUCCESS");

export function mockManualPaymentsToday(date: string, outletId?: string) {
  const actor = mockActor();
  return Array.from(generated.values()).filter((item) =>
    item.status === "SUCCESS" && item.source === "TERIMA_PEMBAYARAN"
    && (!outletId || item.outlet?.id === outletId)
    && item.creator?.role === actor.role && item.creator.id === actor.id
    && wibDay(new Date(item.createdAt)) === date);
}

export const mockPayments: PaymentService = {
  limits: async () => ({ min: 1, max: 10_000_000, cpmMax: MAX_CPM }),
  staticQr: async (id) => {
    const outlet = getMockOutlet(id);
    return { merchantName: "Kopi Senja", displayNameQris: outlet.displayNameQris, nmid: outlet.nmid, qrString: outlet.qrString, outlet: outletRef(outlet) };
  },
  async create(amount, note, outletId) {
    if (!Number.isInteger(amount) || amount < 1 || amount > 10_000_000) throw new ApiError(422, "Nominal QRIS tidak valid.");
    const outlet = outletRef(requireActiveMockOutlet(outletId));
    const now = Date.now();
    const paymentId = `demo-${now}-${generated.size}`;
    const expires = now + 900_000;
    generated.set(paymentId, {
      id: paymentId, amount, expires, outlet, note: note?.trim() || null, createdAt: new Date(now).toISOString(),
      source: "TERIMA_PEMBAYARAN", method: "QRIS", status: "PENDING", creator: mockActor(),
    });
    return {
      paymentId, outlet, amount, status: "PENDING",
      qrString: `WONDR-MERCHANT-DEMO:${paymentId}:${amount}`,
      validityPeriod: new Date(expires).toISOString(),
    };
  },
  async cancel(id) {
    const item = generated.get(id);
    if (!item || detail(id).status !== "PENDING") throw new Error("Pembayaran sudah tidak bisa dibatalkan.");
    item.status = "CANCELLED";
    return detail(id);
  },
  async createCpm({ amount, outletId, qrContent }) {
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > MAX_CPM) throw new ApiError(422, "Nominal QRIS CPM tidak valid.");
    const status = cpmDemoStatus(qrContent);
    const actor = mockActor();
    const outlet = outletRef(requireActiveMockOutlet(actor.role === "CASHIER" ? actor.outletId : outletId));
    const now = new Date().toISOString();
    const id = `demo-cpm-${Date.now()}-${generated.size}`;
    generated.set(id, {
      id, outlet, amount, status, source: "TERIMA_PEMBAYARAN", qrMode: "CPM", method: "QRIS",
      createdAt: now, completedAt: status === "SUCCESS" ? now : null, creator: actor,
    });
    const payment = detail(id);
    if (status === "SUCCESS") notifyMockPayment(payment);
    return payment;
  },
  detail: async (id) => detail(id),
  inquiry: async (id) => ({ status: detail(id).status }),
  async list({ outletId, page, date, dateFrom = date, dateTo = date, source, status = "SUCCESS", amount, reference }) {
    const needle = reference?.toLowerCase();
    const items = [...seed, ...Array.from(generated.keys()).map(detail)]
      .filter((item) => {
        const day = wibDay(new Date(item.createdAt));
        return (!outletId || item.outlet?.id === outletId) && item.method === "QRIS" && item.status === status && (!source || item.source === source) &&
          (!dateFrom || day >= dateFrom) && (!dateTo || day <= dateTo) && (amount == null || item.amount === amount) &&
          (!needle || [item.id, item.referenceNo, item.partnerReferenceNo].some((code) => code?.toLowerCase().includes(needle)));
      })
      .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
    return {
      data: items.slice((page - 1) * pageSize, page * pageSize),
      meta: { totalPages: Math.ceil(items.length / pageSize), total: items.length },
    };
  },
};

export function mockOutletHasPendingPayments(id: string) {
  return [...generated.keys()].some((paymentId) => {
    const payment = detail(paymentId);
    return payment.outlet?.id === id && payment.status === "PENDING";
  });
}

export function recordMockPaymentRefund(id: string, at: string) {
  refunded.set(id, at);
}

export function mockPaymentRefundedAt(id: string) {
  return refunded.get(id);
}
