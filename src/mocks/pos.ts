import { MAX_PRODUCT_OUTLETS } from "@/constants/pos";
import { wibDay } from "@/lib/format";
import { passwordRules } from "@/lib/validation";
import type { Cashier, CashierService, LoginRecord } from "@/services/cashiers";
import { ApiError, type FieldError } from "@/services/http";
import type { CartLine, Discount, Order, OrderItem, OrderService } from "@/services/orders";
import { discountLimitOf, exceedsDiscountLimit } from "@/lib/discount";
import type { BundleComponentInput, Category, Page, PosService, Product, ProductInput, StockMove } from "@/services/pos";
import type { CashierSales, ProductSalesBreakdown, ProductSalesRow, ReportService } from "@/services/reports";
import { MAX_PRODUCT_IMAGES, productImageMime } from "@/services/upload";
import type { OutletRef } from "@/types";
import { OUTLETS } from "./fixtures";
import { getMockOutlet, mockOutletList, outletRef, requireActiveMockOutlet } from "./outlet-state";
import { checkMockLogin, clearMockLogin } from "./login-attempts";
import { pushMockNotification } from "./notifications";
import { cancelMockPayment, chargeMockPosCpm, mockPaymentStatus, mockSuccessPayments, recordMockPaymentRefund, registerMockPosPayment } from "./payments";
import { mockActor, MOCK_OWNER_USER_ID, setMockActor } from "./session";

/**
 * In-memory POS backend for the demo. Catalog, stock, cashiers, and orders share this state so
 * checkout, refund, and reports stay consistent while the app is open.
 */

const DAY = 24 * 60 * 60 * 1000;
const MAX_QRIS = 10_000_000;
let sequence = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(sequence++).toString(36)}`;
const nowIso = () => new Date().toISOString();
const ago = (days: number, hour = 10) => {
  const date = new Date(Date.now() - days * DAY);
  date.setHours(hour, 15 + days * 3, 0, 0);
  // Data contoh tidak boleh bertanggal di masa depan (mis. dibuka sebelum jam `hour`); selisih menit menjaga urutannya.
  return new Date(Math.min(date.getTime(), Date.now() - (24 - hour) * 60_000)).toISOString();
};

const notFound = (what = "Data") => new ApiError(404, `${what} tidak ditemukan.`, "NOT_FOUND");
const conflict = (code: string, message: string) => new ApiError(409, message, code);
const forbidden = (message: string) => new ApiError(403, message, "FORBIDDEN");
const invalid = (details: FieldError[]) => new ApiError(422, "Data yang dikirim tidak valid.", "VALIDATION_ERROR", details);

function paginate<T>(items: T[], page: number, size = 20): Page<T> {
  return {
    data: items.slice((page - 1) * size, page * size),
    meta: { page, perPage: size, total: items.length, totalPages: Math.ceil(items.length / size) },
  };
}

// ---------------------------------------------------------------- state

let posActive = false;

const primaryOutletId = OUTLETS[0].id;
const categories: (Category & { outletId: string })[] = [
  { id: "cat-kopi", name: "Kopi", outletId: primaryOutletId, createdAt: ago(20) },
  { id: "cat-nonkopi", name: "Non-Kopi", outletId: primaryOutletId, createdAt: ago(20) },
  { id: "cat-makanan", name: "Makanan", outletId: primaryOutletId, createdAt: ago(20) },
];

type MockProduct = Product & { outletId: string; sold?: boolean; stocks: Map<string, number>; bundleParts?: BundleComponentInput[] };
const product = (
  id: string, categoryId: string, name: string, sellPrice: number, costPrice: number | null,
  stock: number | null, minStockThreshold: number | null = null, active = true,
): MockProduct => ({
  id, categoryId, name, sellPrice, costPrice, active, outletId: primaryOutletId, minStockThreshold,
  sku: `KS-${id.slice(2).padStart(3, "0")}`,
  unit: categoryId === "cat-makanan" ? "pcs" : "gelas",
  description: null,
  images: [],
  unlimitedStock: stock === null,
  stocks: new Map(stock === null ? [] : [[OUTLETS[0].id, stock]]),
  createdAt: ago(20),
  updatedAt: ago(2),
});

const products: MockProduct[] = [
  product("p-1", "cat-kopi", "Kopi Susu Gula Aren", 22_000, 9_000, 34, 10),
  product("p-2", "cat-kopi", "Americano", 18_000, 6_000, 50, 10),
  product("p-3", "cat-kopi", "Cappuccino", 25_000, 10_000, 4, 5),
  product("p-4", "cat-nonkopi", "Matcha Latte", 27_000, 12_000, 0, 5),
  product("p-5", "cat-nonkopi", "Teh Lemon", 15_000, null, 40),
  product("p-6", "cat-makanan", "Croissant", 20_000, 8_000, 12, 4),
  product("p-7", "cat-makanan", "Roti Bakar Cokelat", 18_000, 7_000, 8, 3),
  product("p-8", "cat-kopi", "Tambahan Shot Espresso", 5_000, 2_000, null),
  product("p-9", "cat-kopi", "Es Kopi Pandan", 24_000, 9_500, 15, 5, false),
  {
    ...product("p-10", "cat-makanan", "Kopi Susu dan Roti Bakar", 35_000, null, 0),
    productType: "BUNDLE",
    bundleParts: [{ productId: "p-1", quantity: 1 }, { productId: "p-7", quantity: 1 }],
  },
];

const history = new Map<string, StockMove[]>();
const reservations = new Map<string, { outletId: string; lines: CartLine[] }>();

type MockCashier = Cashier & { password: string; mustChangePassword: boolean; logins: LoginRecord[] };
const cashierList: MockCashier[] = [
  {
    id: "csh-andi",
    name: "Andi Pratama",
    username: "k7q2.andi",
    outlet: OUTLETS[0],
    active: true,
    password: "Kasir123!",
    mustChangePassword: false,
    lastLoginAt: ago(1, 8),
    createdAt: ago(15),
    logins: [1, 2, 3].map((days) => ({ at: ago(days, 8), device: "Android · Samsung A15", ip: "10.0.0.12" })),
  },
];
const usedUsernames = new Set(cashierList.map((item) => item.username));

const orderList: Order[] = [];
const ownerName = () => "Rina Lestari";

function seedOrders() {
  const rows: [number, number, "CASH" | "QRIS", string | null, [string, number][]][] = [
    [0, 9, "CASH", "csh-andi", [["p-1", 2], ["p-6", 1]]],
    [0, 11, "QRIS", "csh-andi", [["p-2", 1]]],
    [1, 10, "QRIS", null, [["p-1", 1], ["p-7", 2]]],
    [2, 14, "CASH", "csh-andi", [["p-5", 3]]],
    [3, 16, "QRIS", "csh-andi", [["p-3", 2], ["p-6", 2]]],
    [5, 9, "CASH", null, [["p-2", 2]]],
    [9, 13, "CASH", "csh-andi", [["p-1", 1], ["p-5", 1]]],
  ];
  for (const [days, hour, method, cashierId, lines] of rows) {
    const createdAt = ago(days, hour);
    const items = lines.map(([id, quantity]) => itemFor(products.find((p) => p.id === id)!, quantity));
    const gross = items.reduce((sum, item) => sum + item.total, 0);
    const order: Order = {
      id: uid("ord"),
      orderNumber: orderNumber(createdAt),
      cashierId,
      outlet: cashierId ? OUTLETS[0] : OUTLETS[1],
      outletAddress: cashierId ? OUTLETS[0].address : OUTLETS[1].address,
      cashierName: cashierId ? cashierList.find((c) => c.id === cashierId)?.name : ownerName(),
      status: "PAID",
      method,
      grossTotal: gross,
      discount: 0,
      netTotal: gross,
      cashReceived: method === "CASH" ? Math.ceil(gross / 50_000) * 50_000 : null,
      change: method === "CASH" ? Math.ceil(gross / 50_000) * 50_000 - gross : null,
      items,
      note: null,
      payment: method === "QRIS" ? { paymentId: null, status: "SUCCESS" } : undefined,
      createdAt,
      completedAt: createdAt,
    };
    orderList.push(order);
    for (const [id] of lines) products.find((p) => p.id === id)!.sold = true;
  }
}

// ---------------------------------------------------------------- helpers

function orderNumber(createdAt: string) {
  const day = wibDay(new Date(createdAt));
  const count = orderList.filter((order) => wibDay(new Date(order.createdAt)) === day).length + 1;
  return `TRX-${day.replaceAll("-", "")}-${String(count).padStart(4, "0")}`;
}

function itemFor(p: MockProduct, quantity: number): OrderItem {
  const line = { productId: p.id, name: p.name, sellPrice: p.sellPrice, costPrice: p.costPrice, quantity, unit: p.unit, total: p.sellPrice * quantity };
  if (!p.bundleParts) return line;
  const components = p.bundleParts.map((part) => itemFor(findProduct(part.productId), part.quantity * quantity));
  const weights = components.map((component) => BigInt(component.total));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0n);
  const maxWeight = weights.reduce((largest, weight, index) => weight > weights[largest] ? index : largest, 0);
  const allocated = weights.map((weight) => Number(BigInt(line.total) * weight / totalWeight));
  allocated[maxWeight] += line.total - allocated.reduce((sum, portion) => sum + portion, 0);
  const snapshot = components.map((component, index) => ({ ...component, total: allocated[index] }));
  return { ...line, productType: "BUNDLE", costPrice: null, components: snapshot };
}

function stockLines(items: CartLine[]) {
  const quantities = new Map<string, { quantity: number; bundles: Map<string, number> }>();
  for (const item of items) {
    const product = findProduct(item.productId);
    const parts = product.bundleParts ?? [{ productId: item.productId, quantity: 1 }];
    for (const part of parts) {
      const line = quantities.get(part.productId) ?? { quantity: 0, bundles: new Map<string, number>() };
      const quantity = part.quantity * item.quantity;
      line.quantity += quantity;
      if (product.bundleParts) line.bundles.set(product.name, (line.bundles.get(product.name) ?? 0) + quantity);
      quantities.set(part.productId, line);
    }
  }
  return Array.from(quantities, ([productId, { quantity, bundles }]) => ({
    productId, quantity, note: bundles.size
      ? `Termasuk via paket: ${Array.from(bundles, ([name, count]) => `${name} ×${count}`).join(", ")}`.slice(0, 500)
      : undefined,
  }));
}

const snapshotStock = (items: OrderItem[]) => items.flatMap((item) => item.components ?? [item]);

function requirePos() {
  if (!posActive) throw forbidden("Modul POS belum aktif.");
  const actor = mockActor();
  if (actor.role === "CASHIER") {
    const cashier = cashierList.find((item) => item.id === actor.id);
    if (!cashier?.active || cashier.outlet?.id !== actor.outletId) {
      throw new ApiError(401, "Sesi kasir berakhir. Silakan masuk kembali.", "UNAUTHENTICATED");
    }
    if (getMockOutlet(actor.outletId).status === "INACTIVE") {
      throw new ApiError(403, "Outlet tidak aktif.", "OUTLET_INACTIVE");
    }
  }
}

function requireOwner() {
  if (mockActor().role !== "OWNER") throw forbidden("Hanya pemilik usaha yang dapat melakukan ini.");
}

function findProduct(id: string) {
  const found = products.find((item) => item.id === id);
  if (!found || (mockActor().role === "CASHIER" && found.outletId !== stockOutlet().id)) throw notFound("Produk");
  return found;
}

function stockOutlet(outletId?: string) {
  const actor = mockActor();
  return getMockOutlet(actor.role === "CASHIER" ? actor.outletId : outletId);
}

const stockAt = (p: MockProduct, outletId: string) => p.stocks.get(outletId) ?? 0;
const isLow = (p: MockProduct, stock: number) =>
  !p.unlimitedStock && p.minStockThreshold != null && stock <= p.minStockThreshold;

function available(p: MockProduct, outletId: string): number {
  if (p.bundleParts) {
    return Math.min(...p.bundleParts.map((part) => {
      const component = findProduct(part.productId);
      return component.active ? Math.floor(available(component, outletId) / part.quantity) : 0;
    }));
  }
  if (p.unlimitedStock) return Number.POSITIVE_INFINITY;
  let reserved = 0;
  for (const reservation of reservations.values()) {
    if (reservation.outletId !== outletId) continue;
    for (const line of reservation.lines) if (line.productId === p.id) reserved += line.quantity;
  }
  return stockAt(p, outletId) - reserved;
}

function moveStock(
  p: MockProduct, outlet: OutletRef, type: StockMove["type"], delta: number,
  note?: string | null, orderId?: string | null,
) {
  if (p.unlimitedStock) return;
  const before = stockAt(p, outlet.id);
  const after = before + delta;
  p.stocks.set(outlet.id, after);
  p.updatedAt = nowIso();
  const list = history.get(p.id) ?? [];
  list.unshift({
    id: uid("mv"), type, quantity: delta, stockBefore: before, stockAfter: after,
    actor: mockActor().id ?? MOCK_OWNER_USER_ID, actorName: mockActor().name, note: note ?? null, orderId: orderId ?? null,
    outlet: outletRef(outlet), createdAt: nowIso(),
  });
  history.set(p.id, list);
  if (!isLow(p, before) && isLow(p, after)) {
    pushMockNotification({
      type: "LOW_STOCK",
      title: "Stok menipis",
      body: `${p.name} di ${outlet.name} tersisa ${after} ${p.unit ?? ""}`.trim() + ".",
      link: `/pos/products/${p.id}?outletId=${outlet.id}`,
    });
  }
}

/** Mirror the payment status into a pending QRIS order (callback / expiry). */
function sync(order: Order) {
  if (order.status !== "PENDING" || !order.payment?.paymentId) return order;
  const status = mockPaymentStatus(order.payment.paymentId);
  order.payment.status = status;
  if (status === "SUCCESS") {
    order.status = "PAID";
    order.completedAt = nowIso();
    const reservation = reservations.get(order.id);
    reservations.delete(order.id);
    if (reservation) {
      for (const item of reservation.lines) {
        moveStock(findProduct(item.productId), getMockOutlet(reservation.outletId), "SALE", -item.quantity, item.note, order.id);
      }
    }
  } else if (status === "EXPIRED" || status === "CANCELLED") {
    order.status = status;
    reservations.delete(order.id);
  }
  return order;
}

const syncAll = () => orderList.forEach(sync);

function visibleOrder(id: string) {
  requirePos();
  const order = orderList.find((item) => item.id === id);
  const actor = mockActor();
  if (!order || (actor.role === "CASHIER" && order.cashierId !== actor.id)) throw notFound("Order");
  return sync(order);
}

const copy = (order: Order): Order => JSON.parse(JSON.stringify(order));

function validateLines(items: CartLine[], outletId: string) {
  syncAll();
  const quantities = new Map<string, number>();
  for (const line of items) quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);
  const lines = items.map((line) => {
    const p = products.find((item) => item.id === line.productId);
    if (!p || p.outletId !== outletId) return { productId: line.productId, requested: line.quantity, available: 0, ok: false, reason: "Produk sudah dihapus.", code: "NOT_FOUND" };
    const left = available(p, outletId);
    const insufficient = left < (quantities.get(line.productId) ?? line.quantity);
    const inactive = !p.active || p.bundleParts?.some((part) => !findProduct(part.productId).active);
    const reason = !p.active ? "Produk sedang nonaktif." : inactive ? "Komponen paket sedang nonaktif." : insufficient ? (left > 0 ? `Stok tersisa ${left}.` : "Stok habis.") : null;
    const code = inactive ? "PRODUCT_INACTIVE" : insufficient ? "INSUFFICIENT_STOCK" : undefined;
    return {
      productId: p.id, productType: p.productType, name: p.name, sellPrice: p.sellPrice, requested: line.quantity,
      available: Number.isFinite(left) ? Math.max(0, left) : undefined, ok: !reason, reason, code,
    };
  });
  return { valid: lines.length > 0 && lines.every((line) => line.ok), lines };
}

function prepareCheckout(items: CartLine[], discount?: Discount, outletId?: string) {
  requirePos();
  if (!items.length || items.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)) {
    throw invalid([{ field: "items", code: "INVALID", message: "Keranjang kosong atau jumlah tidak valid." }]);
  }
  const outlet = checkoutOutlet(outletId);
  const result = validateLines(items, outlet.id);
  const unavailable = result.lines.find((line) => !line.ok);
  if (unavailable) {
    throw new ApiError(422, `${unavailable.name ?? "Produk"}: ${unavailable.reason}`, unavailable.code);
  }
  const tracked = stockLines(items).filter((line) => !findProduct(line.productId).unlimitedStock);
  for (const line of tracked) {
    const component = findProduct(line.productId);
    if (line.quantity > available(component, outlet.id)) throw new ApiError(422, `Stok produk "${component.name}" tidak mencukupi untuk pesanan ini.`, "INSUFFICIENT_STOCK");
  }
  const lines = items.map((line) => ({ ...itemFor(findProduct(line.productId), line.quantity), note: line.note?.trim() || null }));
  const gross = lines.reduce((sum, line) => sum + line.total, 0);
  let cut = 0;
  if (discount && discount.value > 0) {
    cut = discount.type === "PERCENT" ? Math.round((gross * Math.min(discount.value, 100)) / 100) : discount.value;
    if (cut > gross) throw invalid([{ field: "discount", code: "TOO_LARGE", message: "Diskon tidak boleh melebihi total." }]);
  }
  const actor = mockActor();
  const limit = discountLimitOf({ role: actor.role, maxDiscountPercent: cashierList.find((item) => item.id === actor.id)?.maxDiscountPercent });
  if (exceedsDiscountLimit(gross, discount, limit)) {
    throw invalid([{ field: "discount", code: "DISCOUNT_LIMIT_EXCEEDED", message: `Diskon melebihi batas kasir (${limit}%).` }]);
  }
  const createdAt = nowIso();
  return {
    tracked,
    base: {
      id: uid("ord"),
      orderNumber: orderNumber(createdAt),
      cashierId: actor.role === "CASHIER" ? actor.id : null,
      cashierName: actor.name,
      outlet: outletRef(outlet),
      outletAddress: outlet.address,
      grossTotal: gross,
      discount: cut,
      netTotal: gross - cut,
      items: lines,
      createdAt,
    },
  };
}

// ---------------------------------------------------------------- services

export const mockPosActive = () => posActive;

export const mockPos: PosService = {
  status: async () => ({ posActive }),
  async activate() {
    requireOwner();
    posActive = true;
    return { posActive };
  },
  async deactivate() {
    requireOwner();
    syncAll();
    if (orderList.some((order) => order.status === "PENDING")) {
      throw conflict("PENDING_ORDERS", "Masih ada order QRIS yang menunggu pembayaran. Selesaikan atau batalkan dulu.");
    }
    posActive = false;
    for (const cashier of cashierList) cashier.active = false;
    return { posActive };
  },
  async categories(outletId) {
    requirePos();
    const outlet = stockOutlet(outletId);
    return categories.filter((item) => item.outletId === outlet.id)
      .map((item) => ({ ...item, productCount: products.filter((p) => p.categoryId === item.id).length }))
      .sort((a, b) => a.name.localeCompare(b.name, "id"));
  },
  async createCategory(name, outletId) {
    requirePos();
    requireOwner();
    const outlet = stockOutlet(outletId);
    const clean = checkCategoryName(name, outlet.id);
    const item = { id: uid("cat"), name: clean, outletId: outlet.id, createdAt: nowIso() };
    categories.push(item);
    return { ...item, productCount: 0 };
  },
  async renameCategory(id, name) {
    requirePos();
    requireOwner();
    const item = categories.find((entry) => entry.id === id);
    if (!item) throw notFound("Kategori");
    item.name = checkCategoryName(name, item.outletId, id);
    return { ...item, productCount: products.filter((p) => p.categoryId === id).length };
  },
  async deleteCategory(id) {
    requirePos();
    requireOwner();
    const index = categories.findIndex((entry) => entry.id === id);
    if (index < 0) throw notFound("Kategori");
    if (products.some((p) => p.categoryId === id)) {
      throw conflict("CATEGORY_NOT_EMPTY", "Kategori masih berisi produk. Pindahkan atau hapus produknya dulu.");
    }
    categories.splice(index, 1);
  },
  async copyCatalog(sourceOutletId, targetOutletId) {
    requirePos();
    requireOwner();
    const source = getMockOutlet(sourceOutletId);
    const target = getMockOutlet(targetOutletId);
    if (source.id === target.id) {
      throw invalid([{ field: "targetOutletId", code: "INVALID", message: "Pilih outlet tujuan yang berbeda." }]);
    }

    syncAll();
    const sourceProducts = products.filter((item) => item.outletId === source.id && item.active);
    // Seperti backend: tujuan dikosongkan lebih dulu, jadi sumber kosong ditolak sebelum ada yang berubah.
    if (!sourceProducts.some((item) => !item.bundleParts)) {
      const message = "Outlet sumber tidak punya produk aktif untuk disalin.";
      throw new ApiError(422, message, "VALIDATION_ERROR", [{ field: "sourceOutletId", code: "INVALID_VALUE", message }]);
    }
    const sourceCategories = categories.filter((item) => item.outletId === source.id);
    const referenced = new Set(orderList.flatMap((order) => [...order.items, ...snapshotStock(order.items)].map((line) => line.productId)));
    const retained = products.filter((item) => item.outletId === target.id && (item.sold || referenced.has(item.id)));
    for (const item of retained) item.bundleParts?.forEach(({ productId }) => referenced.add(productId));
    const categoryIds = new Map<string, string>();
    let categoriesCopied = 0;
    for (const category of sourceCategories) {
      let destination = categories.find((item) =>
        item.outletId === target.id && item.name.toLowerCase() === category.name.toLowerCase());
      if (!destination) {
        destination = { id: uid("cat"), outletId: target.id, name: category.name, createdAt: nowIso() };
        categories.push(destination);
        categoriesCopied += 1;
      }
      categoryIds.set(category.id, destination.id);
    }

    for (const item of products.filter((product) => product.outletId === target.id)) {
      if (item.sold || referenced.has(item.id)) {
        item.active = false;
        item.updatedAt = nowIso();
      } else {
        products.splice(products.indexOf(item), 1);
        history.delete(item.id);
      }
    }
    const copied = new Map<string, string>();
    const bundles = sourceProducts.filter((item) => item.bundleParts);
    const copyProduct = (item: MockProduct, bundleParts?: BundleComponentInput[]) => {
      const categoryId = categoryIds.get(item.categoryId);
      if (!categoryId) return;
      const id = uid("p");
      products.push({
        ...item, id, categoryId, outletId: target.id, images: [], stocks: new Map(), bundleParts,
        sold: false, createdAt: nowIso(), updatedAt: nowIso(),
      });
      copied.set(item.id, id);
    };
    for (const item of sourceProducts) if (!item.bundleParts) copyProduct(item);
    const productsCopied = copied.size;
    let bundlesCopied = 0;
    for (const item of bundles) {
      const parts = item.bundleParts!.flatMap(({ productId, quantity }) => {
        const id = copied.get(productId);
        return id ? [{ productId: id, quantity }] : [];
      });
      if (parts.length === item.bundleParts!.length) {
        copyProduct(item, parts);
        if (copied.has(item.id)) bundlesCopied += 1;
      }
    }
    return { targetOutletId: target.id, categoriesCopied, productsCopied, bundlesCopied, bundlesSkipped: bundles.length - bundlesCopied };
  },
  async products({ search, categoryId, active, outletId, productType, page, size = 20 }) {
    requirePos();
    syncAll();
    const outlet = stockOutlet(outletId);
    const term = search?.trim().toLowerCase();
    const list = products
      .filter((p) => p.outletId === outlet.id && (!term || p.name.toLowerCase().includes(term) || p.sku?.toLowerCase().includes(term))
        && (!categoryId || p.categoryId === categoryId) && (active === undefined || p.active === active)
        && (!productType || (p.productType ?? "SINGLE") === productType))
      .sort((a, b) => a.name.localeCompare(b.name, "id"))
      .map((item) => publicProduct(item, outlet));
    return paginate(list, page, size);
  },
  product: async (id) => {
    requirePos();
    syncAll();
    const item = findProduct(id);
    return publicProduct(item, getMockOutlet(item.outletId), true);
  },
  async createProduct(input) {
    requirePos();
    requireOwner();
    if (input.outletIds && (input.outletIds.length < 1 || input.outletIds.length > MAX_PRODUCT_OUTLETS)) {
      throw invalid([{ field: "outletIds", code: "INVALID", message: `Pilih 1–${MAX_PRODUCT_OUTLETS} outlet.` }]);
    }
    const targets = input.outletIds ? [...new Set(input.outletIds)].map(stockOutlet) : [stockOutlet(input.outletId)];
    const initial = input.initialStock ?? 0;
    if (!Number.isSafeInteger(initial) || initial < 0) {
      throw invalid([{ field: "initialStock", code: "INVALID", message: "Stok awal harus bilangan bulat nonnegatif." }]);
    }
    const sourceCategory = categories.find((category) => category.id === input.categoryId);
    if (!sourceCategory) throw notFound("Kategori");
    const bundle = input.productType === "BUNDLE";
    const parts = validateBundleParts(input, bundle, targets[0].id);
    if (bundle && sourceCategory.outletId !== targets[0].id) throw notFound("Kategori");
    if (bundle && input.outletIds) throw invalid([{ field: "outletIds", code: "NOT_ALLOWED", message: "Paket hanya dibuat di satu outlet." }]);
    const clean = checkProduct(input, sourceCategory.outletId, undefined, false);
    for (const outlet of targets) checkProductUniqueness(clean.name, clean.sku, outlet.id);

    const created = targets.map((outlet) => {
      const name = sourceCategory.name;
      let category = categories.find((item) => item.outletId === outlet.id && item.name.toLowerCase() === name.toLowerCase());
      if (!category) {
        category = { id: uid("cat"), outletId: outlet.id, name, createdAt: nowIso() };
        categories.push(category);
      }
      const item: MockProduct = {
        ...clean,
        categoryId: category.id,
        id: uid("p"),
        outletId: outlet.id,
        sku: clean.sku || `KS-${(products.length + 1).toString().padStart(3, "0")}`,
        images: [],
        active: true,
        productType: input.productType,
        bundleParts: parts,
        unlimitedStock: !!input.unlimitedStock,
        stocks: new Map(),
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      products.push(item);
      if (initial) moveStock(item, outlet, "IN", initial, "Stok awal");
      return item;
    });
    return publicProduct(created[0], targets[0]);
  },
  async updateProduct(id, input) {
    requirePos();
    requireOwner();
    syncAll();
    const item = findProduct(id);
    const parts = validateBundleParts(input, !!item.bundleParts, item.outletId, item.bundleParts);
    const clean = checkProduct(input, item.outletId, id, item.active);
    const unlimitedStock = input.unlimitedStock ?? item.unlimitedStock;
    if (unlimitedStock && !item.unlimitedStock) {
      item.stocks.clear();
      for (const reservation of reservations.values()) {
        reservation.lines = reservation.lines.filter((line) => line.productId !== id);
      }
    }
    Object.assign(item, clean, { bundleParts: parts, sku: clean.sku || item.sku, unlimitedStock, updatedAt: nowIso() });
    return publicProduct(item, getMockOutlet(item.outletId), true);
  },
  async deleteProduct(id) {
    requirePos();
    requireOwner();
    const item = findProduct(id);
    if (products.some((product) => product.bundleParts?.some((part) => part.productId === id))) {
      throw conflict("PRODUCT_USED_IN_BUNDLE", "Produk dipakai dalam paket.");
    }
    if (item.sold || orderList.some((order) => order.status === "PENDING" && order.items.some((line) => line.productId === id))) throw conflict("PRODUCT_HAS_SALES", "Produk sudah pernah terjual. Nonaktifkan saja agar riwayat tetap ada.");
    products.splice(products.indexOf(item), 1);
  },
  async setProductStatus(id, active) {
    requirePos();
    requireOwner();
    const item = findProduct(id);
    if (!active && products.some((product) => product.active && product.bundleParts?.some((part) => part.productId === id))) {
      throw conflict("PRODUCT_USED_IN_BUNDLE", "Produk dipakai dalam paket aktif.");
    }
    if (active && item.bundleParts?.some((part) => !findProduct(part.productId).active)) {
      throw conflict("PRODUCT_INACTIVE", "Aktifkan komponen sebelum mengaktifkan paket.");
    }
    if (active) checkProductUniqueness(item.name, item.sku, item.outletId, id);
    item.active = active;
    item.updatedAt = nowIso();
    return publicProduct(item, getMockOutlet(item.outletId));
  },
  async uploadImage(id, photo) {
    requirePos();
    const item = findProduct(id);
    requireOwner();
    productImageMime(photo);
    const images = item.images ?? [];
    if (images.length >= MAX_PRODUCT_IMAGES) throw conflict("PRODUCT_IMAGE_LIMIT", "Maksimal 3 foto per produk.");
    const image = { id: uid("img"), url: photo.uri, position: images.length + 1 };
    item.images = [...images, image];
    return image;
  },
  async deleteImage(id, imageId) {
    requirePos();
    requireOwner();
    const item = findProduct(id);
    if (!item.images?.some((image) => image.id === imageId)) throw notFound("Foto");
    item.images = item.images.filter((image) => image.id !== imageId).map((image, index) => ({ ...image, position: index + 1 }));
  },
  async changeStock(id, { type, quantity, note }) {
    requirePos();
    if (type !== "IN") requireOwner();
    syncAll();
    const item = findProduct(id);
    const outlet = getMockOutlet(item.outletId);
    if (item.bundleParts) throw conflict("CONFLICT", "Stok paket mengikuti komponen.");
    if (item.unlimitedStock) throw conflict("UNLIMITED_STOCK", "Produk ini memakai opsi tanpa stok.");
    const details: FieldError[] = [];
    if (!Number.isInteger(quantity) || quantity === 0 || (type === "IN" && quantity < 0)) {
      details.push({ field: "quantity", code: "INVALID", message: "Jumlah harus bilangan bulat dan tidak nol." });
    }
    if (type === "ADJUSTMENT" && !note?.trim()) details.push({ field: "note", code: "REQUIRED", message: "Catatan koreksi wajib diisi." });
    if (details.length) throw invalid(details);
    if (available(item, outlet.id) + quantity < 0) {
      throw conflict("INSUFFICIENT_STOCK", "Stok tidak cukup untuk koreksi. Periksa stok dan pesanan QRIS yang masih menunggu.");
    }
    moveStock(item, outlet, type, quantity, note?.trim() || null);
    return publicProduct(item, outlet, true);
  },
  async stockHistory(id, page, outletId) {
    requirePos();
    syncAll();
    findProduct(id);
    const scope = outletId || mockActor().role === "CASHIER" ? stockOutlet(outletId).id : undefined;
    const moves = history.get(id) ?? [];
    return paginate(scope ? moves.filter((move) => move.outlet?.id === scope) : moves, page);
  },
  async lowStock(outletId) {
    requirePos();
    syncAll();
    const scope = outletId || mockActor().role === "CASHIER"
      ? [stockOutlet(outletId)]
      : mockOutletList().filter((outlet) => outlet.status === "ACTIVE");
    return scope.flatMap((outlet) => products.flatMap((p) => {
      const stockCurrent = stockAt(p, outlet.id);
      return p.outletId === outlet.id && p.active && !p.bundleParts && isLow(p, stockCurrent)
        ? [{ productId: p.id, name: p.name, stockCurrent, minStockThreshold: p.minStockThreshold ?? undefined, outlet: outletRef(outlet) }]
        : [];
    }));
  },
};

function validateBundleParts(input: ProductInput, bundle: boolean, outletId: string, existing?: BundleComponentInput[]) {
  if (!bundle) {
    if (input.components) throw invalid([{ field: "components", code: "NOT_ALLOWED", message: "Isi paket hanya untuk produk paket." }]);
    return undefined;
  }
  const fields = (["unlimitedStock", "initialStock", "minStockThreshold", "costPrice"] as const).filter((field) => input[field] !== undefined);
  if (fields.length) throw invalid(fields.map((field) => ({ field, code: "NOT_ALLOWED", message: "Stok dan harga modal mengikuti komponen." })));
  if (!input.components && existing) return existing;
  const parts = input.components ?? [];
  if (parts.length < 2 || parts.length > 20) throw invalid([{ field: "components", code: "INVALID", message: "Pilih 2–20 produk satuan." }]);
  const seen = new Set<string>();
  parts.forEach((part, index) => {
    const product = products.find((item) => item.id === part.productId);
    if (!product?.active || product.outletId !== outletId || product.bundleParts || seen.has(part.productId)) {
      throw invalid([{ field: `components.${index}.productId`, code: "INVALID", message: "Pilih produk satuan aktif yang berbeda dari outlet ini." }]);
    }
    if (!Number.isInteger(part.quantity) || part.quantity < 1 || part.quantity > 999) {
      throw invalid([{ field: `components.${index}.quantity`, code: "INVALID", message: "Jumlah harus 1–999." }]);
    }
    seen.add(part.productId);
  });
  return parts.map((part) => ({ ...part }));
}

function publicProduct(p: MockProduct, outlet: OutletRef, detail = false): Product {
  const { sold: _sold, stocks: _stocks, bundleParts, ...rest } = p;
  const components = bundleParts?.map((part) => {
    const component = findProduct(part.productId);
    const { name, sku, unit, sellPrice, costPrice, active, unlimitedStock } = component;
    const stockCurrent = unlimitedStock ? 0 : Math.max(0, available(component, outlet.id));
    return { ...part, name, sku, unit, sellPrice, costPrice: costPrice ?? null, active, unlimitedStock, stockCurrent };
  }).sort((a, b) => a.name.localeCompare(b.name, "id"));
  const unlimitedStock = components ? components.every((item) => item.unlimitedStock) : p.unlimitedStock;
  const current = components
    ? unlimitedStock ? 0 : Math.min(...components.filter((item) => !item.unlimitedStock)
      .map((item) => Math.floor(item.stockCurrent / item.quantity)))
    : stockAt(p, outlet.id);
  const result: Product = {
    ...rest, images: [...(p.images ?? [])], stockCurrent: current, stockOutletId: outlet.id, unlimitedStock,
    ...(components ? {
      components: detail ? components : null,
      costPrice: components.some((item) => item.costPrice == null) ? null : components.reduce((sum, item) => sum + (item.costPrice ?? 0) * item.quantity, 0),
    } : {}),
  };
  if (mockActor().role === "OWNER") {
    result.stockTotal = current;
    if (detail) {
      const entry = getMockOutlet(outlet.id);
      result.outletStocks = [{ outlet: { ...outletRef(entry), status: entry.status }, stockCurrent: current, low: !components && isLow(p, current) }];
    }
  }
  return result;
}

function checkCategoryName(name: string, outletId: string, id?: string) {
  const clean = name.trim();
  if (!clean || clean.length > 50) throw invalid([{ field: "name", code: "INVALID", message: "Nama kategori 1–50 karakter." }]);
  if (categories.some((item) => item.outletId === outletId && item.id !== id && item.name.toLowerCase() === clean.toLowerCase())) {
    throw conflict("CATEGORY_NAME_TAKEN", "Nama kategori sudah dipakai.");
  }
  return clean;
}

function checkProductUniqueness(name: string, sku: string | null | undefined, outletId: string, id?: string) {
  const activeProducts = products.filter((item) => item.outletId === outletId && item.active && item.id !== id);
  if (activeProducts.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
    throw conflict("PRODUCT_NAME_TAKEN", "Nama produk sudah dipakai.");
  }
  if (sku && activeProducts.some((item) => item.sku?.toLowerCase() === sku.toLowerCase())) {
    throw conflict("SKU_TAKEN", "SKU sudah dipakai produk lain.");
  }
}

function checkProduct(input: ProductInput, outletId: string, id?: string, active = true) {
  const details: FieldError[] = [];
  const name = input.name.trim();
  if (!name) details.push({ field: "name", code: "REQUIRED", message: "Nama produk wajib diisi." });
  if (!categories.some((item) => item.id === input.categoryId && item.outletId === outletId)) {
    details.push({ field: "categoryId", code: "REQUIRED", message: "Pilih kategori." });
  }
  if (!Number.isInteger(input.sellPrice) || input.sellPrice < 1) {
    details.push({ field: "sellPrice", code: "MIN", message: "Harga jual minimal Rp1." });
  }
  if (input.costPrice != null && (!Number.isInteger(input.costPrice) || input.costPrice < 0)) {
    details.push({ field: "costPrice", code: "MIN", message: "Harga modal tidak boleh negatif." });
  }
  if (!input.unit.trim()) details.push({ field: "unit", code: "REQUIRED", message: "Satuan wajib diisi." });
  if (details.length) throw invalid(details);
  const sku = input.sku?.trim();
  if (active) checkProductUniqueness(name, sku, outletId, id);
  return {
    categoryId: input.categoryId,
    name,
    sku: sku || undefined,
    sellPrice: input.sellPrice,
    costPrice: input.costPrice ?? null,
    unit: input.unit.trim(),
    description: input.description?.trim() || null,
    minStockThreshold: input.minStockThreshold ?? null,
  };
}

// ---------------------------------------------------------------- cashiers

const publicCashier = ({ password: _p, mustChangePassword: _m, logins: _l, ...rest }: MockCashier): Cashier => {
  const outlet = rest.outlet ? getMockOutlet(rest.outlet.id) : null;
  return { ...rest, outlet: outlet ? { ...outletRef(outlet), status: outlet.status } : null };
};
export const mockCashiersAt = (id: string) => cashierList.filter((cashier) => cashier.outlet?.id === id)
  .map(({ id, name, username, active }) => ({ id, name, username, active }));

function checkoutOutlet(outletId?: string) {
  const actor = mockActor();
  return requireActiveMockOutlet(actor.role === "CASHIER" ? actor.outletId : outletId);
}
const findCashier = (id: string) => {
  const found = cashierList.find((item) => item.id === id);
  if (!found) throw notFound("Kasir");
  return found;
};
const initialPassword = () => `Kasir${Math.floor(1000 + Math.random() * 9000)}!`;

export const mockCashiers: CashierService = {
  async list(outletId) {
    requirePos();
    requireOwner();
    return cashierList.filter((item) => !outletId || item.outlet?.id === outletId).map(publicCashier);
  },
  async detail(id) {
    requirePos();
    requireOwner();
    return publicCashier(findCashier(id));
  },
  async create(name, outletId) {
    requirePos();
    requireOwner();
    const outlet = requireActiveMockOutlet(outletId);
    const clean = name.trim();
    if (!clean || clean.length > 50) throw invalid([{ field: "name", code: "INVALID", message: "Nama kasir 1–50 karakter." }]);
    const base = `k7q2.${clean.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 15) || "kasir"}`;
    let username = base;
    for (let n = 2; usedUsernames.has(username); n += 1) username = `${base}${n}`;
    usedUsernames.add(username);
    const password = initialPassword();
    const cashier: MockCashier = {
      id: uid("csh"), name: clean, username, active: true, lastLoginAt: null, createdAt: nowIso(),
      outlet: { ...outletRef(outlet), status: outlet.status }, password, mustChangePassword: true, logins: [],
    };
    cashierList.push(cashier);
    return { cashier: publicCashier(cashier), initialPassword: password };
  },
  async rename(id, name) {
    requirePos();
    requireOwner();
    const clean = name.trim();
    if (!clean || clean.length > 50) throw invalid([{ field: "name", code: "INVALID", message: "Nama kasir 1–50 karakter." }]);
    const cashier = findCashier(id);
    cashier.name = clean;
    return publicCashier(cashier);
  },
  async move(id, outletId) {
    requirePos();
    requireOwner();
    const outlet = requireActiveMockOutlet(outletId);
    const cashier = findCashier(id);
    cashier.outlet = { ...outletRef(outlet), status: outlet.status };
    return publicCashier(cashier);
  },
  async setDiscountLimit(id, maxDiscountPercent) {
    requirePos();
    requireOwner();
    if (!Number.isInteger(maxDiscountPercent) || maxDiscountPercent < 0 || maxDiscountPercent > 100) {
      throw invalid([{ field: "maxDiscountPercent", code: "INVALID", message: "Batas diskon 0–100%." }]);
    }
    const cashier = findCashier(id);
    cashier.maxDiscountPercent = maxDiscountPercent;
    return publicCashier(cashier);
  },
  async resetPassword(id) {
    requirePos();
    requireOwner();
    const cashier = findCashier(id);
    clearMockLogin(cashier.username);
    cashier.password = initialPassword();
    cashier.mustChangePassword = true;
    return { initialPassword: cashier.password };
  },
  async setStatus(id, active) {
    requirePos();
    requireOwner();
    const cashier = findCashier(id);
    cashier.active = active;
    return publicCashier(cashier);
  },
  async loginHistory(id, page) {
    requirePos();
    requireOwner();
    return paginate(findCashier(id).logins, page);
  },
};

/** POST /auth/cashier/login for the demo (AUTH-08). */
export function mockCashierLogin(username: string, password: string, outletCode: string) {
  const cashier = cashierList.find((item) => item.username === username.trim().toLowerCase());
  const outlet = cashier?.outlet ? getMockOutlet(cashier.outlet.id) : undefined;
  checkMockLogin(username.trim().toLowerCase(), cashier?.password === password && outlet?.code === outletCode, "Kode outlet, username, atau password salah.");
  if (!cashier || !outlet) throw new ApiError(401, "Kode outlet, username, atau password salah.", "INVALID_CREDENTIALS");
  if (outlet.status !== "ACTIVE") throw new ApiError(403, "Outlet tidak aktif.", "OUTLET_INACTIVE");
  if (!posActive) throw forbidden("Modul POS merchant sedang nonaktif. Hubungi pemilik usaha.");
  if (!cashier.active) throw forbidden("Akun kasir nonaktif. Hubungi pemilik usaha.");
  cashier.lastLoginAt = nowIso();
  cashier.logins.unshift({ at: cashier.lastLoginAt, device: "Perangkat demo", ip: "127.0.0.1" });
  setMockActor({ id: cashier.id, role: "CASHIER", name: cashier.name, outletId: outlet.id });
  return { id: cashier.id, name: cashier.name, username: cashier.username, outletId: outlet.id, outlet: outletRef(outlet), mustChangePassword: cashier.mustChangePassword, maxDiscountPercent: cashier.maxDiscountPercent };
}

/** PATCH /auth/me/password for the demo (AUTH-10/11). */
export function mockChangePassword(oldPassword: string, newPassword: string) {
  const actor = mockActor();
  const cashier = actor.role === "CASHIER" ? cashierList.find((item) => item.id === actor.id) : undefined;
  const current = cashier?.password;
  const details: FieldError[] = [];
  if (!oldPassword || oldPassword !== current) {
    details.push({ field: "oldPassword", code: "INVALID", message: "Password lama salah." });
  }
  if (!passwordRules(newPassword).every((rule) => rule.ok)) {
    details.push({ field: "newPassword", code: "WEAK", message: "Password baru belum memenuhi semua syarat." });
  } else if (newPassword === oldPassword) {
    details.push({ field: "newPassword", code: "SAME", message: "Password baru harus berbeda." });
  }
  if (details.length) throw invalid(details);
  if (cashier) {
    cashier.password = newPassword;
    cashier.mustChangePassword = false;
  }
}

// ---------------------------------------------------------------- orders

export const mockOrders: OrderService = {
  async validate(items, outletId) {
    requirePos();
    return validateLines(items, checkoutOutlet(outletId).id);
  },
  async checkoutCash({ items, cashReceived, discount, orderNote, outletId }) {
    const { base, tracked } = prepareCheckout(items, discount, outletId);
    if (!Number.isInteger(cashReceived) || cashReceived < base.netTotal) {
      throw invalid([{ field: "cashReceived", code: "TOO_SMALL", message: "Uang diterima kurang dari total." }]);
    }
    const order: Order = {
      ...base, status: "PAID", method: "CASH", cashReceived, change: cashReceived - base.netTotal,
      note: orderNote?.trim() || null, completedAt: base.createdAt,
    };
    orderList.unshift(order);
    for (const line of [...base.items, ...snapshotStock(base.items)]) findProduct(line.productId).sold = true;
    for (const line of tracked) moveStock(findProduct(line.productId), base.outlet, "SALE", -line.quantity, line.note, order.id);
    return copy(order);
  },
  async checkoutQris({ items, discount, orderNote, outletId }) {
    const { base, tracked } = prepareCheckout(items, discount, outletId);
    if (base.netTotal < 1) throw conflict("QRIS_MIN_AMOUNT", "Total Rp0 hanya bisa dibayar tunai.");
    if (base.netTotal > MAX_QRIS) throw conflict("QRIS_MAX_AMOUNT", "Maksimal Rp10.000.000 per transaksi QRIS.");
    const payment = registerMockPosPayment(base.id, base.netTotal, base.outlet);
    const order: Order = {
      ...base, status: "PENDING", method: "QRIS", note: orderNote?.trim() || null,
      payment: { ...payment, status: "PENDING" },
    };
    orderList.unshift(order);
    for (const line of [...base.items, ...snapshotStock(base.items)]) findProduct(line.productId).sold = true;
    reservations.set(order.id, { outletId: base.outlet.id, lines: tracked });
    return copy(order);
  },
  async checkoutCpm({ items, discount, orderNote, outletId, qrContent, requestId }) {
    const replay = orderList.find((order) => order.payment?.paymentId === requestId);
    if (replay) return copy(replay);
    const { base, tracked } = prepareCheckout(items, discount, outletId);
    const payment = chargeMockPosCpm(base.id, base.netTotal, base.outlet, qrContent, requestId);
    const paid = payment.status === "SUCCESS";
    const order: Order = {
      ...base, status: paid ? "PAID" : "CANCELLED", method: "QRIS", note: orderNote?.trim() || null,
      completedAt: paid ? base.createdAt : null, payment,
    };
    orderList.unshift(order);
    for (const line of [...base.items, ...snapshotStock(base.items)]) findProduct(line.productId).sold = true;
    if (paid) for (const line of tracked) moveStock(findProduct(line.productId), base.outlet, "SALE", -line.quantity, line.note, order.id);
    return copy(order);
  },
  async list({ page, status, method, cashierId, dateFrom, dateTo, outletId }) {
    requirePos();
    syncAll();
    const actor = mockActor();
    const list = orderList
      .filter((order) => (actor.role === "OWNER" || order.cashierId === actor.id)
        && (!outletId || order.outlet?.id === outletId)
        && (!status || order.status === status) && (!method || order.method === method)
        && (!cashierId || (cashierId === "owner" ? order.cashierId === null : order.cashierId === cashierId))
        && (!dateFrom || wibDay(new Date(order.createdAt)) >= dateFrom)
        && (!dateTo || wibDay(new Date(order.createdAt)) <= dateTo))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(({ id, orderNumber: number, status: s, method: m, netTotal, cashierId: orderCashierId, cashierName, createdAt, outlet }) => ({
        outlet, id, orderNumber: number, status: s, method: m, netTotal, cashierId: orderCashierId, cashierName, createdAt,
      }));
    return paginate(list, page);
  },
  detail: async (id) => copy(visibleOrder(id)),
  receipt: async (id) => copy(visibleOrder(id)),
  async cancel(id) {
    const order = visibleOrder(id);
    const actor = mockActor();
    if (actor.role === "CASHIER" && order.outlet?.id !== actor.outletId) throw forbidden("Hubungi pemilik untuk mengelola order dari outlet lama.");
    if (order.status !== "PENDING") throw conflict("INVALID_TRANSITION", "Order sudah tidak menunggu pembayaran.");
    if (order.payment?.paymentId) cancelMockPayment(order.payment.paymentId);
    order.status = "CANCELLED";
    if (order.payment) order.payment.status = "CANCELLED";
    reservations.delete(order.id);
    return copy(order);
  },
  async reopen(id) {
    const order = visibleOrder(id);
    const actor = mockActor();
    if (actor.role === "CASHIER" && order.outlet?.id !== actor.outletId) throw forbidden("Hubungi pemilik untuk mengelola order dari outlet lama.");
    if (order.status !== "PENDING") throw conflict("INVALID_TRANSITION", "Order sudah tidak menunggu pembayaran.");
    return copy(order);
  },
  async refund(id, reason) {
    requirePos();
    requireOwner();
    const order = visibleOrder(id);
    if (!reason.trim()) throw invalid([{ field: "reason", code: "REQUIRED", message: "Alasan refund wajib diisi." }]);
    if (order.status !== "PAID") throw conflict("INVALID_TRANSITION", "Hanya order lunas yang bisa direfund.");
    const paidDay = Date.parse(`${wibDay(new Date(order.completedAt ?? order.createdAt))}T00:00:00Z`);
    const today = Date.parse(`${wibDay(new Date())}T00:00:00Z`);
    if ((today - paidDay) / DAY > 7) throw conflict("REFUND_WINDOW_EXPIRED", "Refund hanya bisa dalam 7 hari sejak transaksi.");
    order.status = "REFUNDED";
    order.refundedAt = nowIso();
    if (order.payment?.paymentId) recordMockPaymentRefund(order.payment.paymentId, order.refundedAt);
    order.refundReason = reason.trim();
    for (const item of snapshotStock(order.items)) {
      const p = products.find((entry) => entry.id === item.productId);
      if (p) moveStock(p, getMockOutlet(order.outlet?.id), "REFUND", item.quantity, reason.trim(), order.id);
    }
    return copy(order);
  },
};

// ---------------------------------------------------------------- shifts (lihat mocks/shifts.ts)

/** Pemeriksaan akses yang sama dengan order. `write`: outlet harus aktif, dan outlet kasir dari sesinya. */
export function mockShiftContext(outletId?: string, write = false) {
  requirePos();
  return { actor: mockActor(), outlet: write ? outletRef(checkoutOutlet(outletId)) : undefined };
}

/** Penjualan satu kasir (`null` = pemilik) di satu outlet sejak shift dibuka. */
export function mockShiftTotals(outletId: string, cashierId: string | null, openedAt: string) {
  syncAll();
  const since = (iso?: string | null) => !!iso && Date.parse(iso) >= Date.parse(openedAt);
  const own = orderList.filter((order) => order.outlet?.id === outletId && (order.cashierId ?? null) === cashierId);
  const total = (list: Order[]) => ({ count: list.length, amount: list.reduce((sum, order) => sum + order.netTotal, 0) });
  // Order yang kemudian direfund tetap terhitung sebagai penjualan; refund-nya dicatat terpisah.
  const sold = own.filter((order) => (order.status === "PAID" || order.status === "REFUNDED") && since(order.completedAt));
  return {
    cash: total(sold.filter((order) => order.method === "CASH")),
    qris: total(sold.filter((order) => order.method === "QRIS")),
    cashRefund: total(own.filter((order) => order.method === "CASH" && order.status === "REFUNDED" && since(order.refundedAt))),
    pendingCount: own.filter((order) => order.status === "PENDING" && since(order.createdAt)).length,
  };
}

// ---------------------------------------------------------------- reports

const inRange = (iso: string | null | undefined, from: string, to: string) => {
  if (!iso) return false;
  const day = wibDay(new Date(iso));
  return day >= from && day <= to;
};

type OrderRecapRow = Pick<Order, "outlet" | "method"> & {
  date: string; count: number; gross: number; discount: number; net: number; refundCount: number; refundTotal: number;
};

/** Order kasir per tanggal × outlet × metode untuk rekap CSV; order yang direfund dihitung terpisah (ANL-03). */
export function mockOrderRecap(dateFrom: string, dateTo: string, outletId?: string | null) {
  syncAll();
  const rows = new Map<string, OrderRecapRow>();
  for (const order of orderList) {
    if ((order.status !== "PAID" && order.status !== "REFUNDED") || (outletId && order.outlet?.id !== outletId) || !inRange(order.createdAt, dateFrom, dateTo)) continue;
    const date = wibDay(new Date(order.createdAt));
    const key = [date, order.outlet?.code, order.method].join("|");
    const row = rows.get(key) ?? { date, outlet: order.outlet, method: order.method, count: 0, gross: 0, discount: 0, net: 0, refundCount: 0, refundTotal: 0 };
    if (order.status === "REFUNDED") {
      row.refundCount += 1;
      row.refundTotal += order.netTotal;
    } else {
      row.count += 1;
      row.gross += order.grossTotal;
      row.discount += order.discount ?? 0;
      row.net += order.netTotal;
    }
    rows.set(key, row);
  }
  return [...rows.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, row]) => row);
}

export const mockReports: ReportService = {
  async sales(dateFrom, dateTo, outletId) {
    requirePos();
    requireOwner();
    syncAll();
    const sold = orderList.filter((o) => (o.status === "PAID" || o.status === "REFUNDED") && (!outletId || o.outlet?.id === outletId) && inRange(o.completedAt, dateFrom, dateTo));
    const refunded = orderList.filter((o) => o.status === "REFUNDED" && (!outletId || o.outlet?.id === outletId) && inRange(o.refundedAt, dateFrom, dateTo));
    const sum = (list: Order[], pick: (o: Order) => number) => list.reduce((total, o) => total + pick(o), 0);
    const grossSales = sum(sold, (o) => o.grossTotal);
    const discount = sum(sold, (o) => o.discount ?? 0);
    const refundTotal = sum(refunded, (o) => o.netTotal);
    const top = new Map<string, { productId: string; name: string; quantity: number; total: number; bundleQuantity: number }>();
    const productBreakdown = new Map<string, ProductSalesBreakdown>();
    const bundleSales = new Map<string, ProductSalesRow>();
    let profit = 0;
    let hasCost = false;
    for (const order of sold) {
      for (const item of order.items) {
        const rowKey = `${order.outlet?.id}:${item.productId}`;
        if (item.components) {
          const entry = bundleSales.get(rowKey) ?? { productId: item.productId, name: item.name, outlet: order.outlet, quantity: 0, total: 0 };
          entry.quantity += item.quantity;
          entry.total += item.total;
          bundleSales.set(rowKey, entry);
        }
        for (const product of item.components ?? [item]) {
          const { productId, name, quantity, total } = product;
          const entry = top.get(productId) ?? { productId, name, quantity: 0, total: 0, bundleQuantity: 0 };
          const key = `${order.outlet?.id}:${productId}`;
          const row = productBreakdown.get(key) ?? { productId, name, outlet: order.outlet, quantity: 0, total: 0, singleQuantity: 0, bundleQuantity: 0, cost: 0 };
          entry.quantity += quantity;
          entry.total += total;
          row.quantity += quantity;
          row.total += total;
          if (item.components) {
            entry.bundleQuantity += quantity;
            row.bundleQuantity += quantity;
          } else row.singleQuantity += quantity;
          top.set(productId, entry);
          productBreakdown.set(key, row);
          if (product.costPrice == null) row.cost = null;
          else {
            const cost = product.costPrice * quantity;
            if (row.cost != null) row.cost += cost;
            hasCost = true;
            profit += total - cost;
          }
        }
      }
    }
    const external = mockSuccessPayments().filter((p) => p.source !== "POS" && (!outletId || p.outlet?.id === outletId) && inRange(p.completedAt ?? p.createdAt, dateFrom, dateTo));
    const byOutlet = outletId ? null : mockOutletList().map((outlet) => {
      const sales = sold.filter((order) => order.outlet?.id === outlet.id);
      const refunds = refunded.filter((order) => order.outlet?.id === outlet.id);
      return { outlet: outletRef(outlet), netSales: sum(sales, (o) => o.netTotal) - sum(refunds, (o) => o.netTotal), transactionCount: sales.length };
    });
    return {
      outlet: outletId ? outletRef(getMockOutlet(outletId)) : null, byOutlet,
      dateFrom, dateTo, grossSales, discount, refundTotal,
      netSales: grossSales - discount - refundTotal,
      transactionCount: sold.length,
      cashTotal: sum(sold.filter((o) => o.method === "CASH"), (o) => o.netTotal) - sum(refunded.filter((o) => o.method === "CASH"), (o) => o.netTotal),
      qrisTotal: sum(sold.filter((o) => o.method === "QRIS"), (o) => o.netTotal) - sum(refunded.filter((o) => o.method === "QRIS"), (o) => o.netTotal),
      externalQrisTotal: external.reduce((total, p) => total + p.amount, 0),
      topProducts: [...top.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
      bundleSales: [...bundleSales.values()],
      productBreakdown: [...productBreakdown.values()],
      // TODO(BE): konfirmasi apakah laba kotor dikurangi diskon dan refund.
      grossProfit: hasCost ? profit : null,
    };
  },
  async cashiers(dateFrom, dateTo, outletId) {
    requirePos();
    requireOwner();
    syncAll();
    const rows = new Map<string, CashierSales>();
    const row = (outlet: OutletRef | null, id: string | null, name?: string) => {
      const key = `${outlet?.id ?? "unknown"}:${id ?? "owner"}`;
      const entry = rows.get(key) ?? { outlet, cashierId: id, cashierName: name ?? ownerName(), netSales: 0, transactionCount: 0, cashTotal: 0, discountTotal: 0, discountCount: 0 };
      rows.set(key, entry);
      return entry;
    };
    for (const o of orderList) {
      if (outletId && o.outlet?.id !== outletId) continue;
      if ((o.status === "PAID" || o.status === "REFUNDED") && inRange(o.completedAt, dateFrom, dateTo)) {
        const entry = row(o.outlet, o.cashierId ?? null, o.cashierId ? o.cashierName : ownerName());
        entry.netSales! += o.netTotal;
        entry.transactionCount! += 1;
        if (o.discount) {
          entry.discountTotal! += o.discount;
          entry.discountCount! += 1;
        }
        if (o.method === "CASH") entry.cashTotal! += o.netTotal;
      }
      // POS-12: refund tampil di baris OWNER, angka kasir order asal tidak berubah.
      if (o.status === "REFUNDED" && inRange(o.refundedAt, dateFrom, dateTo)) {
        const owner = row(o.outlet, null);
        owner.netSales! -= o.netTotal;
        if (o.method === "CASH") owner.cashTotal! -= o.netTotal;
      }
    }
    return [...rows.values()];
  },
};

seedOrders();
