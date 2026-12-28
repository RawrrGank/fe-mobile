import type { OutletRef } from "@/types";
import { mockOrders } from "@/mocks/pos";
import { withMerchantWrite, withSession } from "@/store/session-store";
import { data, http, useMock } from "./http";
import type { QrMode, Status } from "./payments";
import type { Page, ProductType } from "./pos";

export type OrderStatus = "PENDING" | "PAID" | "EXPIRED" | "CANCELLED" | "REFUNDED";
export type OrderMethod = "CASH" | "QRIS";
export const itemNotesEnabled = useMock || process.env.EXPO_PUBLIC_POS_ITEM_NOTES_ENABLED === "true";
export type CartLine = { productId: string; quantity: number; note?: string };
export type Discount = { type: "NOMINAL" | "PERCENT"; value: number };
export type OrderItemComponent = {
  productId: string;
  name: string;
  sellPrice: number;
  costPrice?: number | null;
  quantity: number;
  unit?: string;
  total: number;
};
export type OrderItem = OrderItemComponent & {
  note?: string | null;
  productType?: ProductType;
  components?: OrderItemComponent[] | null;
};
export type Order = {
  id: string;
  orderNumber: string;
  outlet: OutletRef | null;
  // TODO(BE): struk CASHIER perlu alamat outlet historis di respons order/receipt.
  outletAddress?: string | null;
  cashierId?: string | null;
  cashierName?: string;
  status: OrderStatus;
  method: OrderMethod;
  grossTotal: number;
  discount?: number;
  netTotal: number;
  cashReceived?: number | null;
  change?: number | null;
  items: OrderItem[];
  note?: string | null;
  payment?: {
    referenceNo?: string | null;
    paymentId?: string | null;
    status?: Status;
    /** CPM = QR pelanggan dipindai kasir: tidak ada QR untuk ditampilkan dan tidak bisa dibatalkan. */
    qrMode?: QrMode | null;
    qrString?: string | null;
    validityPeriod?: string | null;
  };
  createdAt: string;
  completedAt?: string | null;
  refundedAt?: string | null;
  refundReason?: string | null;
};
export type OrderSummary = Pick<Order, "id" | "orderNumber" | "status" | "method" | "netTotal" | "cashierId" | "cashierName" | "createdAt" | "outlet">;
export type CartValidation = {
  valid: boolean;
  lines: {
    productId?: string;
    productType?: ProductType;
    name?: string;
    sellPrice?: number;
    requested?: number;
    available?: number;
    ok?: boolean;
    reason?: string | null;
  }[];
};
export type OrderQuery = {
  page: number;
  status?: OrderStatus;
  method?: OrderMethod;
  cashierId?: string;
  outletId?: string;
  dateFrom?: string;
  dateTo?: string;
};
type Checkout = { outletId?: string; items: CartLine[]; discount?: Discount; orderNote?: string };
/** `requestId` menjadi ID pembayaran; nilai yang sama tidak menagih ulang. `qrContent` jangan disimpan atau di-log. */
export type CpmCheckout = Checkout & { qrContent: string; requestId: string };

export const ORDER_PAGE_SIZE = 20;
export const REFUND_WINDOW_DAYS = 7;
export const orderStatusLabel: Record<OrderStatus, string> = {
  PENDING: "Menunggu pembayaran",
  PAID: "Lunas",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
  REFUNDED: "Direfund",
};
export const methodLabel: Record<OrderMethod, string> = { CASH: "Tunai", QRIS: "QRIS" };

export type OrderService = {
  validate: (items: CartLine[], outletId?: string) => Promise<CartValidation>;
  checkoutCash: (body: Checkout & { cashReceived: number }) => Promise<Order>;
  checkoutQris: (body: Checkout) => Promise<Order>;
  /** Tetap mengembalikan order saat pembayaran ditolak (status CANCELLED); periksa `status`. */
  checkoutCpm: (body: CpmCheckout) => Promise<Order>;
  list: (query: OrderQuery) => Promise<Page<OrderSummary>>;
  detail: (id: string) => Promise<Order>;
  cancel: (id: string) => Promise<Order>;
  reopen: (id: string) => Promise<Order>;
  receipt: (id: string) => Promise<Order>;
  refund: (id: string, reason: string) => Promise<Order>;
};

const path = (id: string) => `/pos/orders/${encodeURIComponent(id)}`;
const checkoutBody = <T extends Checkout>(body: T) => itemNotesEnabled ? body : {
  ...body,
  items: body.items.map(({ productId, quantity }) => ({ productId, quantity })),
};

const real: OrderService = {
  validate: (items, outletId) => withMerchantWrite((token) => data("/pos/cart/validate", { method: "POST", body: { items, outletId }, token })),
  checkoutCash: (body) => withMerchantWrite((token) => data("/pos/orders/checkout/cash", { method: "POST", body: checkoutBody(body), token })),
  checkoutQris: (body) => withMerchantWrite((token) => data("/pos/orders/checkout/qris", { method: "POST", body: checkoutBody(body), token })),
  checkoutCpm: (body) => withMerchantWrite((token) => data("/pos/orders/checkout/cpm", { method: "POST", body: checkoutBody(body), token })),
  list: ({ page, ...filters }) => {
    const query = new URLSearchParams({ page: String(page), size: String(ORDER_PAGE_SIZE) });
    for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
    return withSession((token) => http(`/pos/orders?${query}`, { token }));
  },
  detail: (id) => withSession((token) => data(path(id), { token })),
  cancel: (id) => withMerchantWrite((token) => data(`${path(id)}/cancel`, { method: "POST", token })),
  reopen: (id) => withMerchantWrite((token) => data(`${path(id)}/reopen`, { method: "POST", token })),
  receipt: (id) => withSession((token) => data(`${path(id)}/receipt`, { token })),
  refund: (id, reason) => withMerchantWrite((token) => data(`${path(id)}/refund`, { method: "POST", body: { reason }, token })),
};

export const orders = useMock ? mockOrders : real;

/** Discount in rupiah, never more than the gross total (POS-09). */
export function discountAmount(gross: number, discount?: Discount) {
  if (!discount || discount.value <= 0) return 0;
  const value = discount.type === "PERCENT" ? Math.round((gross * Math.min(discount.value, 100)) / 100) : discount.value;
  return Math.min(Math.max(0, value), gross);
}
