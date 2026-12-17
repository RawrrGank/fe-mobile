import { rupiah, wibDay } from "@/lib/format";
import type { Payment } from "@/types";
import { buildPayments, OUTLETS } from "./fixtures";
import { announceDemoPayment, bannerDemoPayment } from "@/services/payment-voice";
import type { PaymentDetail, PaymentService, Source } from "@/services/payments";
import { pushMockNotification } from "./notifications";
import { mockActor, type MockActor } from "./session";

const pageSize = 20;
const sourceMap = { STATIC_QR: "STATIC_QRIS", DYNAMIC_MANUAL: "TERIMA_PEMBAYARAN", POS: "POS" } satisfies Record<string, Source>;
const dynamic = new Map<string, PaymentDetail & { expires: number; creator?: Pick<MockActor, "id" | "role"> }>();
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
  source: sourceMap[item.source],
  method: "QRIS",
}));

function detail(id: string): PaymentDetail {
  const entry = dynamic.get(id);
  if (entry) {
    if (entry.status === "PENDING" && Date.now() >= entry.expires) entry.status = "EXPIRED";
    const { expires: _expires, creator: _creator, ...detail } = entry;
    return withMdr(detail);
  }
  const fixture = seed.find((item) => item.id === id);
  if (!fixture) throw new Error("Transaksi tidak ditemukan.");
  return withMdr(fixture);
}

export function mockHomePayments(): Payment[] {
  const paid = Array.from(dynamic.values())
    .filter((item) => item.status === "SUCCESS")
    .map<Payment>((item) => ({
      id: item.id,
      amount: item.amount,
      status: "SUCCESS",
      createdAt: item.createdAt,
      paidAt: item.completedAt ?? undefined,
      source: toPaymentSource[item.source],
      outletId: OUTLETS[0].id,
      payer: null,
    }));
  return [...fixtures, ...paid].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
}

export function simulateMockPayment(id: string) {
  const item = dynamic.get(id);
  if (!item || detail(id).status !== "PENDING") return;
  item.status = "SUCCESS";
  item.completedAt = new Date().toISOString();
  pushMockNotification({
    type: "PAYMENT_RECEIVED",
    title: "Pembayaran QRIS diterima",
    body: `${rupiah(item.amount)} dari ${item.source === "POS" ? "Kasir (POS)" : "QRIS Dinamis"}.`,
    link: `/payments/${id}`,
  });
  announceDemoPayment(item.amount, mockActor().role === "OWNER" ? OUTLETS[0].id : undefined);
  bannerDemoPayment(item.amount, item.source === "POS" ? "Kasir (POS)" : "QRIS Dinamis", item.completedAt);
}

/** QR for a POS checkout; the order reads the payment status back (POS-04). */
export function registerMockPosPayment(orderId: string, amount: number) {
  const now = Date.now();
  const paymentId = `pos-${now}-${dynamic.size}`;
  const expires = now + 900_000;
  dynamic.set(paymentId, {
    id: paymentId, amount, expires, orderId, createdAt: new Date(now).toISOString(),
    source: "POS", method: "QRIS", status: "PENDING",
  });
  return { paymentId, qrString: `WONDR-MERCHANT-DEMO:${paymentId}:${amount}`, validityPeriod: new Date(expires).toISOString() };
}

export const mockPaymentStatus = (id: string) => detail(id).status;

export function cancelMockPayment(id: string) {
  const item = dynamic.get(id);
  if (item && detail(id).status === "PENDING") item.status = "CANCELLED";
}

export const mockSuccessPayments = () =>
  [...seed, ...Array.from(dynamic.keys()).map(detail)].filter((item) => item.status === "SUCCESS");

export function mockManualPaymentsToday(date: string) {
  const actor = mockActor();
  return Array.from(dynamic.values()).filter((item) =>
    item.status === "SUCCESS" && item.source === "TERIMA_PEMBAYARAN"
    && item.creator?.role === actor.role && item.creator.id === actor.id
    && wibDay(new Date(item.createdAt)) === date);
}

export const mockPayments: PaymentService = {
  limits: async () => ({ min: 1, max: 10_000_000 }),
  staticQr: async () => ({
    merchantName: OUTLETS[0].name,
    nmid: "DEMO",
    qrString: "WONDR-MERCHANT-DEMO-STATIC",
  }),
  async create(amount) {
    const now = Date.now();
    const paymentId = `demo-${now}-${dynamic.size}`;
    const expires = now + 900_000;
    dynamic.set(paymentId, {
      id: paymentId, amount, expires, createdAt: new Date(now).toISOString(),
      source: "TERIMA_PEMBAYARAN", method: "QRIS", status: "PENDING", creator: mockActor(),
    });
    return {
      paymentId, amount, status: "PENDING",
      qrString: `WONDR-MERCHANT-DEMO:${paymentId}:${amount}`,
      validityPeriod: new Date(expires).toISOString(),
    };
  },
  async cancel(id) {
    const item = dynamic.get(id);
    if (!item || detail(id).status !== "PENDING") throw new Error("Pembayaran sudah tidak bisa dibatalkan.");
    item.status = "CANCELLED";
    return detail(id);
  },
  detail: async (id) => detail(id),
  inquiry: async (id) => ({ status: detail(id).status }),
  async list({ page, date, dateFrom = date, dateTo = date, source, status = "SUCCESS" }) {
    const items = [...seed, ...Array.from(dynamic.keys()).map(detail)]
      .filter((item) => {
        const day = wibDay(new Date(item.createdAt));
        return item.method === "QRIS" && item.status === status && (!source || item.source === source) &&
          (!dateFrom || day >= dateFrom) && (!dateTo || day <= dateTo);
      })
      .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
    return {
      data: items.slice((page - 1) * pageSize, page * pageSize),
      meta: { totalPages: Math.ceil(items.length / pageSize) },
    };
  },
};
