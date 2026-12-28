import { wibDay } from "@/lib/format";
import { simulateMockPayment } from "@/mocks/payments";
import { MOCK_OWNER, setMockActor } from "@/mocks/session";
import { auth } from "@/services/auth";
import { cashiers } from "@/services/cashiers";
import { ApiError, useMock } from "@/services/http";
import { kasirSummary } from "@/services/kasir-summary";
import { discountAmount, methodLabel, orders, ORDER_PAGE_SIZE, orderStatusLabel, REFUND_WINDOW_DAYS } from "@/services/orders";
import { payments } from "@/services/payments";
import { pos } from "@/services/pos";

/** Checkout, reservasi stok, pembatalan, dan refund pada mock POS (POS-01..POS-12). */
const failure = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { return error as ApiError; }
  throw new Error("promise tidak ditolak");
};
let counter = 0;
const toOwner = () => setMockActor(MOCK_OWNER);
async function product(stock: number | "unlimited", sellPrice = 10_000, extra: { active?: boolean } = {}) {
  const created = await pos.createProduct({
    categoryId: "cat-kopi", name: `Uji ${++counter}`, sellPrice, unit: "gelas",
    initialStock: stock === "unlimited" ? 0 : stock, unlimitedStock: stock === "unlimited",
  });
  if (extra.active === false) await pos.setProductStatus(created.id, false);
  return created;
}
const stockOf = async (id: string) => (await pos.product(id)).stockCurrent;
const moves = async (id: string) => (await pos.stockHistory(id, 1)).data;
const line = (productId: string, quantity = 1, note?: string) => ({ productId, quantity, note });

beforeAll(async () => {
  expect(useMock).toBe(true);
  await pos.activate();
});
afterEach(() => {
  jest.useRealTimers();
  toOwner();
});

it("menjumlahkan stok komponen paket dan produk satuan serta memulihkan stok saat batal dan refund", async () => {
  const coffee = await product(5);
  const bread = await product(5, 15_000);
  const bundle = await pos.createProduct({
    categoryId: "cat-kopi", name: "Paket kopi dan roti uji", sellPrice: 30_000, unit: "paket",
    productType: "BUNDLE", components: [line(coffee.id), line(bread.id, 2)],
  });
  expect(await stockOf(bundle.id)).toBe(2);
  await expect(orders.checkoutCash({ items: [line(bundle.id, 2), line(bread.id, 2)], cashReceived: 100_000 }))
    .rejects.toMatchObject({ code: "INSUFFICIENT_STOCK", message: expect.stringContaining(bread.name) });
  const pending = await orders.checkoutQris({ items: [line(bundle.id, 1, "Di bungkus")] });
  expect(await stockOf(bundle.id)).toBe(1);
  expect((await orders.validate([line(bundle.id, 2)])).valid).toBe(false);
  await orders.cancel(pending.id);
  expect((await orders.validate([line(bundle.id, 2)])).valid).toBe(true);
  const paid = await orders.checkoutCash({ items: [line(bundle.id, 1, "Di bungkus")], cashReceived: 30_000 });
  const snapshot = paid.items[0];
  expect(snapshot.note).toBe("Di bungkus");
  expect(snapshot.components?.map(({ productId, quantity }) => [productId, quantity])).toEqual([[coffee.id, 1], [bread.id, 2]]);
  expect(snapshot.components?.reduce((sum, part) => sum + part.total, 0)).toBe(30_000);
  expect(await stockOf(bread.id)).toBe(3);
  expect((await moves(bread.id))[0].note).toContain(bundle.name);
  await orders.refund(paid.id, "Pesanan batal");
  expect(await stockOf(bread.id)).toBe(5);
});

describe("konstanta dan label", () => {
  it("ukuran halaman, jendela refund, dan label status/metode", () => {
    expect(ORDER_PAGE_SIZE).toBe(20);
    expect(REFUND_WINDOW_DAYS).toBe(7);
    expect(orderStatusLabel).toEqual({ PENDING: "Menunggu pembayaran", PAID: "Lunas", EXPIRED: "Kedaluwarsa", CANCELLED: "Dibatalkan", REFUNDED: "Direfund" });
    expect(methodLabel).toEqual({ CASH: "Tunai", QRIS: "QRIS" });
  });
});

describe("discountAmount", () => {
  it("tanpa diskon atau nilai <= 0 menghasilkan 0", () => {
    expect(discountAmount(50_000)).toBe(0);
    expect(discountAmount(50_000, { type: "NOMINAL", value: 0 })).toBe(0);
    expect(discountAmount(50_000, { type: "PERCENT", value: -5 })).toBe(0);
  });

  it("persen dibulatkan ke rupiah terdekat dan dibatasi 100%", () => {
    expect(discountAmount(10_000, { type: "PERCENT", value: 10 })).toBe(1_000);
    expect(discountAmount(10_001, { type: "PERCENT", value: 15 })).toBe(1_500); // 1500.15
    expect(discountAmount(10_003, { type: "PERCENT", value: 50 })).toBe(5_002); // 5001.5 -> 5002
    expect(discountAmount(20_000, { type: "PERCENT", value: 150 })).toBe(20_000);
  });

  it("nominal tidak pernah melebihi total kotor", () => {
    expect(discountAmount(20_000, { type: "NOMINAL", value: 5_000 })).toBe(5_000);
    expect(discountAmount(20_000, { type: "NOMINAL", value: 25_000 })).toBe(20_000);
  });
});

describe("validasi keranjang", () => {
  it("lolos bila stok cukup; menjumlahkan baris produk yang sama", async () => {
    const item = await product(3);
    await expect(orders.validate([line(item.id, 3)], "o1")).resolves.toMatchObject({ valid: true });
    const result = await orders.validate([line(item.id, 2), line(item.id, 2)], "o1");
    expect(result.valid).toBe(false);
    expect(result.lines[0]).toMatchObject({ ok: false, reason: "Stok tersisa 3.", available: 3 });
  });

  it("stok habis, produk nonaktif, produk tidak ada, dan keranjang kosong tidak valid", async () => {
    const empty = await product(0);
    const inactive = await product(5, 10_000, { active: false });
    const result = await orders.validate([line(empty.id), line(inactive.id), line("tidak-ada")], "o1");
    expect(result.valid).toBe(false);
    expect(result.lines.map((entry) => entry.reason)).toEqual(["Stok habis.", "Produk sedang nonaktif.", "Produk sudah dihapus."]);
    await expect(orders.validate([], "o1")).resolves.toMatchObject({ valid: false });
  });

  it("produk tanpa stok selalu tersedia", async () => {
    const item = await product("unlimited");
    await expect(orders.validate([line(item.id, 9999)], "o1")).resolves.toMatchObject({ valid: true });
  });
});

describe("checkout tunai", () => {
  it("menghitung total, kembalian, mengurangi stok, dan mencatat mutasi SALE", async () => {
    const item = await product(10, 10_000);
    const order = await orders.checkoutCash({ outletId: "o1", items: [line(item.id, 2, "  Tanpa gula ")], cashReceived: 50_000, orderNote: " Dine in " });
    expect(order).toMatchObject({
      status: "PAID", method: "CASH", grossTotal: 20_000, discount: 0, netTotal: 20_000, cashReceived: 50_000, change: 30_000,
      note: "Dine in", cashierId: null, outlet: expect.objectContaining({ id: "o1" }),
    });
    expect(order.items[0]).toMatchObject({ productId: item.id, quantity: 2, sellPrice: 10_000, total: 20_000, note: "Tanpa gula" });
    expect(order.orderNumber).toMatch(new RegExp(`^TRX-${wibDay(new Date()).replaceAll("-", "")}-\\d{4}$`));
    expect(await stockOf(item.id)).toBe(8);
    expect((await moves(item.id))[0]).toMatchObject({ type: "SALE", quantity: -2, stockBefore: 10, stockAfter: 8, orderId: order.id });
  });

  it("uang pas menghasilkan kembalian 0; uang kurang ditolak 422 tanpa mengubah stok", async () => {
    const item = await product(10, 10_000);
    await expect(orders.checkoutCash({ items: [line(item.id, 1)], cashReceived: 10_000 })).resolves.toMatchObject({ change: 0 });
    const error = await failure(orders.checkoutCash({ items: [line(item.id, 1)], cashReceived: 9_999 }));
    expect(error).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "cashReceived", code: "TOO_SMALL" })] });
    expect(await stockOf(item.id)).toBe(9);
  });

  it("uang diterima pecahan ditolak", async () => {
    const item = await product(5);
    expect(await failure(orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000.5 }))).toMatchObject({ status: 422 });
  });

  it("diskon persen: kembalian dihitung dari total setelah diskon", async () => {
    const item = await product(10, 10_000);
    const order = await orders.checkoutCash({ items: [line(item.id, 3)], discount: { type: "PERCENT", value: 10 }, cashReceived: 30_000 });
    expect(order).toMatchObject({ grossTotal: 30_000, discount: 3_000, netTotal: 27_000, change: 3_000 });
  });

  it("diskon nominal; nominal melebihi total ditolak 422 (field discount)", async () => {
    const item = await product(10, 10_000);
    const order = await orders.checkoutCash({ items: [line(item.id, 2)], discount: { type: "NOMINAL", value: 4_500 }, cashReceived: 20_000 });
    expect(order).toMatchObject({ discount: 4_500, netTotal: 15_500, change: 4_500 });
    const error = await failure(orders.checkoutCash({ items: [line(item.id, 1)], discount: { type: "NOMINAL", value: 10_001 }, cashReceived: 20_000 }));
    expect(error).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "discount", code: "TOO_LARGE" })] });
  });

  it("diskon 100% menghasilkan total Rp0 yang masih boleh dibayar tunai", async () => {
    const item = await product(10, 10_000);
    await expect(orders.checkoutCash({ items: [line(item.id, 1)], discount: { type: "PERCENT", value: 100 }, cashReceived: 0 }))
      .resolves.toMatchObject({ netTotal: 0, change: 0, status: "PAID" });
  });

  it("keranjang kosong atau jumlah tidak valid ditolak 422", async () => {
    const item = await product(5);
    expect(await failure(orders.checkoutCash({ items: [], cashReceived: 1000 }))).toMatchObject({ status: 422 });
    for (const quantity of [0, -1, 1.5]) {
      expect(await failure(orders.checkoutCash({ items: [line(item.id, quantity)], cashReceived: 1_000_000 }))).toMatchObject({ status: 422 });
    }
  });

  it("stok tidak cukup ditolak 422 INSUFFICIENT_STOCK dan stok tetap", async () => {
    const item = await product(2);
    const error = await failure(orders.checkoutCash({ items: [line(item.id, 3)], cashReceived: 100_000 }));
    expect(error).toMatchObject({ status: 422, code: "INSUFFICIENT_STOCK", message: expect.stringContaining("Stok tersisa 2") });
    expect(await stockOf(item.id)).toBe(2);
  });

  it("produk nonaktif tidak bisa dijual (PRODUCT_INACTIVE); produk tanpa stok tidak mengurangi apa pun", async () => {
    const off = await product(5, 10_000, { active: false });
    expect(await failure(orders.checkoutCash({ items: [line(off.id)], cashReceived: 10_000 }))).toMatchObject({ code: "PRODUCT_INACTIVE" });
    const free = await product("unlimited", 5_000);
    await orders.checkoutCash({ items: [line(free.id, 4)], cashReceived: 20_000 });
    expect(await moves(free.id)).toEqual([]);
  });

  it("outlet tanpa stok produk ditolak walau outlet lain punya stok", async () => {
    const item = await product(10);
    const error = await failure(orders.checkoutCash({ outletId: "o2", items: [line(item.id)], cashReceived: 10_000 }));
    expect(error).toMatchObject({ status: 422, code: "NOT_FOUND" });
    expect(await stockOf(item.id)).toBe(10);
  });
});

describe("checkout QRIS dan reservasi stok", () => {
  it("total Rp0 hanya boleh tunai (409 QRIS_MIN_AMOUNT)", async () => {
    const item = await product(5, 10_000);
    expect(await failure(orders.checkoutQris({ items: [line(item.id)], discount: { type: "PERCENT", value: 100 } }))).toMatchObject({ status: 409, code: "QRIS_MIN_AMOUNT" });
    expect(await stockOf(item.id)).toBe(5);
  });

  it("total di atas Rp10.000.000 ditolak (QRIS_MAX_AMOUNT), tepat Rp10.000.000 diterima", async () => {
    const big = await product("unlimited", 10_000_001);
    expect(await failure(orders.checkoutQris({ items: [line(big.id)] }))).toMatchObject({ status: 409, code: "QRIS_MAX_AMOUNT" });
    const edge = await product("unlimited", 10_000_000);
    await expect(orders.checkoutQris({ items: [line(edge.id)] })).resolves.toMatchObject({ status: "PENDING", netTotal: 10_000_000 });
  });

  it("order PENDING membawa data QR, belum mengurangi stok, tetapi mereservasinya", async () => {
    const item = await product(1);
    const order = await orders.checkoutQris({ items: [line(item.id)], orderNote: "Meja 2" });
    expect(order).toMatchObject({ status: "PENDING", method: "QRIS", note: "Meja 2" });
    expect(order.payment).toMatchObject({ status: "PENDING", paymentId: expect.any(String), qrString: expect.stringContaining("WONDR-MERCHANT-DEMO") });
    expect(await stockOf(item.id)).toBe(1);

    // reservasi stok terakhir: validasi dan checkout lain gagal selama QRIS pending
    expect((await orders.validate([line(item.id)], "o1")).lines[0]).toMatchObject({ ok: false, reason: "Stok habis.", code: "INSUFFICIENT_STOCK" });
    expect(await failure(orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 }))).toMatchObject({ code: "INSUFFICIENT_STOCK" });
    expect(await failure(orders.checkoutQris({ items: [line(item.id)] }))).toMatchObject({ code: "INSUFFICIENT_STOCK" });
  });

  it("pembatalan melepas reservasi dan membatalkan pembayaran", async () => {
    const item = await product(1);
    const order = await orders.checkoutQris({ items: [line(item.id)] });
    const cancelled = await orders.cancel(order.id);
    expect(cancelled).toMatchObject({ status: "CANCELLED", payment: expect.objectContaining({ status: "CANCELLED" }) });
    await expect(orders.validate([line(item.id)], "o1")).resolves.toMatchObject({ valid: true });
    expect(await stockOf(item.id)).toBe(1);
    expect(await failure(orders.cancel(order.id))).toMatchObject({ status: 409, code: "INVALID_TRANSITION" });
    expect((await payments.detail(order.payment!.paymentId!)).status).toBe("CANCELLED");
  });

  it("pembayaran sukses mengubah order menjadi PAID, mengurangi stok, dan mencatat SALE", async () => {
    const item = await product(5, 20_000);
    const order = await orders.checkoutQris({ items: [line(item.id, 2)] });
    simulateMockPayment(order.payment!.paymentId!);
    const paid = await orders.detail(order.id);
    expect(paid).toMatchObject({ status: "PAID", payment: expect.objectContaining({ status: "SUCCESS" }) });
    expect(paid.completedAt).toBeTruthy();
    expect(await stockOf(item.id)).toBe(3);
    expect((await moves(item.id))[0]).toMatchObject({ type: "SALE", quantity: -2, orderId: order.id });
    expect(await failure(orders.reopen(order.id))).toMatchObject({ code: "INVALID_TRANSITION" });
  });

  it("kedaluwarsa setelah 15 menit melepas reservasi tanpa mengubah stok", async () => {
    jest.useFakeTimers({ now: Date.now() });
    const item = await product(1);
    const order = await orders.checkoutQris({ items: [line(item.id)] });
    jest.setSystemTime(Date.now() + 15 * 60_000 + 1000);
    await expect(orders.detail(order.id)).resolves.toMatchObject({ status: "EXPIRED", payment: expect.objectContaining({ status: "EXPIRED" }) });
    await expect(orders.validate([line(item.id)], "o1")).resolves.toMatchObject({ valid: true });
    expect(await stockOf(item.id)).toBe(1);
  });

  it("reopen mengembalikan order PENDING yang sama", async () => {
    const item = await product(2);
    const order = await orders.checkoutQris({ items: [line(item.id)] });
    await expect(orders.reopen(order.id)).resolves.toMatchObject({ id: order.id, status: "PENDING" });
  });

  it("POS tidak bisa dinonaktifkan selama ada order QRIS pending (409 PENDING_ORDERS)", async () => {
    const item = await product(2);
    const order = await orders.checkoutQris({ items: [line(item.id)] });
    expect(await failure(pos.deactivate())).toMatchObject({ status: 409, code: "PENDING_ORDERS" });
    // bersihkan semua order pending (termasuk dari kasus lain) lalu POS boleh dinonaktifkan
    for (let pending = await orders.list({ page: 1, status: "PENDING" }); pending.data.length; pending = await orders.list({ page: 1, status: "PENDING" })) {
      for (const entry of pending.data) await orders.cancel(entry.id);
    }
    expect(order.id).toBeTruthy();
    await expect(pos.deactivate()).resolves.toEqual({ posActive: false });
    await pos.activate();
  });
});

describe("checkout QRIS CPM (POS-19)", () => {
  it("berhasil: PAID, stok berkurang, dan requestId yang sama tidak menagih ulang", async () => {
    const item = await product(5, 20_000);
    const body = { items: [line(item.id, 2)], qrContent: "DEMO-CPM-SUCCESS", requestId: "cpm-ok" };
    const paid = await orders.checkoutCpm(body);
    expect(paid).toMatchObject({ status: "PAID", method: "QRIS", payment: { paymentId: "cpm-ok", status: "SUCCESS", qrMode: "CPM" } });
    expect((await orders.checkoutCpm(body)).id).toBe(paid.id);
    expect(await stockOf(item.id)).toBe(3);
    expect(await payments.detail("cpm-ok")).toMatchObject({ orderId: paid.id, source: "POS" });
  });

  it("ditolak: order CANCELLED dan stok tetap", async () => {
    const item = await product(5);
    const order = await orders.checkoutCpm({ items: [line(item.id)], qrContent: "DEMO-CPM-FAILED", requestId: "cpm-gagal" });
    expect(order).toMatchObject({ status: "CANCELLED", payment: { status: "FAILED" } });
    expect(await stockOf(item.id)).toBe(5);
    expect((await orders.detail(order.id)).status).toBe("CANCELLED");
  });
});

describe("daftar dan detail order", () => {
  it("filter status, metode, dan kasir; urut terbaru; ringkasan tidak memuat item", async () => {
    const item = await product(5);
    const cash = await orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 });
    const paidList = await orders.list({ page: 1, status: "PAID", method: "CASH" });
    expect(paidList.data[0].id).toBe(cash.id);
    expect(paidList.data.every((entry) => entry.status === "PAID" && entry.method === "CASH")).toBe(true);
    expect(paidList.data[0]).not.toHaveProperty("items");
    for (let index = 1; index < paidList.data.length; index += 1) {
      expect(Date.parse(paidList.data[index - 1].createdAt)).toBeGreaterThanOrEqual(Date.parse(paidList.data[index].createdAt));
    }
    const owner = await orders.list({ page: 1, cashierId: "owner" });
    expect(owner.data.every((entry) => entry.cashierId === null)).toBe(true);
    const byOutlet = await orders.list({ page: 1, outletId: "o2" });
    expect(byOutlet.data.every((entry) => entry.outlet?.id === "o2")).toBe(true);
  });

  it("filter tanggal memakai hari WIB (inklusif) dan paginasi 20 per halaman", async () => {
    const today = wibDay(new Date());
    const item = await product("unlimited");
    for (let n = 0; n < 21; n += 1) await orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 });
    const first = await orders.list({ page: 1, dateFrom: today, dateTo: today });
    const second = await orders.list({ page: 2, dateFrom: today, dateTo: today });
    expect(first.data).toHaveLength(20);
    expect(second.data.length).toBeGreaterThan(0);
    expect(first.meta.total).toBeGreaterThanOrEqual(21);
    const nothing = await orders.list({ page: 1, dateFrom: "2000-01-01", dateTo: "2000-01-02" });
    expect(nothing).toMatchObject({ data: [], meta: { total: 0, totalPages: 0 } });
  });

  it("detail dan struk mengembalikan salinan; id tidak dikenal -> 404", async () => {
    const item = await product(5);
    const order = await orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 });
    const detail = await orders.detail(order.id);
    detail.items[0].name = "diubah";
    expect((await orders.receipt(order.id)).items[0].name).not.toBe("diubah");
    expect(await failure(orders.detail("tidak-ada"))).toMatchObject({ status: 404, code: "NOT_FOUND" });
  });

  it("harga pada order lama tidak berubah saat harga produk diubah", async () => {
    const item = await product(5, 10_000);
    const order = await orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 });
    await pos.updateProduct(item.id, { categoryId: item.categoryId, name: item.name, sellPrice: 99_000, unit: "gelas" });
    expect((await orders.detail(order.id)).items[0].sellPrice).toBe(10_000);
  });
});

describe("refund", () => {
  async function paidCash(price = 10_000, quantity = 2) {
    const item = await product(10, price);
    const order = await orders.checkoutCash({ items: [line(item.id, quantity)], cashReceived: price * quantity });
    return { item, order };
  }

  it("refund penuh: status REFUNDED, alasan dicatat, stok kembali, mutasi REFUND", async () => {
    const { item, order } = await paidCash();
    expect(await stockOf(item.id)).toBe(8);
    const refunded = await orders.refund(order.id, " Salah pesan ");
    expect(refunded).toMatchObject({ status: "REFUNDED", refundReason: "Salah pesan" });
    expect(refunded.refundedAt).toBeTruthy();
    expect(await stockOf(item.id)).toBe(10);
    expect((await moves(item.id))[0]).toMatchObject({ type: "REFUND", quantity: 2, stockBefore: 8, stockAfter: 10, note: "Salah pesan" });
  });

  it("refund kedua pada order yang sama ditolak 409 dan stok tidak bertambah lagi", async () => {
    const { item, order } = await paidCash();
    await orders.refund(order.id, "Batal");
    expect(await failure(orders.refund(order.id, "Batal lagi"))).toMatchObject({ status: 409, code: "INVALID_TRANSITION" });
    expect(await stockOf(item.id)).toBe(10);
  });

  it("alasan wajib diisi (422 field reason)", async () => {
    const { order } = await paidCash();
    expect(await failure(orders.refund(order.id, "   "))).toMatchObject({ status: 422, details: [expect.objectContaining({ field: "reason" })] });
  });

  it("order PENDING, CANCELLED, atau yang tidak ada tidak bisa direfund", async () => {
    const item = await product(3);
    const pending = await orders.checkoutQris({ items: [line(item.id)] });
    expect(await failure(orders.refund(pending.id, "x"))).toMatchObject({ status: 409, code: "INVALID_TRANSITION" });
    await orders.cancel(pending.id);
    expect(await failure(orders.refund(pending.id, "x"))).toMatchObject({ status: 409 });
    expect(await failure(orders.refund("tidak-ada", "x"))).toMatchObject({ status: 404 });
  });

  it("batas 7 hari kalender WIB: hari ke-7 masih boleh, hari ke-8 ditolak (REFUND_WINDOW_EXPIRED)", async () => {
    jest.useFakeTimers({ now: Date.parse("2026-12-01T05:00:00Z") });
    const { order: allowed } = await paidCash();
    const { item, order: late } = await paidCash();
    jest.setSystemTime(Date.parse("2026-12-08T16:59:00Z")); // 8 Des 23:59 WIB -> 7 hari setelah 1 Des WIB
    await expect(orders.refund(allowed.id, "Masih boleh")).resolves.toMatchObject({ status: "REFUNDED" });
    jest.setSystemTime(Date.parse("2026-12-08T17:00:00Z")); // 9 Des 00:00 WIB -> 8 hari
    const error = await failure(orders.refund(late.id, "Terlambat"));
    expect(error).toMatchObject({ status: 409, code: "REFUND_WINDOW_EXPIRED" });
    expect(await stockOf(item.id)).toBe(8);
    expect((await orders.detail(late.id)).status).toBe("PAID");
  });

  it("order seed berumur 9 hari ditolak; yang berumur 5 hari masih bisa direfund", async () => {
    const all: Awaited<ReturnType<typeof orders.list>>["data"] = [];
    for (let page = 1, pages = 1; page <= pages; page += 1) {
      const result = await orders.list({ page, status: "PAID", method: "CASH" });
      all.push(...result.data);
      pages = result.meta.totalPages;
    }
    const list = { data: all };
    const age = (createdAt: string) => Math.round((Date.parse(wibDay(new Date()) + "T00:00:00Z") - Date.parse(wibDay(new Date(createdAt)) + "T00:00:00Z")) / 86_400_000);
    // Umur seed bisa bergeser sehari di zona waktu mesin lain: ambil yang jelas > 7 hari dan < 7 hari.
    const old = list.data.find((entry) => age(entry.createdAt) >= 8);
    const recent = list.data.find((entry) => age(entry.createdAt) >= 4 && age(entry.createdAt) <= 6);
    expect(old && recent).toBeTruthy();
    expect(await failure(orders.refund(old!.id, "Terlambat"))).toMatchObject({ status: 409, code: "REFUND_WINDOW_EXPIRED" });
    await expect(orders.refund(recent!.id, "Retur")).resolves.toMatchObject({ status: "REFUNDED" });
  });

  it("refund QRIS mengembalikan stok tetapi pembayaran QRIS tetap SUCCESS", async () => {
    const item = await product(4, 15_000);
    const order = await orders.checkoutQris({ items: [line(item.id, 2)] });
    simulateMockPayment(order.payment!.paymentId!);
    await orders.detail(order.id);
    expect(await stockOf(item.id)).toBe(2);
    await expect(orders.refund(order.id, "Retur")).resolves.toMatchObject({ status: "REFUNDED" });
    expect(await stockOf(item.id)).toBe(4);
    expect((await payments.detail(order.payment!.paymentId!)).status).toBe("SUCCESS");
  });
});

describe("peran kasir", () => {
  async function loginAsNewCashier(name: string) {
    toOwner();
    const { cashier, initialPassword } = await cashiers.create(name, "o1");
    await auth.cashierLogin({ outletCode: "k7q2-01", username: cashier.username, password: initialPassword });
    return cashier;
  }

  it("checkout kasir mengisi cashierId dan nama kasir; kasir hanya melihat order miliknya", async () => {
    const item = await product(20);
    toOwner();
    const ownerOrder = await orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 });
    const cashier = await loginAsNewCashier("Kasir Uji");
    const mine = await orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000, outletId: "o2" /* diabaikan */ });
    expect(mine).toMatchObject({ cashierId: cashier.id, cashierName: "Kasir Uji", outlet: expect.objectContaining({ id: "o1" }) });

    const list = await orders.list({ page: 1 });
    expect(list.data.length).toBeGreaterThan(0);
    expect(list.data.every((entry) => entry.cashierId === cashier.id)).toBe(true);
    expect(list.data.map((entry) => entry.id)).toContain(mine.id);
    expect(await failure(orders.detail(ownerOrder.id))).toMatchObject({ status: 404 });
    await expect(orders.detail(mine.id)).resolves.toMatchObject({ id: mine.id });
  });

  it("kasir tidak boleh refund (403) tetapi bisa membatalkan QRIS pending miliknya", async () => {
    const item = await product(20);
    await loginAsNewCashier("Kasir Dua");
    const cash = await orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 });
    expect(await failure(orders.refund(cash.id, "x"))).toMatchObject({ status: 403 });
    const qris = await orders.checkoutQris({ items: [line(item.id)] });
    await expect(orders.cancel(qris.id)).resolves.toMatchObject({ status: "CANCELLED" });
  });

  it("sesi kasir yang dinonaktifkan ditolak 401 pada request berikutnya", async () => {
    const item = await product(5);
    const cashier = await loginAsNewCashier("Kasir Tiga");
    toOwner();
    await cashiers.setStatus(cashier.id, false);
    setMockActor({ id: cashier.id, role: "CASHIER", name: cashier.name, outletId: "o1" });
    expect(await failure(orders.checkoutCash({ items: [line(item.id)], cashReceived: 10_000 }))).toMatchObject({ status: 401, code: "UNAUTHENTICATED" });
  });
});

describe("kasirSummary (mock)", () => {
  it("menghitung order PAID hari ini dan jumlah QRIS pending", async () => {
    toOwner();
    const before = await kasirSummary();
    const item = await product("unlimited", 10_000);
    await orders.checkoutCash({ items: [line(item.id, 2)], cashReceived: 20_000 });
    const qris = await orders.checkoutQris({ items: [line(item.id)] });
    const after = await kasirSummary();
    expect(after.today).toEqual({ count: before.today.count + 1, amount: before.today.amount + 20_000 });
    expect(after.pending).toBe((before.pending ?? 0) + 1);
    simulateMockPayment(qris.payment!.paymentId!);
    const settled = await kasirSummary();
    expect(settled.today).toEqual({ count: after.today.count + 1, amount: after.today.amount + 10_000 });
    expect(settled.pending).toBe(before.pending);
    // S16: tunai dan QRIS selalu menjumlah ke total.
    expect(settled.cash.amount + settled.qris.amount).toBe(settled.today.amount);
    expect(settled.cash.count + settled.qris.count).toBe(settled.today.count);
    expect(settled.cash.amount - before.cash.amount).toBe(20_000);
  });

  it("filter outlet membatasi hasil", async () => {
    const all = await kasirSummary();
    const o2 = await kasirSummary("o2");
    expect(o2.today.count).toBeLessThanOrEqual(all.today.count);
  });
});
